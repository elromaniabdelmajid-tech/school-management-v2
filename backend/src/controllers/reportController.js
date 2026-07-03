import prisma from '../config/database.js';
import PDFDocument from 'pdfkit';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const reportController = {
  // Bulletin d'un élève
  getStudentReport: async (req, res, next) => {
    try {
      const { studentId } = req.params;
      const { semester = 1 } = req.query;

      const student = await prisma.student.findUnique({
        where: { id: studentId },
        include: {
          class: true,
          parent: true
        }
      });

      if (!student) return res.status(404).json({ success: false, message: 'Élève non trouvé' });

      // Récupérer les notes groupées par matière
      const grades = await prisma.grade.findMany({
        where: { studentId, semester: parseInt(semester) },
        include: { subject: true },
        orderBy: { subject: { name: 'asc' } }
      });

      // Grouper par matière
      const bySubject = {};
      grades.forEach(g => {
        const key = g.subjectId;
        if (!bySubject[key]) bySubject[key] = { subject: g.subject, grades: [], average: 0, coefficient: g.subject.coefficient };
        bySubject[key].grades.push(g);
      });

      // Calculer moyennes
      let totalCoef = 0;
      let totalPoints = 0;
      Object.values(bySubject).forEach(s => {
        s.average = s.grades.length > 0 
          ? (s.grades.reduce((a, g) => a + g.value, 0) / s.grades.length).toFixed(2) 
          : null;
        if (s.average) {
          totalCoef += s.coefficient;
          totalPoints += parseFloat(s.average) * s.coefficient;
        }
      });

      const overallAverage = totalCoef > 0 ? (totalPoints / totalCoef).toFixed(2) : null;

      res.json({
        success: true,
        data: {
          student: {
            id: student.id,
            studentId: student.studentId,
            firstName: student.firstName,
            lastName: student.lastName,
            dateOfBirth: student.dateOfBirth,
            gender: student.gender,
            className: student.class?.name,
            academicYear: student.class?.academicYear,
            parent: student.parent ? `${student.parent.firstName} ${student.parent.lastName}` : null
          },
          semester: parseInt(semester),
          subjects: Object.values(bySubject).map(s => ({
            name: s.subject.name,
            code: s.subject.code,
            coefficient: s.coefficient,
            average: s.average ? parseFloat(s.average) : null,
            grades: s.grades.map(g => ({ value: g.value, type: g.type, date: g.date })),
            mention: s.average >= 16 ? 'Très Bien' : s.average >= 14 ? 'Bien' : s.average >= 12 ? 'Assez Bien' : s.average >= 10 ? 'Passable' : 'Insuffisant'
          })),
          overallAverage: overallAverage ? parseFloat(overallAverage) : null,
          mention: overallAverage >= 16 ? 'Très Bien' : overallAverage >= 14 ? 'Bien' : overallAverage >= 12 ? 'Assez Bien' : overallAverage >= 10 ? 'Passable' : 'Insuffisant'
        }
      });
    } catch (error) {
      next(error);
    }
  },

  // Bulletin PDF
  generatePdf: async (req, res, next) => {
    try {
      const { studentId } = req.params;
      const { semester = 1 } = req.query;

      const student = await prisma.student.findUnique({
        where: { id: studentId },
        include: { class: true }
      });

      if (!student) return res.status(404).json({ success: false, message: 'Élève non trouvé' });

      const grades = await prisma.grade.findMany({
        where: { studentId, semester: parseInt(semester) },
        include: { subject: true },
        orderBy: { subject: { name: 'asc' } }
      });

      const bySubject = {};
      grades.forEach(g => {
        const key = g.subjectId;
        if (!bySubject[key]) bySubject[key] = { subject: g.subject, grades: [], coefficient: g.subject.coefficient };
        bySubject[key].grades.push(g);
      });

      let totalCoef = 0, totalPoints = 0;
      Object.values(bySubject).forEach(s => {
        s.average = s.grades.length > 0 ? (s.grades.reduce((a, g) => a + g.value, 0) / s.grades.length) : 0;
        if (s.grades.length > 0) { totalCoef += s.coefficient; totalPoints += s.average * s.coefficient; }
      });
      const overallAverage = totalCoef > 0 ? (totalPoints / totalCoef).toFixed(2) : 'N/A';

      // Générer PDF
      const doc = new PDFDocument({ size: 'A4', margin: 50 });
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename=bulletin-${student.studentId}.pdf`);
      doc.pipe(res);

      // En-tête
      doc.fontSize(20).font('Helvetica-Bold').text('BULLETIN SCOLAIRE', { align: 'center' });
      doc.moveDown(0.5);
      doc.fontSize(12).font('Helvetica').text(`Année scolaire : ${student.class?.academicYear || '2025-2026'}`, { align: 'center' });
      doc.moveDown(0.5);
      doc.fontSize(10).text(`Semestre ${semester}`, { align: 'center' });
      doc.moveDown();

      // Infos élève
      doc.fontSize(11).font('Helvetica-Bold').text('Informations de l\'élève');
      doc.moveDown(0.3);
      doc.fontSize(10).font('Helvetica');
      doc.text(`Nom : ${student.firstName} ${student.lastName}`);
      doc.text(`ID : ${student.studentId}`);
      doc.text(`Classe : ${student.class?.name || 'N/A'}`);
      doc.text(`Date de naissance : ${new Date(student.dateOfBirth).toLocaleDateString('fr-FR')}`);
      doc.moveDown();

      // Tableau des notes
      doc.fontSize(11).font('Helvetica-Bold').text('Notes par matière');
      doc.moveDown(0.5);

      const tableTop = doc.y;
      const colX = [50, 200, 280, 350, 420, 500];

      // En-tête tableau
      doc.fontSize(8).font('Helvetica-Bold');
      doc.text('Matière', colX[0], tableTop);
      doc.text('Coef', colX[1], tableTop);
      doc.text('Notes', colX[2], tableTop);
      doc.text('Moyenne', colX[3], tableTop);
      doc.text('/20', colX[4], tableTop);
      doc.text('Mention', colX[5], tableTop);

      doc.moveTo(50, doc.y + 5).lineTo(550, doc.y + 5).stroke();
      doc.moveDown(0.5);

      // Lignes
      doc.fontSize(8).font('Helvetica');
      Object.values(bySubject).forEach(s => {
        const y = doc.y;
        const avg = s.grades.length > 0 ? s.average.toFixed(2) : '--';
        const mention = avg >= 16 ? 'Très Bien' : avg >= 14 ? 'Bien' : avg >= 12 ? 'Assez Bien' : avg >= 10 ? 'Passable' : '--';
        const gradesStr = s.grades.map(g => g.value).join(', ');

        doc.text(s.subject.name, colX[0], y, { width: 140 });
        doc.text(s.coefficient.toString(), colX[1], y);
        doc.text(gradesStr || '--', colX[2], y, { width: 60 });
        doc.text(avg, colX[3], y);
        doc.text('/20', colX[4], y);
        doc.text(mention, colX[5], y);

        doc.moveDown(0.8);
      });

      doc.moveTo(50, doc.y).lineTo(550, doc.y).stroke();
      doc.moveDown();

      // Moyenne générale
      doc.fontSize(12).font('Helvetica-Bold');
      doc.text(`Moyenne Générale : ${overallAverage}/20`, 50, doc.y);
      const ovAvg = parseFloat(overallAverage);
      const globalMention = ovAvg >= 16 ? 'Très Bien' : ovAvg >= 14 ? 'Bien' : ovAvg >= 12 ? 'Assez Bien' : ovAvg >= 10 ? 'Passable' : 'Insuffisant';
      doc.text(`Mention : ${globalMention}`, 50, doc.y + 5);
      doc.moveDown(2);

      // Pied de page
      doc.fontSize(8).font('Helvetica').fillColor('gray');
      doc.text('Document généré automatiquement - SchoolPro v2', { align: 'center' });

      doc.end();
    } catch (error) {
      next(error);
    }
  },

  // Bulletin de toute une classe
  getClassReport: async (req, res, next) => {
    try {
      const { classId } = req.params;
      const { semester = 1 } = req.query;

      const students = await prisma.student.findMany({
        where: { classId },
        orderBy: { lastName: 'asc' },
        include: {
          grades: {
            where: { semester: parseInt(semester) },
            include: { subject: true }
          }
        }
      });

      const results = students.map(student => {
        const grades = student.grades;
        const bySubject = {};
        grades.forEach(g => {
          if (!bySubject[g.subjectId]) bySubject[g.subjectId] = { subject: g.subject, grades: [], coefficient: g.subject.coefficient };
          bySubject[g.subjectId].grades.push(g);
        });

        let totalCoef = 0, totalPoints = 0;
        Object.values(bySubject).forEach(s => {
          if (s.grades.length > 0) {
            const avg = s.grades.reduce((a, g) => a + g.value, 0) / s.grades.length;
            totalCoef += s.coefficient;
            totalPoints += avg * s.coefficient;
          }
        });

        const average = totalCoef > 0 ? (totalPoints / totalCoef).toFixed(2) : null;
        const mention = average >= 16 ? 'Très Bien' : average >= 14 ? 'Bien' : average >= 12 ? 'Assez Bien' : average >= 10 ? 'Passable' : 'Insuffisant';

        return {
          student: { id: student.id, studentId: student.studentId, firstName: student.firstName, lastName: student.lastName },
          average: average ? parseFloat(average) : null,
          mention,
          subjectCount: Object.keys(bySubject).length
        };
      });

      res.json({ success: true, data: { students: results, classAverage: results.filter(r => r.average).length > 0 ? (results.filter(r => r.average).reduce((a, r) => a + r.average, 0) / results.filter(r => r.average).length).toFixed(2) : null } });
    } catch (error) {
      next(error);
    }
  }
};