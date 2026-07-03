import prisma from '../config/database.js';

export const statisticsController = {
  getDashboard: async (req, res) => {
    try {
      const totalStudents = await prisma.student.count();
      const totalTeachers = await prisma.teacher.count();
      const totalParents = await prisma.parent.count();
      const totalClasses = await prisma.class.count();
      const totalSubjects = await prisma.subject.count();
      const totalStaff = await prisma.staff.count();
      const totalPayments = await prisma.payment.count();
      const paymentsSum = await prisma.payment.aggregate({ _sum: { amount: true } });
      const recentPayments = await prisma.payment.findMany({ take: 5, orderBy: { createdAt: 'desc' }, include: { student: { select: { firstName: true, lastName: true } } } });
      const studentsByGender = await prisma.student.groupBy({ by: ['gender'], _count: true });
      const studentsByClass = await prisma.class.findMany({ include: { _count: { select: { students: true } } }, orderBy: { name: 'asc' } });
      const recentEnrollments = await prisma.enrollment.findMany({ take: 5, orderBy: { enrollmentDate: 'desc' }, include: { student: { select: { firstName: true, lastName: true } } } });
      const enrollmentsByStatus = await prisma.enrollment.groupBy({ by: ['status'], _count: true });
      const lowStock = await prisma.product.count({ where: { quantity: { lte: 5 } } });

      res.json({
        success: true,
        data: {
          counts: { students: totalStudents, teachers: totalTeachers, parents: totalParents, classes: totalClasses, subjects: totalSubjects, staff: totalStaff },
          financial: { totalPayments, totalAmount: paymentsSum._sum.amount || 0, recentPayments },
          demographics: {
            studentsByGender: {
              male: studentsByGender.find(g => g.gender === 'MALE')?._count || 0,
              female: studentsByGender.find(g => g.gender === 'FEMALE')?._count || 0,
            },
            studentsByClass: studentsByClass.map(c => ({ name: c.name, count: c._count.students }))
          },
          enrollments: { recent: recentEnrollments, byStatus: enrollmentsByStatus.reduce((a, s) => ({ ...a, [s.status]: s._count }), {}) },
          stock: { lowStock }
        }
      });
    } catch (error) {
      res.status(500).json({ success: false, message: error.message });
    }
  },

  getFinancialStats: async (req, res) => {
    try {
      const byType = await prisma.payment.groupBy({ by: ['type'], _sum: { amount: true }, _count: true });
      const total = await prisma.payment.aggregate({ _sum: { amount: true }, _count: true });
      res.json({ success: true, data: { byType, totalAmount: total._sum.amount || 0, totalCount: total._count || 0 } });
    } catch (error) {
      res.status(500).json({ success: false, message: error.message });
    }
  },

  getAcademicStats: async (req, res) => {
    res.json({ success: true, data: { classStats: [], successRate: 0, excellentRate: 0, globalAverage: null } });
  }
};