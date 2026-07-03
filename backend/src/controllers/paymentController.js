import prisma from '../config/database.js';

export const paymentController = {
  getAll: async (req, res, next) => {
    try {
      const { page = 1, limit = 10, search = '', type, status, sortBy = 'createdAt', sortOrder = 'desc' } = req.query;
      const skip = (parseInt(page) - 1) * parseInt(limit);
      const allowedSortFields = ['amount', 'type', 'status', 'paymentDate', 'dueDate', 'createdAt'];
      const finalSortBy = allowedSortFields.includes(sortBy) ? sortBy : 'createdAt';

      const where = {
        OR: search ? [
          { student: { firstName: { contains: search, mode: 'insensitive' } } },
          { student: { lastName: { contains: search, mode: 'insensitive' } } },
          { description: { contains: search, mode: 'insensitive' } },
        ] : undefined,
        ...(type && { type }),
        ...(status && { status }),
      };
      Object.keys(where).forEach(k => { if (where[k] === undefined) delete where[k]; });

      const [payments, total, totalAmount] = await Promise.all([
        prisma.payment.findMany({
          where, skip, take: parseInt(limit),
          orderBy: { [finalSortBy]: sortOrder },
          include: { student: { select: { id: true, studentId: true, firstName: true, lastName: true, photo: true, class: { select: { name: true } } } } }
        }),
        prisma.payment.count({ where }),
        prisma.payment.aggregate({ where, _sum: { amount: true } })
      ]);

      const stats = await prisma.payment.groupBy({ by: ['status'], _sum: { amount: true }, _count: true });

      res.json({
        success: true,
        data: {
          payments,
          stats: {
            totalAmount: totalAmount._sum.amount || 0,
            paid: stats.find(s => s.status === 'PAID')?._sum.amount || 0,
            pending: stats.find(s => s.status === 'PENDING')?._sum.amount || 0,
            countByStatus: {
              paid: stats.find(s => s.status === 'PAID')?._count || 0,
              pending: stats.find(s => s.status === 'PENDING')?._count || 0,
              cancelled: stats.find(s => s.status === 'CANCELLED')?._count || 0,
            }
          },
          pagination: { page: parseInt(page), limit: parseInt(limit), total, pages: Math.ceil(total / parseInt(limit)) }
        }
      });
    } catch (error) { next(error); }
  },

  getById: async (req, res, next) => {
    try {
      const payment = await prisma.payment.findUnique({
        where: { id: req.params.id },
        include: { student: { include: { class: { select: { name: true } }, parent: { select: { firstName: true, lastName: true, phone: true } } } } }
      });
      if (!payment) return res.status(404).json({ success: false, message: 'Paiement non trouvé' });
      res.json({ success: true, data: payment });
    } catch (error) { next(error); }
  },

  create: async (req, res, next) => {
    try {
      const { studentId, amount, type, dueDate, description, status } = req.body;
      if (!studentId || !amount) return res.status(400).json({ success: false, message: 'Élève et montant requis' });

      const payment = await prisma.payment.create({
        data: { studentId, amount: parseFloat(amount), type: type || 'TUITION', dueDate: dueDate ? new Date(dueDate) : null, description, status: status || 'PENDING' },
        include: { student: { select: { firstName: true, lastName: true, studentId: true } } }
      });

      res.status(201).json({ success: true, data: payment });
    } catch (error) { next(error); }
  },

  update: async (req, res, next) => {
    try {
      const { amount, type, dueDate, description, status, paymentDate } = req.body;
      const payment = await prisma.payment.update({
        where: { id: req.params.id },
        data: {
          ...(amount && { amount: parseFloat(amount) }),
          ...(type && { type }),
          ...(dueDate && { dueDate: new Date(dueDate) }),
          ...(description !== undefined && { description }),
          ...(status && { status }),
          ...(paymentDate && { paymentDate: new Date(paymentDate) }),
          ...(status === 'PAID' && !paymentDate && { paymentDate: new Date() })
        },
        include: { student: { select: { firstName: true, lastName: true } } }
      });
      res.json({ success: true, data: payment });
    } catch (error) { next(error); }
  },

  markAsPaid: async (req, res, next) => {
    try {
      const payment = await prisma.payment.update({
        where: { id: req.params.id },
        data: { status: 'PAID', paymentDate: new Date() },
        include: { student: { select: { firstName: true, lastName: true } } }
      });
      res.json({ success: true, data: payment });
    } catch (error) { next(error); }
  },

  delete: async (req, res, next) => {
    try {
      await prisma.payment.delete({ where: { id: req.params.id } });
      res.json({ success: true, message: 'Paiement supprimé' });
    } catch (error) { next(error); }
  },

  getByStudent: async (req, res, next) => {
    try {
      const payments = await prisma.payment.findMany({
        where: { studentId: req.params.studentId },
        orderBy: { createdAt: 'desc' }
      });
      res.json({ success: true, data: payments });
    } catch (error) { next(error); }
  },

  getStats: async (req, res, next) => {
    try {
      const [byType, summary] = await Promise.all([
        prisma.payment.groupBy({ by: ['type'], _sum: { amount: true }, _count: true }),
        prisma.payment.aggregate({ _sum: { amount: true }, _count: true })
      ]);
      res.json({ success: true, data: { byType, totalAmount: summary._sum.amount || 0, totalCount: summary._count || 0 } });
    } catch (error) { next(error); }
  }
};