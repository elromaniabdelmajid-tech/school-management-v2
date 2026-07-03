import { Router } from 'express';
import { studentController } from '../controllers/studentController.js';
import { authenticate, authorize, isOwner, filterByRole, auditLog } from '../middlewares/auth.js';
import upload from '../middlewares/upload.js';

const router = Router();

router.use(authenticate);

// Liste filtrée par rôle
router.get('/', filterByRole('student'), studentController.getAll);
router.get('/export/excel', authorize('ADMIN'), studentController.exportExcel);

// Détail avec vérification propriétaire
router.get('/:id', isOwner('student'), studentController.getById);

// Création réservée admin
router.post('/', authorize('ADMIN'), auditLog('create-student'), studentController.create);

// Modification
router.put('/:id', authorize('ADMIN'), studentController.update);

// Suppression
router.delete('/:id', authorize('ADMIN'), auditLog('delete-student'), studentController.delete);

// Upload photo
router.post('/:id/photo', authorize('ADMIN'), upload.single('photo'), studentController.uploadPhoto);

// QR Code (accessible par le propriétaire)
router.post('/:id/qrcode', isOwner('student'), studentController.generateQrCode);

// Carte PDF
router.get('/:id/card', isOwner('student'), studentController.generateCard);

export default router;