import prisma from '../config/database.js';

export const enrollmentController = {
  getAll: async (req, res, next) => {
    try {
      const { 
        page = 1, limit = 10, search = '', status, academicYear,
        sortBy = 'enrollmentDate', sortOrder = 'desc'
      } = req.query;

      const skip = (parseInt(page) - 1) * parseInt(limit);
      const allowedSortFields = ['enrollmentDate', 'status', 'academicYear'];
      const finalSortBy = allowedSortFields.includes(sortBy) ? sortBy : 'enrollmentDate';

      const where = {
        OR: search ? [
          { student: { firstName: { contains: search, mode: 'insensitive' } } },
          { student: { lastName: { contains: search, mode: 'insensitive' } } },
          { student: { studentId: { contains: search, mode: 'insensitive' } } },
        ] : undefined,
        ...(status && { status }),
        ...(academicYear && { academicYear }),
      };
      Object.keys(where).forEach(k => { if (where[k] === undefined) delete where[k]; });

      const [enrollments, total] = await Promise.all([
        prisma.enrollment.findMany({
          where, skip, take: parseInt(limit),
          orderBy: { [finalSortBy]: sortOrder },
          include: {
            student: {
              select: {
                id: true, studentId: true, firstName: true, lastName: true,
                gender: true, photo: true,
                class: { select: { id: true, name: true, level: true } }
              }
            }
          }
        }),
        prisma.enrollment.count({ where })
      ]);

      // Stats
      const stats = await prisma.enrollment.groupBy({
        by: ['status'],
        _count: { id: true }
      });

      res.json({
        success: true,
        data: {
          enrollments,
          stats: {
            total: stats.reduce((a, s) => a + s._count.id, 0),
            pending: stats.find(s => s.status === 'PENDING')?._count.id || 0,
            active: stats.find(s => s.status === 'ACTIVE')?._count.id || 0,
            completed: stats.find(s => s.status === 'COMPLETED')?._count.id || 0,
            cancelled: stats.find(s => s.status === 'CANCELLED')?._count.id || 0,
          },
          pagination: { page: parseInt(page), limit: parseInt(limit), total, pages: Math.ceil(total / parseInt(limit)) }
        }
      });
    } catch (error) {
      next(error);
    }
  },

  getById: async (req, res, next) => {
    try {
      const enrollment = await prisma.enrollment.findUnique({
        where: { id: req.params.id },
        include: {
          student: {
            include: {
              class: { select: { name: true, level: true } },
              parent: { select: { firstName: true, lastName: true, phone: true } }
            }
          }
        }
      });
      if (!enrollment) return res.status(404).json({ success: false, message: 'Inscription non trouvée' });
      res.json({ success: true, data: enrollment });
    } catch (error) {
      next(error);
    }
  },

  create: async (req, res, next) => {
    try {
      const { studentId, academicYear, status } = req.body;
      if (!studentId) return res.status(400).json({ success: false, message: 'Élève requis' });

      // Vérifier si l'élève existe
      const student = await prisma.student.findUnique({ where: { id: studentId } });
      if (!student) return res.status(404).json({ success: false, message: 'Élève non trouvé' });

      // Vérifier si déjà inscrit pour cette année
      const existing = await prisma.enrollment.findFirst({
        where: { studentId, academicYear: academicYear || '2025-2026' }
      });
      if (existing) return res.status(400).json({ success: false, message: 'Élève déjà inscrit pour cette année' });

      const enrollment = await prisma.enrollment.create({
        data: {
          studentId,
          academicYear: academicYear || '2025-2026',
          status: status || 'PENDING',
          enrollmentDate: new Date()
        },
        include: {
          student: {
            select: { firstName: true, lastName: true, studentId: true }
          }
        }
      });

      res.status(201).json({ success: true, data: enrollment });
    } catch (error) {
      next(error);
    }
  },

  updateStatus: async (req, res, next) => {
    try {
      const { id } = req.params;
      const { status } = req.body;
      if (!['PENDING', 'ACTIVE', 'COMPLETED', 'CANCELLED'].includes(status)) {
        return res.status(400).json({ success: false, message: 'Statut invalide' });
      }

      const enrollment = await prisma.enrollment.update({
        where: { id },
        data: { status },
        include: { student: { select: { firstName: true, lastName: true } } }
      });

      // Si statut ACTIVE, mettre à jour la classe de l'élève si nécessaire
      if (status === 'ACTIVE' && enrollment.student.classId) {
        // L'élève est déjà dans une classe, on garde
      }

      res.json({ success: true, data: enrollment });
    } catch (error) {
      next(error);
    }
  },

  delete: async (req, res, next) => {
    try {
      await prisma.enrollment.delete({ where: { id: req.params.id } });
      res.json({ success: true, message: 'Inscription supprimée' });
    } catch (error) {
      next(error);
    }
  },

  getStats: async (req, res, next) => {
    try {
      const { academicYear } = req.query;
      const where = academicYear ? { academicYear } : {};

      const [byStatus, byMonth, total] = await Promise.all([
        prisma.enrollment.groupBy({ by: ['status'], where, _count: { id: true } }),
        prisma.$queryRaw`SELECT TO_CHAR("enrollmentDate", 'YYYY-MM') as month, COUNT(*)::int as count FROM "enrollments" GROUP BY month ORDER BY month DESC LIMIT 12`,
        prisma.enrollment.count({ where })
      ]);

      res.json({
        success: true,
        data: {
          total,
          byStatus: byStatus.map(s => ({ status: s.status, count: s._count.id })),
          byMonth
        }
      });
    } catch (error) {
      next(error);
    }
  }
};