import prisma from '../config/database.js';

export const classController = {
  getAll: async (req, res, next) => {
    try {
      const { page = 1, limit = 10, search = '' } = req.query;
      const skip = (parseInt(page) - 1) * parseInt(limit);

      const where = {
        OR: search ? [
          { name: { contains: search, mode: 'insensitive' } },
          { level: { contains: search, mode: 'insensitive' } },
        ] : undefined,
      };
      Object.keys(where).forEach(k => { if (where[k] === undefined) delete where[k]; });

      const [classes, total] = await Promise.all([
        prisma.class.findMany({
          where, skip, take: parseInt(limit),
          orderBy: { name: 'asc' },
          include: {
            teacher: { select: { id: true, firstName: true, lastName: true } },
            _count: { select: { students: true } }
          }
        }),
        prisma.class.count({ where })
      ]);

      res.json({ success: true, data: { classes, pagination: { page: parseInt(page), limit: parseInt(limit), total, pages: Math.ceil(total / parseInt(limit)) } } });
    } catch (error) { next(error); }
  },

  getById: async (req, res, next) => {
    try {
      const classData = await prisma.class.findUnique({
        where: { id: req.params.id },
        include: { teacher: true, students: { orderBy: { lastName: 'asc' } } }
      });
      if (!classData) return res.status(404).json({ success: false, message: 'Classe non trouvée' });
      res.json({ success: true, data: classData });
    } catch (error) { next(error); }
  },

  create: async (req, res, next) => {
    try {
      const { name, level, section, capacity, roomNumber, academicYear, teacherId } = req.body;
      if (!name || !level) return res.status(400).json({ success: false, message: 'Nom et niveau requis' });

      const existing = await prisma.class.findUnique({ where: { name } });
      if (existing) return res.status(400).json({ success: false, message: 'Ce nom existe déjà' });

      const classData = await prisma.class.create({
        data: { name, level, section, capacity: parseInt(capacity) || 30, roomNumber, academicYear: academicYear || '2025-2026', ...(teacherId && { teacherId }) },
        include: { teacher: { select: { firstName: true, lastName: true } }, _count: { select: { students: true } } }
      });

      res.status(201).json({ success: true, data: classData });
    } catch (error) { next(error); }
  },

  update: async (req, res, next) => {
    try {
      const { name, level, section, capacity, roomNumber, academicYear, teacherId } = req.body;
      const classData = await prisma.class.update({
        where: { id: req.params.id },
        data: { ...(name && { name }), ...(level && { level }), ...(section !== undefined && { section }), ...(capacity && { capacity: parseInt(capacity) }), ...(roomNumber !== undefined && { roomNumber }), ...(academicYear && { academicYear }), ...(teacherId !== undefined && { teacherId }) }
      });
      res.json({ success: true, data: classData });
    } catch (error) { next(error); }
  },

  delete: async (req, res, next) => {
    try {
      await prisma.class.delete({ where: { id: req.params.id } });
      res.json({ success: true, message: 'Classe supprimée' });
    } catch (error) { next(error); }
  },

  getStudents: async (req, res, next) => {
    try {
      const students = await prisma.student.findMany({ where: { classId: req.params.id }, orderBy: { lastName: 'asc' } });
      res.json({ success: true, data: students });
    } catch (error) { next(error); }
  }
};