import jwt from 'jsonwebtoken';
import prisma from '../config/database.js';
import { config } from '../config/index.js';

// Authentification de base
export const authenticate = async (req, res, next) => {
  try {
    const token = req.headers.authorization?.replace('Bearer ', '');
    
    if (!token) {
      return res.status(401).json({ 
        success: false, message: 'Token d\'authentification requis' 
      });
    }

    const decoded = jwt.verify(token, config.jwt.secret);
    const user = await prisma.user.findUnique({
  where: { id: decoded.userId },
  select: {
    id: true, email: true, role: true, firstName: true, lastName: true, isActive: true  // ← AJOUTER isActive
  }
});

    if (!user || !user.isActive) {
      return res.status(401).json({ 
        success: false, message: 'Utilisateur non trouvé ou inactif' 
      });
    }

    req.user = user;
    next();
  } catch (error) {
    return res.status(401).json({ 
      success: false, message: 'Token invalide ou expiré' 
    });
  }
};

// Autorisation par rôles
export const authorize = (...roles) => {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `Accès réservé aux rôles : ${roles.join(', ')}`
      });
    }
    next();
  };
};

// Vérification de propriété (un parent ne voit que ses enfants)
export const isOwner = (model) => {
  return async (req, res, next) => {
    // Admin voit tout
    if (req.user.role === 'ADMIN') return next();
    
    const userId = req.user.id;
    const resourceId = req.params.id;
    
    // Enseignant peut voir ses classes et élèves
    if (req.user.role === 'TEACHER' && model === 'class') {
      const teacher = await prisma.teacher.findUnique({ where: { userId } });
      if (teacher) return next();
    }
    
    // Élève ne voit que ses propres données
    if (req.user.role === 'STUDENT') {
      const student = await prisma.student.findUnique({ where: { userId } });
      if (student && (student.id === resourceId || req.path.includes(student.id))) {
        return next();
      }
    }
    
    // Parent ne voit que ses enfants
    if (req.user.role === 'PARENT') {
      const parent = await prisma.parent.findUnique({ 
        where: { userId },
        include: { students: { select: { id: true } } }
      });
      if (parent) {
        const childIds = parent.students.map(s => s.id);
        if (childIds.includes(resourceId) || req.path.split('/').some(id => childIds.includes(id))) {
          return next();
        }
      }
    }
    
    // Comptable peut voir les finances
    if (req.user.role === 'ACCOUNTANT' && ['payment', 'statistics'].includes(model)) {
      return next();
    }
    
    return res.status(403).json({ 
      success: false, 
      message: 'Accès non autorisé à cette ressource' 
    });
  };
};

// Filtre automatique des données selon le rôle
export const filterByRole = (model) => {
  return async (req, res, next) => {
    if (req.user.role === 'ADMIN') return next();
    
    const userId = req.user.id;
    
    if (req.user.role === 'STUDENT') {
      const student = await prisma.student.findUnique({ where: { userId } });
      if (student) {
        req.query.studentId = student.id;
      }
    }
    
    if (req.user.role === 'TEACHER') {
      const teacher = await prisma.teacher.findUnique({ where: { userId } });
      if (teacher) {
        req.teacherId = teacher.id;
        // Filtrer les classes de l'enseignant
        if (model === 'class') {
          req.query.teacherId = teacher.id;
        }
      }
    }
    
    if (req.user.role === 'PARENT') {
      const parent = await prisma.parent.findUnique({
        where: { userId },
        include: { students: { select: { id: true } } }
      });
      if (parent) {
        req.parentStudentIds = parent.students.map(s => s.id);
      }
    }
    
    next();
  };
};

// Log des actions sensibles
export const auditLog = (action) => {
  return (req, res, next) => {
    const log = {
      timestamp: new Date().toISOString(),
      user: req.user?.email || 'anonymous',
      role: req.user?.role || 'unknown',
      action,
      method: req.method,
      path: req.path,
      ip: req.ip
    };
    console.log('📝 AUDIT:', JSON.stringify(log));
    next();
  };
};

// Rate limiting simple
const requestCounts = new Map();
export const rateLimit = (maxRequests = 100, windowMs = 60000) => {
  return (req, res, next) => {
    const key = req.ip;
    const now = Date.now();
    
    if (!requestCounts.has(key)) {
      requestCounts.set(key, []);
    }
    
    const timestamps = requestCounts.get(key).filter(t => now - t < windowMs);
    
    if (timestamps.length >= maxRequests) {
      return res.status(429).json({
        success: false,
        message: 'Trop de requêtes. Veuillez réessayer plus tard.'
      });
    }
    
    timestamps.push(now);
    requestCounts.set(key, timestamps);
    next();
  };
};