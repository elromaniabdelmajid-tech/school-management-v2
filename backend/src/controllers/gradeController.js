import prisma from '../config/database.js';

export const gradeController = {
  getAll: async (req, res, next) => {
    try {
      const { 
        page = 1, limit = 20, search = '', studentId, subjectId, classId, type, semester,
        sortBy = 'date', sortOrder = 'desc'
      } = req.query;

      const skip = (parseInt(page) - 1) * parseInt(limit);
      const allowedSortFields = ['value', 'type', 'date', 'semester'];
      const finalSortBy = allowedSortFields.includes(sortBy) ? sortBy : 'date';

      const where = {
        OR: search ? [
          { student: { firstName: { contains: search, mode: 'insensitive' } } },
          { student: { lastName: { contains: search, mode: 'insensitive' } } },
          { subject: { name: { contains: search, mode: 'insensitive' } } },
        ] : undefined,
        ...(studentId && { studentId }),
        ...(subjectId && { subjectId }),
        ...(type && { type }),
        ...(semester && { semester: parseInt(semester) }),
        ...(classId && { student: { classId } }),
      };
      Object.keys(where).forEach(k => { if (where[k] === undefined) delete where[k]; });

      const [grades, total] = await Promise.all([
        prisma.grade.findMany({
          where, skip, take: parseInt(limit),
          orderBy: { [finalSortBy]: sortOrder },
          include: {
            student: { select: { id: true, studentId: true, firstName: true, lastName: true, class: { select: { name: true } } } },
            subject: { select: { id: true, name: true, code: true, coefficient: true } }
          }
        }),
        prisma.grade.count({ where })
      ]);

      res.json({
        success: true,
        data: { grades, pagination: { page: parseInt(page), limit: parseInt(limit), total, pages: Math.ceil(total / parseInt(limit)) } }
      });
    } catch (error) {
      next(error);
    }
  },

  getByStudent: async (req, res, next) => {
    try {
      const { studentId } = req.params;
      const grades = await prisma.grade.findMany({
        where: { studentId },
        include: { subject: { select: { name: true, code: true, coefficient: true } } },
        orderBy: { date: 'desc' }
      });

      // Grouper par matière
      const bySubject = {};
      grades.forEach(g => {
        const key = g.subjectId;
        if (!bySubject[key]) bySubject[key] = { subject: g.subject, grades: [], average: 0 };
        bySubject[key].grades.push(g);
      });

      // Calculer les moyennes
      Object.values(bySubject).forEach(s => {
        s.average = (s.grades.reduce((a, g) => a + g.value, 0) / s.grades.length).toFixed(2);
      });

      // Moyenne générale
      const allGrades = grades.map(g => g.value);
      const overallAverage = allGrades.length > 0 ? (allGrades.reduce((a, b) => a + b, 0) / allGrades.length).toFixed(2) : 0;

      res.json({
        success: true,
        data: { grades, bySubject: Object.values(bySubject), overallAverage }
      });
    } catch (error) {
      next(error);
    }
  },

  getByClass: async (req, res, next) => {
    try {
      const { classId, subjectId, semester } = req.query;
      
      const where = { student: { classId } };
      if (subjectId) where.subjectId = subjectId;
      if (semester) where.semester = parseInt(semester);

      const students = await prisma.student.findMany({
        where: { classId },
        orderBy: { lastName: 'asc' },
        include: {
          grades: {
            where: { ...(subjectId && { subjectId }), ...(semester && { semester: parseInt(semester) }) },
            include: { subject: true }
          }
        }
      });

      const result = students.map(s => {
        const grades = s.grades;
        const average = grades.length > 0 ? (grades.reduce((a, g) => a + g.value, 0) / grades.length).toFixed(2) : null;
        return {
          student: { id: s.id, studentId: s.studentId, firstName: s.firstName, lastName: s.lastName },
          average,
          gradeCount: grades.length,
          grades
        };
      });

      res.json({ success: true, data: result });
    } catch (error) {
      next(error);
    }
  },

  create: async (req, res, next) => {
    try {
      const { studentId, subjectId, value, type, comment, semester, date } = req.body;
      if (!studentId || !subjectId || value === undefined) {
        return res.status(400).json({ success: false, message: 'Élève, matière et note requis' });
      }

      const grade = await prisma.grade.create({
        data: {
          studentId, subjectId,
          value: parseFloat(value),
          type: type || 'EXAM',
          comment,
          semester: semester || 1,
          date: date ? new Date(date) : new Date()
        },
        include: {
          student: { select: { firstName: true, lastName: true } },
          subject: { select: { name: true, code: true } }
        }
      });

      res.status(201).json({ success: true, data: grade });
    } catch (error) {
      next(error);
    }
  },

  createBulk: async (req, res, next) => {
    try {
      const { grades } = req.body; // [{ studentId, subjectId, value, type, semester }]
      if (!grades || !Array.isArray(grades)) {
        return res.status(400).json({ success: false, message: 'Tableau de notes requis' });
      }

      const created = await prisma.grade.createMany({
        data: grades.map(g => ({
          studentId: g.studentId,
          subjectId: g.subjectId,
          value: parseFloat(g.value),
          type: g.type || 'EXAM',
          semester: g.semester || 1,
          date: new Date()
        }))
      });

      res.status(201).json({ success: true, data: { count: created.count } });
    } catch (error) {
      next(error);
    }
  },

  update: async (req, res, next) => {
    try {
      const { value, type, comment, semester } = req.body;
      const grade = await prisma.grade.update({
        where: { id: req.params.id },
        data: { ...(value !== undefined && { value: parseFloat(value) }), ...(type && { type }), ...(comment !== undefined && { comment }), ...(semester && { semester: parseInt(semester) }) },
        include: { student: { select: { firstName: true, lastName: true } }, subject: { select: { name: true } } }
      });
      res.json({ success: true, data: grade });
    } catch (error) {
      next(error);
    }
  },

  delete: async (req, res, next) => {
    try {
      await prisma.grade.delete({ where: { id: req.params.id } });
      res.json({ success: true, message: 'Note supprimée' });
    } catch (error) {
      next(error);
    }
  }
};