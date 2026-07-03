import prisma from '../config/database.js';
import bcrypt from 'bcryptjs';

export const settingsController = {
  // Profil utilisateur
  getProfile: async (req, res, next) => {
    try {
      const user = await prisma.user.findUnique({
        where: { id: req.user.id },
        select: { id: true, email: true, firstName: true, lastName: true, role: true, avatar: true, phone: true, isActive: true, lastLogin: true, createdAt: true }
      });
      res.json({ success: true, data: user });
    } catch (error) {
      next(error);
    }
  },

  updateProfile: async (req, res, next) => {
    try {
      const { firstName, lastName, phone, email } = req.body;
      const user = await prisma.user.update({
        where: { id: req.user.id },
        data: { ...(firstName && { firstName }), ...(lastName && { lastName }), ...(phone !== undefined && { phone }), ...(email && { email }) },
        select: { id: true, email: true, firstName: true, lastName: true, role: true, phone: true }
      });
      res.json({ success: true, data: user });
    } catch (error) {
      next(error);
    }
  },

  changePassword: async (req, res, next) => {
    try {
      const { currentPassword, newPassword } = req.body;
      if (!currentPassword || !newPassword) return res.status(400).json({ success: false, message: 'Mot de passe requis' });
      if (newPassword.length < 6) return res.status(400).json({ success: false, message: '6 caractères minimum' });

      const user = await prisma.user.findUnique({ where: { id: req.user.id } });
      const valid = await bcrypt.compare(currentPassword, user.password);
      if (!valid) return res.status(400).json({ success: false, message: 'Mot de passe actuel incorrect' });

      const hashed = await bcrypt.hash(newPassword, 12);
      await prisma.user.update({ where: { id: req.user.id }, data: { password: hashed } });

      res.json({ success: true, message: 'Mot de passe modifié' });
    } catch (error) {
      next(error);
    }
  },

  // Utilisateurs
  getUsers: async (req, res, next) => {
    try {
      const { page = 1, limit = 50, search = '' } = req.query;
      const skip = (parseInt(page) - 1) * parseInt(limit);

      const where = {
        OR: search ? [
          { email: { contains: search, mode: 'insensitive' } },
          { firstName: { contains: search, mode: 'insensitive' } },
          { lastName: { contains: search, mode: 'insensitive' } },
        ] : undefined,
      };
      Object.keys(where).forEach(k => { if (where[k] === undefined) delete where[k]; });

      const [users, total] = await Promise.all([
        prisma.user.findMany({ where, skip, take: parseInt(limit), orderBy: { createdAt: 'desc' }, select: { id: true, email: true, firstName: true, lastName: true, role: true, isActive: true, lastLogin: true, createdAt: true } }),
        prisma.user.count({ where })
      ]);

      res.json({ success: true, data: { users, pagination: { page: parseInt(page), limit: parseInt(limit), total, pages: Math.ceil(total / parseInt(limit)) } } });
    } catch (error) {
      next(error);
    }
  },

  toggleUserStatus: async (req, res, next) => {
    try {
      const user = await prisma.user.findUnique({ where: { id: req.params.id } });
      const updated = await prisma.user.update({ where: { id: req.params.id }, data: { isActive: !user.isActive } });
      res.json({ success: true, data: updated });
    } catch (error) {
      next(error);
    }
  },

  // Infos établissement
  getSchoolInfo: async (req, res, next) => {
    try {
      // Pour l'instant, retourne des stats globales comme "infos établissement"
      const [totalStudents, totalTeachers, totalClasses] = await Promise.all([
        prisma.student.count(), prisma.teacher.count(), prisma.class.count()
      ]);
      res.json({
        success: true,
        data: { name: 'SchoolPro v2', version: '2.0.0', academicYear: '2025-2026', totalStudents, totalTeachers, totalClasses }
      });
    } catch (error) {
      next(error);
    }
  }
};