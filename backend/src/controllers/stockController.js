import prisma from '../config/database.js';

export const stockController = {
  getAll: async (req, res, next) => {
    try {
      const { page = 1, limit = 50, search = '' } = req.query;
      const skip = (parseInt(page) - 1) * parseInt(limit);
      const where = { OR: search ? [{ name: { contains: search, mode: 'insensitive' } }] : undefined };
      Object.keys(where).forEach(k => { if (where[k] === undefined) delete where[k]; });

      const [products, total] = await Promise.all([
        prisma.product.findMany({ where, skip, take: parseInt(limit), orderBy: { name: 'asc' } }),
        prisma.product.count({ where })
      ]);
      res.json({ success: true, data: { products, pagination: { page: parseInt(page), limit: parseInt(limit), total, pages: Math.ceil(total / parseInt(limit)) } } });
    } catch (error) { next(error); }
  },

  getById: async (req, res, next) => {
    try {
      const product = await prisma.product.findUnique({ where: { id: req.params.id }, include: { movements: { orderBy: { createdAt: 'desc' }, take: 50 } } });
      if (!product) return res.status(404).json({ success: false, message: 'Non trouvé' });
      res.json({ success: true, data: product });
    } catch (error) { next(error); }
  },

  create: async (req, res, next) => {
    try {
      const { name, category, description, quantity, minQuantity, unit, price, location } = req.body;
      if (!name) return res.status(400).json({ success: false, message: 'Nom requis' });
      const product = await prisma.product.create({ data: { name, category: category || 'FOURNITURE', description, quantity: parseInt(quantity) || 0, minQuantity: parseInt(minQuantity) || 5, unit: unit || 'pièce', price: parseFloat(price) || 0, location } });
      res.status(201).json({ success: true, data: product });
    } catch (error) { next(error); }
  },

  update: async (req, res, next) => {
    try {
      const product = await prisma.product.update({ where: { id: req.params.id }, data: req.body });
      res.json({ success: true, data: product });
    } catch (error) { next(error); }
  },

  delete: async (req, res, next) => {
    try { await prisma.product.delete({ where: { id: req.params.id } }); res.json({ success: true, message: 'Supprimé' }); }
    catch (error) { next(error); }
  },

  addMovement: async (req, res, next) => {
    try {
      const { productId, type, quantity, reason } = req.body;
      const product = await prisma.product.findUnique({ where: { id: productId } });
      if (!product) return res.status(404).json({ success: false, message: 'Produit non trouvé' });
      const qty = parseInt(quantity);
      if (type === 'OUT' && product.quantity < qty) return res.status(400).json({ success: false, message: 'Stock insuffisant' });

      const [movement] = await prisma.$transaction([
        prisma.stockMovement.create({ data: { productId, type: type || 'IN', quantity: qty, reason } }),
        prisma.product.update({ where: { id: productId }, data: { quantity: type === 'OUT' ? product.quantity - qty : product.quantity + qty } })
      ]);
      res.status(201).json({ success: true, data: movement });
    } catch (error) { next(error); }
  },

  getMovements: async (req, res, next) => {
    try {
      const movements = await prisma.stockMovement.findMany({ orderBy: { createdAt: 'desc' }, take: 50, include: { product: { select: { name: true } } } });
      res.json({ success: true, data: movements });
    } catch (error) { next(error); }
  }
};