import prisma from '../config/database.js';
import bcrypt from 'bcryptjs';

export const teacherController = {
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
      const allowedSortFields = ['firstName', 'lastName', 'phone', 'specialty'];
      const finalSortBy = allowedSortFields.includes(sortBy) ? sortBy : 'lastName';

      const where = {
        OR: search ? [
          { firstName: { contains: search, mode: 'insensitive' } },
          { lastName: { contains: search, mode: 'insensitive' } },
          { phone: { contains: search, mode: 'insensitive' } },
          { specialty: { contains: search, mode: 'insensitive' } },
        ] : undefined,
      };

      Object.keys(where).forEach(key => {
        if (where[key] === undefined) delete where[key];
      });

      const [teachers, total] = await Promise.all([
        prisma.teacher.findMany({
          where,
          skip,
          take: parseInt(limit),
          orderBy: { [finalSortBy]: sortOrder },
          include: {
            user: { select: { id: true, email: true, isActive: true } },
            classes: { select: { id: true, name: true, level: true } },
            _count: { select: { classes: true } }
          }
        }),
        prisma.teacher.count({ where })
      ]);

      res.json({
        success: true,
        data: {
          teachers,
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
      const teacher = await prisma.teacher.findUnique({
        where: { id },
        include: {
          user: { select: { id: true, email: true, role: true, isActive: true, lastLogin: true } },
          classes: {
            include: {
              students: { select: { id: true, firstName: true, lastName: true, studentId: true } },
              subjects: true
            }
          }
        }
      });

      if (!teacher) return res.status(404).json({ success: false, message: 'Enseignant non trouvé' });
      res.json({ success: true, data: teacher });
    } catch (error) {
      next(error);
    }
  },

  create: async (req, res, next) => {
    try {
      const { email, password, firstName, lastName, phone, specialty } = req.body;
      if (!firstName || !lastName) return res.status(400).json({ success: false, message: 'Prénom et nom requis' });

      let user = null;
      if (email && password) {
        const existingUser = await prisma.user.findUnique({ where: { email } });
        if (existingUser) return res.status(400).json({ success: false, message: 'Email déjà utilisé' });

        const hashedPassword = await bcrypt.hash(password, 12);
        user = await prisma.user.create({
          data: { email, password: hashedPassword, firstName, lastName, role: 'TEACHER', phone }
        });
      }

      const teacher = await prisma.teacher.create({
        data: { firstName, lastName, phone, specialty, userId: user?.id },
        include: { user: { select: { email: true } } }
      });

      res.status(201).json({ success: true, data: teacher });
    } catch (error) {
      next(error);
    }
  },

  update: async (req, res, next) => {
    try {
      const { id } = req.params;
      const { firstName, lastName, phone, specialty } = req.body;

      const teacher = await prisma.teacher.update({
        where: { id },
        data: {
          ...(firstName && { firstName }),
          ...(lastName && { lastName }),
          ...(phone !== undefined && { phone }),
          ...(specialty !== undefined && { specialty })
        },
        include: { user: { select: { email: true } }, classes: true }
      });

      res.json({ success: true, data: teacher });
    } catch (error) {
      next(error);
    }
  },

  delete: async (req, res, next) => {
    try {
      const { id } = req.params;
      const teacher = await prisma.teacher.findUnique({ where: { id } });
      if (!teacher) return res.status(404).json({ success: false, message: 'Enseignant non trouvé' });

      await prisma.class.updateMany({ where: { teacherId: id }, data: { teacherId: null } });
      if (teacher.userId) await prisma.user.delete({ where: { id: teacher.userId } });
      await prisma.teacher.delete({ where: { id } });

      res.json({ success: true, message: 'Enseignant supprimé' });
    } catch (error) {
      next(error);
    }
  },

  assignClass: async (req, res, next) => {
    try {
      const { id } = req.params;
      const { classId } = req.body;
      await prisma.class.update({ where: { id: classId }, data: { teacherId: id } });
      const teacher = await prisma.teacher.findUnique({ where: { id }, include: { classes: true } });
      res.json({ success: true, data: teacher });
    } catch (error) {
      next(error);
    }
  },

  removeClass: async (req, res, next) => {
    try {
      const { id, classId } = req.params;
      await prisma.class.update({ where: { id: classId }, data: { teacherId: null } });
      res.json({ success: true, message: 'Classe retirée' });
    } catch (error) {
      next(error);
    }
  }
};