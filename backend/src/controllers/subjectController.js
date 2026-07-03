import prisma from '../config/database.js';

export const subjectController = {
  getAll: async (req, res, next) => {
    try {
      const { page = 1, limit = 50, search = '', classId } = req.query;
      const skip = (parseInt(page) - 1) * parseInt(limit);

      const where = {
        OR: search ? [
          { name: { contains: search, mode: 'insensitive' } },
          { code: { contains: search, mode: 'insensitive' } },
        ] : undefined,
        ...(classId && { classId }),
      };
      Object.keys(where).forEach(k => { if (where[k] === undefined) delete where[k]; });

      const [subjects, total] = await Promise.all([
        prisma.subject.findMany({
          where, skip, take: parseInt(limit),
          orderBy: { name: 'asc' },
          include: {
            class: { select: { id: true, name: true, level: true } },
            teacher: { select: { id: true, firstName: true, lastName: true } },
            _count: { select: { grades: true } }
          }
        }),
        prisma.subject.count({ where })
      ]);

      res.json({ success: true, data: { subjects, pagination: { page: parseInt(page), limit: parseInt(limit), total, pages: Math.ceil(total / parseInt(limit)) } } });
    } catch (error) { next(error); }
  },

  getById: async (req, res, next) => {
    try {
      const subject = await prisma.subject.findUnique({
        where: { id: req.params.id },
        include: { class: true, teacher: { select: { firstName: true, lastName: true } } }
      });
      if (!subject) return res.status(404).json({ success: false, message: 'Matière non trouvée' });
      res.json({ success: true, data: subject });
    } catch (error) { next(error); }
  },

  create: async (req, res, next) => {
    try {
      const { name, code, description, coefficient, hoursPerWeek, color, classId, teacherId } = req.body;
      if (!name || !code || !classId) return res.status(400).json({ success: false, message: 'Nom, code et classe requis' });

      const existing = await prisma.subject.findUnique({ where: { code } });
      if (existing) return res.status(400).json({ success: false, message: 'Ce code existe déjà' });

      const subject = await prisma.subject.create({
        data: { name, code, description, coefficient: parseInt(coefficient) || 1, hoursPerWeek: parseInt(hoursPerWeek) || 2, color: color || '#3b82f6', classId, teacherId },
        include: { class: { select: { name: true } }, teacher: { select: { firstName: true, lastName: true } } }
      });

      res.status(201).json({ success: true, data: subject });
    } catch (error) { next(error); }
  },

  update: async (req, res, next) => {
    try {
      const { name, code, description, coefficient, hoursPerWeek, color, classId, teacherId } = req.body;
      const subject = await prisma.subject.update({
        where: { id: req.params.id },
        data: { ...(name && { name }), ...(code && { code }), ...(description !== undefined && { description }), ...(coefficient && { coefficient: parseInt(coefficient) }), ...(hoursPerWeek && { hoursPerWeek: parseInt(hoursPerWeek) }), ...(color && { color }), ...(classId && { classId }), ...(teacherId !== undefined && { teacherId }) }
      });
      res.json({ success: true, data: subject });
    } catch (error) { next(error); }
  },

  delete: async (req, res, next) => {
    try {
      await prisma.subject.delete({ where: { id: req.params.id } });
      res.json({ success: true, message: 'Matière supprimée' });
    } catch (error) { next(error); }
  },

  getByClass: async (req, res, next) => {
    try {
      const subjects = await prisma.subject.findMany({
        where: { classId: req.params.classId },
        include: { teacher: { select: { firstName: true, lastName: true } } },
        orderBy: { name: 'asc' }
      });
      res.json({ success: true, data: subjects });
    } catch (error) { next(error); }
  }
};