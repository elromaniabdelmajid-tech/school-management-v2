import prisma from '../config/database.js';

export const transportController = {
  // Routes de transport
  getAllRoutes: async (req, res, next) => {
    try {
      const { page = 1, limit = 50, search = '', isActive } = req.query;
      const skip = (parseInt(page) - 1) * parseInt(limit);

      const where = {
        OR: search ? [
          { routeName: { contains: search, mode: 'insensitive' } },
          { driverName: { contains: search, mode: 'insensitive' } },
          { vehicleNumber: { contains: search, mode: 'insensitive' } },
        ] : undefined,
        ...(isActive !== undefined && { isActive: isActive === 'true' }),
      };
      Object.keys(where).forEach(k => { if (where[k] === undefined) delete where[k]; });

      const [routes, total] = await Promise.all([
        prisma.transport.findMany({
          where, skip, take: parseInt(limit),
          orderBy: { routeName: 'asc' },
          include: {
  students: {
    include: { student: { select: { id: true, firstName: true, lastName: true, studentId: true, class: { select: { name: true } } } } }
  },
  _count: { select: { students: true } }
}
        }),
        prisma.transport.count({ where })
      ]);

      res.json({ success: true, data: { routes, pagination: { page: parseInt(page), limit: parseInt(limit), total, pages: Math.ceil(total / parseInt(limit)) } } });
    } catch (error) {
      next(error);
    }
  },

  getRoute: async (req, res, next) => {
    try {
      const route = await prisma.transport.findUnique({
        where: { id: req.params.id },
        include: {
          students: {
            include: { student: { select: { id: true, firstName: true, lastName: true, studentId: true, phone: true, class: { select: { name: true } } } } }
          }
        }
      });
      if (!route) return res.status(404).json({ success: false, message: 'Route non trouvée' });
      res.json({ success: true, data: route });
    } catch (error) {
      next(error);
    }
  },

  createRoute: async (req, res, next) => {
    try {
      const { routeName, vehicleNumber, driverName, driverPhone, capacity, fee, description } = req.body;
      if (!routeName) return res.status(400).json({ success: false, message: 'Nom de la route requis' });

      const route = await prisma.transport.create({
        data: { routeName, vehicleNumber, driverName, driverPhone, capacity: capacity || 30, fee: fee || 0, description }
      });
      res.status(201).json({ success: true, data: route });
    } catch (error) {
      next(error);
    }
  },

  updateRoute: async (req, res, next) => {
    try {
      const { routeName, vehicleNumber, driverName, driverPhone, capacity, fee, description, isActive } = req.body;
     const route = await prisma.transport.create({
  data: { 
    routeName, 
    vehicleNumber, 
    driverName, 
    driverPhone, 
    capacity: parseInt(capacity) || 30, 
    fee: parseFloat(fee) || 0, 
    description 
  }
});



      res.json({ success: true, data: route });
    } catch (error) {
      next(error);
    }
  },

  deleteRoute: async (req, res, next) => {
    try {
      await prisma.transport.delete({ where: { id: req.params.id } });
      res.json({ success: true, message: 'Route supprimée' });
    } catch (error) {
      next(error);
    }
  },

  // Élèves dans le transport
  assignStudent: async (req, res, next) => {
    try {
      const { transportId, studentId } = req.body;
      if (!transportId || !studentId) return res.status(400).json({ success: false, message: 'Transport et élève requis' });

      const existing = await prisma.transportStudent.findUnique({
        where: { studentId_transportId: { studentId, transportId } }
      });
      if (existing) return res.status(400).json({ success: false, message: 'Élève déjà assigné' });

      const ts = await prisma.transportStudent.create({
        data: { studentId, transportId },
        include: { student: { select: { firstName: true, lastName: true } }, transport: { select: { routeName: true } } }
      });

      res.status(201).json({ success: true, data: ts });
    } catch (error) {
      next(error);
    }
  },

  removeStudent: async (req, res, next) => {
    try {
      await prisma.transportStudent.delete({ where: { id: req.params.id } });
      res.json({ success: true, message: 'Élève retiré du transport' });
    } catch (error) {
      next(error);
    }
  },

  getStudentTransport: async (req, res, next) => {
    try {
      const transport = await prisma.transportStudent.findFirst({
        where: { studentId: req.params.studentId, isActive: true },
        include: { transport: true }
      });
      res.json({ success: true, data: transport });
    } catch (error) {
      next(error);
    }
  },
  
   exportPdf: async (req, res, next) => {
    try {
      const PDFDocument = (await import('pdfkit')).default;
      const route = await prisma.transport.findUnique({
        where: { id: req.params.id },
        include: {
          students: {
            where: { isActive: true },
            include: { student: { select: { studentId: true, firstName: true, lastName: true, phone: true, class: { select: { name: true } } } } }
          }
        }
      });

      if (!route) return res.status(404).json({ success: false, message: 'Route non trouvée' });

      const doc = new PDFDocument({ size: 'A4', margin: 50 });
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename=transport-${route.routeName.replace(/\s/g, '-')}.pdf`);
      doc.pipe(res);

      doc.fontSize(18).font('Helvetica-Bold').text(`Liste des élèves - ${route.routeName}`, { align: 'center' });
      doc.moveDown(0.5);
      doc.fontSize(11).font('Helvetica').text(`Chauffeur : ${route.driverName || 'N/A'} | Véhicule : ${route.vehicleNumber || 'N/A'} | Capacité : ${route.students.length}/${route.capacity}`, { align: 'center' });
      doc.moveDown(2);

      const tableTop = doc.y;
      const col1 = 50, col2 = 80, col3 = 160, col4 = 370, col5 = 460;

      doc.fontSize(10).font('Helvetica-Bold');
      doc.text('N°', col1, tableTop, { width: 25, align: 'center' });
      doc.text('ID', col2, tableTop, { width: 75 });
      doc.text('Nom et Prénom', col3, tableTop, { width: 200 });
      doc.text('Classe', col4, tableTop, { width: 85 });
      doc.text('Téléphone', col5, tableTop, { width: 90 });

      doc.moveDown(0.5);
      doc.moveTo(50, doc.y).lineTo(550, doc.y).stroke('#cccccc');
      doc.moveDown(0.5);

      doc.fontSize(9).font('Helvetica');
      let y = doc.y;

      route.students.forEach((ts, i) => {
        if (i % 2 === 0) doc.rect(48, y - 2, 504, 18).fill('#f9fafb');
        doc.fillColor('#111827');
        doc.text(`${i + 1}`, col1, y, { width: 25, align: 'center' });
        doc.text(ts.student.studentId, col2, y, { width: 75 });
        doc.text(`${ts.student.firstName} ${ts.student.lastName}`, col3, y, { width: 200 });
        doc.text(ts.student.class?.name || 'N/A', col4, y, { width: 85 });
        doc.text(ts.student.phone || 'N/A', col5, y, { width: 90 });
        y += 20;
        if (y > 750) { doc.addPage(); y = 50; }
      });

      doc.moveTo(50, y).lineTo(550, y).stroke('#cccccc');
      doc.moveDown();
      doc.fontSize(11).font('Helvetica-Bold').fillColor('#111827');
      doc.text(`Total : ${route.students.length} élèves`, { align: 'right' });
      doc.moveDown(2);
      doc.fontSize(8).font('Helvetica').fillColor('gray').text('Document généré automatiquement - SchoolPro v2', { align: 'center' });

      doc.end();
    } catch (error) { next(error); }
  }
  
};

