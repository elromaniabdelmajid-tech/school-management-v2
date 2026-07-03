import prisma from '../config/database.js';
import { createStudentSchema, updateStudentSchema } from '../validators/studentValidator.js';
import QRCode from 'qrcode';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const studentController = {
  getAll: async (req, res, next) => {
    try {
      const { page = 1, limit = 10, search = '', classId, gender, sortBy = 'enrollmentDate', sortOrder = 'desc' } = req.query;
      const skip = (parseInt(page) - 1) * parseInt(limit);
      const allowedSortFields = ['firstName', 'lastName', 'studentId', 'enrollmentDate', 'dateOfBirth'];
      const finalSortBy = allowedSortFields.includes(sortBy) ? sortBy : 'enrollmentDate';

      const where = {
        OR: search ? [
          { firstName: { contains: search, mode: 'insensitive' } },
          { lastName: { contains: search, mode: 'insensitive' } },
          { studentId: { contains: search, mode: 'insensitive' } },
          { phone: { contains: search, mode: 'insensitive' } },
        ] : undefined,
        ...(classId && { classId }),
        ...(gender && { gender }),
      };
      Object.keys(where).forEach(key => { if (where[key] === undefined) delete where[key]; });

      const [students, total] = await Promise.all([
        prisma.student.findMany({
          where, skip, take: parseInt(limit),
          orderBy: { [finalSortBy]: sortOrder },
          include: {
            class: { select: { id: true, name: true, level: true } },
            parent: { select: { id: true, firstName: true, lastName: true, phone: true } }
          }
        }),
        prisma.student.count({ where })
      ]);

      res.json({ success: true, data: { students, pagination: { page: parseInt(page), limit: parseInt(limit), total, pages: Math.ceil(total / parseInt(limit)) } } });
    } catch (error) { next(error); }
  },

  getById: async (req, res, next) => {
    try {
      const student = await prisma.student.findUnique({
        where: { id: req.params.id },
        include: { class: true, parent: { include: { user: { select: { email: true, phone: true } } } }, user: { select: { email: true, role: true, isActive: true } } }
      });
      if (!student) return res.status(404).json({ success: false, message: 'Élève non trouvé' });
      res.json({ success: true, data: student });
    } catch (error) { next(error); }
  },

  create: async (req, res, next) => {
    try {
      const data = createStudentSchema.parse(req.body);
      const year = new Date().getFullYear().toString().slice(-2);
      const count = await prisma.student.count();
      const studentId = `STU${year}${String(count + 1).padStart(4, '0')}`;

      let user = null;
      if (data.email) {
        const existingUser = await prisma.user.findUnique({ where: { email: data.email } });
        if (existingUser) {
          user = existingUser;
        } else {
          const bcrypt = await import('bcryptjs');
          const hashedPassword = await bcrypt.default.hash('student123', 12);
          user = await prisma.user.create({
            data: { email: data.email, password: hashedPassword, firstName: data.firstName, lastName: data.lastName, role: 'STUDENT', phone: data.phone }
          });
        }
      }

      const student = await prisma.student.create({
  data: {
    ...data,
    studentId,
    ...(user?.id ? { userId: user.id } : {}),
    dateOfBirth: new Date(data.dateOfBirth),
    email: undefined  // ← Supprime email
  },
        include: { class: true, parent: true }
      });
	  
	
      res.status(201).json({ success: true, data: student });
    } catch (error) { next(error); }
  },

    update: async (req, res, next) => {
    try {
      const { email, ...data } = updateStudentSchema.parse(req.body);
      const student = await prisma.student.update({
        where: { id: req.params.id },
        data: {
          ...data,
          ...(data.dateOfBirth && { dateOfBirth: new Date(data.dateOfBirth) })
        },
        include: { class: true, parent: true }
      });
      res.json({ success: true, data: student });
    } catch (error) { next(error); }
  },

  delete: async (req, res, next) => {
    try {
      await prisma.student.delete({ where: { id: req.params.id } });
      res.json({ success: true, message: 'Élève supprimé' });
    } catch (error) { next(error); }
  },

  uploadPhoto: async (req, res, next) => {
    try {
      if (!req.file) return res.status(400).json({ success: false, message: 'Aucune photo' });
      const photoUrl = `/uploads/photos/${req.file.filename}`;
      await prisma.student.update({ where: { id: req.params.id }, data: { photo: photoUrl } });
      res.json({ success: true, data: { photo: photoUrl } });
    } catch (error) { next(error); }
  },

  generateQrCode: async (req, res, next) => {
    try {
      const student = await prisma.student.findUnique({ where: { id: req.params.id } });
      if (!student) return res.status(404).json({ success: false, message: 'Élève non trouvé' });
      const qrData = JSON.stringify({ id: student.id, studentId: student.studentId, name: `${student.firstName} ${student.lastName}` });
      const qrCodeDataUrl = await QRCode.toDataURL(qrData, { width: 400, margin: 2 });
      res.json({ success: true, data: { qrCode: qrCodeDataUrl } });
    } catch (error) { next(error); }
  },

  generateCard: async (req, res, next) => {
    try {
      const { id } = req.params;
      const PDFDocument = (await import('pdfkit')).default;

      const student = await prisma.student.findUnique({
        where: { id },
        include: { class: true }
      });

      if (!student) {
        return res.status(404).json({ success: false, message: 'Élève non trouvé' });
      }

      const doc = new PDFDocument({ size: [204, 324], margin: 0 });

      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename=carte-${student.studentId}.pdf`);
      doc.pipe(res);

      // Fond bleu
      doc.rect(0, 0, 204, 324).fill('#1e40af');

      // Bande blanche en bas
      doc.rect(0, 200, 204, 124).fill('#ffffff');

      // Photo (cercle)
      if (student.photo) {
        const photoPath = path.join(__dirname, '../../', student.photo);
        if (fs.existsSync(photoPath)) {
          doc.circle(102, 70, 40).fill('#ffffff');
          doc.save();
          doc.circle(102, 70, 38).clip();
          doc.image(photoPath, 64, 32, { width: 76, height: 76 });
          doc.restore();
        }
      } else {
        // Cercle avec initiales
        doc.circle(102, 70, 40).fill('#3b82f6');
        doc.fontSize(30).font('Helvetica-Bold').fillColor('#ffffff')
          .text(`${student.firstName?.charAt(0) || ''}${student.lastName?.charAt(0) || ''}`, 0, 55, { width: 204, align: 'center' });
      }

      // Nom complet
      doc.fontSize(14).font('Helvetica-Bold').fillColor('#ffffff')
        .text(`${student.firstName} ${student.lastName}`, 0, 125, { width: 204, align: 'center' });

      // ID étudiant
      doc.fontSize(8).font('Helvetica').fillColor('#93c5fd')
        .text(`ID: ${student.studentId}`, 0, 145, { width: 204, align: 'center' });

      // Classe
      if (student.class) {
        doc.fontSize(10).fillColor('#ffffff')
          .text(student.class.name, 0, 162, { width: 204, align: 'center' });
      }

      // Année scolaire
      doc.fontSize(7).fillColor('#bfdbfe')
        .text(student.class?.academicYear || '2025-2026', 0, 178, { width: 204, align: 'center' });

      // Informations dans la bande blanche
      const infoY = 215;
      doc.fontSize(7).font('Helvetica').fillColor('#1f2937');

      const birthDate = student.dateOfBirth ? new Date(student.dateOfBirth).toLocaleDateString('fr-FR') : 'N/A';
      const gender = student.gender === 'MALE' ? 'Masculin' : student.gender === 'FEMALE' ? 'Féminin' : 'Autre';

      doc.text(`Né(e) le : ${birthDate}`, 15, infoY);
      doc.text(`Genre : ${gender}`, 15, infoY + 15);
      doc.text(`Groupe : ${student.bloodGroup || 'N/A'}`, 15, infoY + 30);

      // QR Code à droite dans la bande blanche
      if (student.qrCode) {
        const qrPath = path.join(__dirname, '../../', student.qrCode);
        if (fs.existsSync(qrPath)) {
          doc.image(qrPath, 150, infoY - 10, { width: 40, height: 40 });
        }
      }

      // Texte en bas
      doc.fontSize(6).font('Helvetica').fillColor('#9ca3af')
        .text('Carte scolaire officielle - SchoolPro v2', 0, 310, { width: 204, align: 'center' });

      doc.end();
    } catch (error) { next(error); }
  },

  exportExcel: async (req, res, next) => {
    try {
      const XLSX = (await import('xlsx')).default;
      const students = await prisma.student.findMany({ include: { class: true }, orderBy: { lastName: 'asc' } });
      const data = students.map(s => ({
        'ID': s.studentId, 'Nom': s.lastName, 'Prénom': s.firstName,
        'Date de naissance': new Date(s.dateOfBirth).toLocaleDateString('fr-FR'),
        'Genre': s.gender === 'MALE' ? 'M' : s.gender === 'FEMALE' ? 'F' : 'A',
        'Classe': s.class?.name || '', 'Téléphone': s.phone || ''
      }));
      const wb = XLSX.utils.book_new();
      const ws = XLSX.utils.json_to_sheet(data);
      XLSX.utils.book_append_sheet(wb, ws, 'Élèves');
      const buffer = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      res.setHeader('Content-Disposition', 'attachment; filename=eleves.xlsx');
      res.send(buffer);
    } catch (error) { next(error); }
  }
};