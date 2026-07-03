import prisma from '../config/database.js';
import bcrypt from 'bcryptjs';

export const parentController = {
  getAll: async (req, res, next) => {
    try {
      const { 
        page = 1, 
        limit = 10, 
        search = '',
        sortBy = 'lastName',
        sortOrder = 'asc'
      } = req.query;

      const skip = (parseInt(page) - 1) * parseInt(limit);
      const allowedSortFields = ['firstName', 'lastName', 'phone', 'profession'];
      const finalSortBy = allowedSortFields.includes(sortBy) ? sortBy : 'lastName';

      const where = {
        OR: search ? [
          { firstName: { contains: search, mode: 'insensitive' } },
          { lastName: { contains: search, mode: 'insensitive' } },
          { phone: { contains: search, mode: 'insensitive' } },
          { profession: { contains: search, mode: 'insensitive' } },
        ] : undefined,
      };

      Object.keys(where).forEach(key => {
        if (where[key] === undefined) delete where[key];
      });

      const [parents, total] = await Promise.all([
        prisma.parent.findMany({
          where,
          skip,
          take: parseInt(limit),
          orderBy: { [finalSortBy]: sortOrder },
          include: {
            user: { select: { id: true, email: true, isActive: true } },
            students: {
              select: {
                id: true, studentId: true, firstName: true, lastName: true,
                class: { select: { name: true } }
              }
            },
            _count: { select: { students: true } }
          }
        }),
        prisma.parent.count({ where })
      ]);

      res.json({
        success: true,
        data: {
          parents,
          pagination: {
            page: parseInt(page),
            limit: parseInt(limit),
            total,
            pages: Math.ceil(total / parseInt(limit))
          }
        }
      });
    } catch (error) {
      next(error);
    }
  },

  getById: async (req, res, next) => {
    try {
      const { id } = req.params;
      const parent = await prisma.parent.findUnique({
        where: { id },
        include: {
          user: { select: { id: true, email: true, role: true, isActive: true, lastLogin: true } },
          students: {
            include: { class: { select: { name: true, level: true } } }
          }
        }
      });

      if (!parent) return res.status(404).json({ success: false, message: 'Parent non trouvé' });
      res.json({ success: true, data: parent });
    } catch (error) {
      next(error);
    }
  },

  create: async (req, res, next) => {
    try {
      const { email, password, firstName, lastName, phone, address, profession } = req.body;
      if (!firstName || !lastName) return res.status(400).json({ success: false, message: 'Prénom et nom requis' });

      let user = null;
      if (email && password) {
        const existingUser = await prisma.user.findUnique({ where: { email } });
        if (existingUser) return res.status(400).json({ success: false, message: 'Email déjà utilisé' });

        const hashedPassword = await bcrypt.hash(password, 12);
        user = await prisma.user.create({
          data: { email, password: hashedPassword, firstName, lastName, role: 'PARENT', phone }
        });
      }

      const parent = await prisma.parent.create({
        data: { firstName, lastName, phone, address, profession, userId: user?.id },
        include: { user: { select: { email: true } } }
      });

      res.status(201).json({ success: true, data: parent });
    } catch (error) {
      next(error);
    }
  },

  update: async (req, res, next) => {
    try {
      const { id } = req.params;
      const { firstName, lastName, phone, address, profession } = req.body;

      const parent = await prisma.parent.update({
        where: { id },
        data: {
          ...(firstName && { firstName }),
          ...(lastName && { lastName }),
          ...(phone !== undefined && { phone }),
          ...(address !== undefined && { address }),
          ...(profession !== undefined && { profession })
        },
        include: { students: true }
      });

      res.json({ success: true, data: parent });
    } catch (error) {
      next(error);
    }
  },

  delete: async (req, res, next) => {
    try {
      const { id } = req.params;
      const parent = await prisma.parent.findUnique({ where: { id }, include: { students: true } });
      if (!parent) return res.status(404).json({ success: false, message: 'Parent non trouvé' });

      if (parent.students.length > 0) {
        await prisma.student.updateMany({ where: { parentId: id }, data: { parentId: null } });
      }
      if (parent.userId) await prisma.user.delete({ where: { id: parent.userId } });
      await prisma.parent.delete({ where: { id } });

      res.json({ success: true, message: 'Parent supprimé' });
    } catch (error) {
      next(error);
    }
  },

  assignStudent: async (req, res, next) => {
    try {
      const { id } = req.params;
      const { studentId } = req.body;
      await prisma.student.update({ where: { id: studentId }, data: { parentId: id } });
      const parent = await prisma.parent.findUnique({ where: { id }, include: { students: true } });
      res.json({ success: true, data: parent });
    } catch (error) {
      next(error);
    }
  },

  removeStudent: async (req, res, next) => {
    try {
      const { id, studentId } = req.params;
      await prisma.student.update({ where: { id: studentId }, data: { parentId: null } });
      res.json({ success: true, message: 'Élève retiré' });
    } catch (error) {
      next(error);
    }
  }
};