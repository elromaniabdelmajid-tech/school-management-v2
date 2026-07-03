import prisma from '../config/database.js';

export const cantineController = {
  getAll: async (req, res, next) => {
    try {
      const { page = 1, limit = 50, search = '' } = req.query;
      const skip = (parseInt(page) - 1) * parseInt(limit);
      const where = { OR: search ? [{ name: { contains: search, mode: 'insensitive' } }] : undefined };
      Object.keys(where).forEach(k => { if (where[k] === undefined) delete where[k]; });

      const [cantines, total] = await Promise.all([
        prisma.cantine.findMany({
          where, skip, take: parseInt(limit), orderBy: { name: 'asc' },
          include: {
  students: {
    where: { isActive: true },
    include: { student: { select: { id: true, firstName: true, lastName: true, studentId: true, class: { select: { name: true } } } } }
  },
  _count: { select: { students: { where: { isActive: true } } } }
}
        }),
        prisma.cantine.count({ where })
      ]);
      res.json({ success: true, data: { cantines, pagination: { page: parseInt(page), limit: parseInt(limit), total, pages: Math.ceil(total / parseInt(limit)) } } });
    } catch (error) { next(error); }
  },

  getById: async (req, res, next) => {
    try {
      const cantine = await prisma.cantine.findUnique({ where: { id: req.params.id }, include: { students: { include: { student: true } } } });
      if (!cantine) return res.status(404).json({ success: false, message: 'Non trouvée' });
      res.json({ success: true, data: cantine });
    } catch (error) { next(error); }
  },

  create: async (req, res, next) => {
    try {
      const { name, description, fee } = req.body;
      if (!name) return res.status(400).json({ success: false, message: 'Nom requis' });
      const cantine = await prisma.cantine.create({ data: { name, description, fee: parseFloat(fee) || 0 } });
      res.status(201).json({ success: true, data: cantine });
    } catch (error) { next(error); }
  },

  update: async (req, res, next) => {
    try {
      const { name, description, fee, isActive } = req.body;
      const cantine = await prisma.cantine.update({
        where: { id: req.params.id },
        data: { ...(name && { name }), ...(description !== undefined && { description }), ...(fee !== undefined && { fee: parseFloat(fee) }), ...(isActive !== undefined && { isActive }) }
      });
      res.json({ success: true, data: cantine });
    } catch (error) { next(error); }
  },

  delete: async (req, res, next) => {
    try { await prisma.cantine.delete({ where: { id: req.params.id } }); res.json({ success: true, message: 'Supprimée' }); }
    catch (error) { next(error); }
  },

  assignStudent: async (req, res, next) => {
    try {
      const { cantineId, studentId } = req.body;
      const cs = await prisma.cantineStudent.create({ data: { studentId, cantineId } });
      res.status(201).json({ success: true, data: cs });
    } catch (error) { next(error); }
  },

  removeStudent: async (req, res, next) => {
    try {
      await prisma.cantineStudent.update({ where: { id: req.params.id }, data: { isActive: false, endDate: new Date() } });
      res.json({ success: true, message: 'Retiré' });
    } catch (error) { next(error); }
  },

  getStudentCantine: async (req, res, next) => {
    try {
      const cs = await prisma.cantineStudent.findFirst({ where: { studentId: req.params.studentId, isActive: true }, include: { cantine: true } });
      res.json({ success: true, data: cs });
    } catch (error) { next(error); }
  },
  
  exportPdf: async (req, res, next) => {
    try {
      const PDFDocument = (await import('pdfkit')).default;
      const cantine = await prisma.cantine.findUnique({
        where: { id: req.params.id },
        include: {
          students: {
            where: { isActive: true },
            include: { student: { select: { studentId: true, firstName: true, lastName: true, phone: true, class: { select: { name: true } } } } }
          }
        }
      });

      if (!cantine) return res.status(404).json({ success: false, message: 'Cantine non trouvée' });

      const doc = new PDFDocument({ size: 'A4', margin: 50 });
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename=cantine-${cantine.name.replace(/\s/g, '-')}.pdf`);
      doc.pipe(res);

      // Titre
      doc.fontSize(18).font('Helvetica-Bold').text(`Liste des élèves - ${cantine.name}`, { align: 'center' });
      doc.moveDown(0.5);
      doc.fontSize(11).font('Helvetica').text(`Service : ${cantine.description || 'Cantine scolaire'} | Tarif : ${cantine.fee} MAD | Inscrits : ${cantine.students.length}`, { align: 'center' });
      doc.moveDown(2);

      // Tableau
      const tableTop = doc.y;
      const col1 = 50;        // N°
      const col2 = 80;        // ID
      const col3 = 160;       // Nom Prénom
      const col4 = 370;       // Classe
      const col5 = 460;       // Téléphone

      // En-tête
      doc.fontSize(10).font('Helvetica-Bold');
      doc.text('N°', col1, tableTop, { width: 25, align: 'center' });
      doc.text('ID', col2, tableTop, { width: 75 });
      doc.text('Nom et Prénom', col3, tableTop, { width: 200 });
      doc.text('Classe', col4, tableTop, { width: 85 });
      doc.text('Téléphone', col5, tableTop, { width: 90 });

      doc.moveDown(0.5);
      doc.moveTo(50, doc.y).lineTo(550, doc.y).stroke('#cccccc');
      doc.moveDown(0.5);

      // Lignes
      doc.fontSize(9).font('Helvetica');
      let y = doc.y;

      cantine.students.forEach((cs, i) => {
        // Fond alterné
        if (i % 2 === 0) {
          doc.rect(48, y - 2, 504, 18).fill('#f9fafb');
        }

        doc.fillColor('#111827');
        doc.text(`${i + 1}`, col1, y, { width: 25, align: 'center' });
        doc.text(cs.student.studentId, col2, y, { width: 75 });
        doc.text(`${cs.student.firstName} ${cs.student.lastName}`, col3, y, { width: 200 });
        doc.text(cs.student.class?.name || 'N/A', col4, y, { width: 85 });
        doc.text(cs.student.phone || 'N/A', col5, y, { width: 90 });

        y += 20;

        // Nouvelle page si nécessaire
        if (y > 750) {
          doc.addPage();
          y = 50;
        }
      });

      // Ligne finale
      doc.moveTo(50, y).lineTo(550, y).stroke('#cccccc');
      doc.moveDown();

      doc.fontSize(11).font('Helvetica-Bold').fillColor('#111827');
      doc.text(`Total : ${cantine.students.length} élèves`, { align: 'right' });
      doc.moveDown(2);
      doc.fontSize(8).font('Helvetica').fillColor('gray').text('Document généré automatiquement - SchoolPro v2', { align: 'center' });

      doc.end();
    } catch (error) { next(error); }
  }
};