import prisma from '../config/database.js';
import bcrypt from 'bcryptjs';

export const staffController = {
  getAll: async (req, res, next) => {
    try {
      const { page = 1, limit = 50, search = '' } = req.query;
      const skip = (parseInt(page) - 1) * parseInt(limit);
      const where = { OR: search ? [{ firstName: { contains: search, mode: 'insensitive' } }, { lastName: { contains: search, mode: 'insensitive' } }] : undefined };
      Object.keys(where).forEach(k => { if (where[k] === undefined) delete where[k]; });

      const [staff, total] = await Promise.all([
        prisma.staff.findMany({ where, skip, take: parseInt(limit), orderBy: { lastName: 'asc' }, include: { user: { select: { email: true, isActive: true } } } }),
        prisma.staff.count({ where })
      ]);
      res.json({ success: true, data: { staff, pagination: { page: parseInt(page), limit: parseInt(limit), total, pages: Math.ceil(total / parseInt(limit)) } } });
    } catch (error) { next(error); }
  },

  getById: async (req, res, next) => {
    try {
      const staff = await prisma.staff.findUnique({ where: { id: req.params.id }, include: { user: true } });
      if (!staff) return res.status(404).json({ success: false, message: 'Non trouvé' });
      res.json({ success: true, data: staff });
    } catch (error) { next(error); }
  },

  create: async (req, res, next) => {
    try {
      const { email, password, firstName, lastName, phone, position } = req.body;
      if (!firstName || !lastName || !position) return res.status(400).json({ success: false, message: 'Champs requis' });

      let user = null;
      if (email && password) {
        const hashed = await bcrypt.hash(password, 12);
        user = await prisma.user.create({ data: { email, password: hashed, firstName, lastName, role: 'STAFF', phone } });
      }
      const staff = await prisma.staff.create({ data: { firstName, lastName, phone, position, userId: user?.id } });
      res.status(201).json({ success: true, data: staff });
    } catch (error) { next(error); }
  },

  update: async (req, res, next) => {
    try {
      const staff = await prisma.staff.update({ where: { id: req.params.id }, data: req.body });
      res.json({ success: true, data: staff });
    } catch (error) { next(error); }
  },

  delete: async (req, res, next) => {
    try { await prisma.staff.delete({ where: { id: req.params.id } }); res.json({ success: true, message: 'Supprimé' }); }
    catch (error) { next(error); }
  }
};