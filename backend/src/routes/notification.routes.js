import { Router } from 'express';
import { authenticate, authorize } from '../middlewares/auth.js';
import { emailService } from '../services/emailService.js';
import prisma from '../config/database.js';
import { whatsappService } from '../services/whatsappService.js';


const router = Router();
router.use(authenticate);

// Envoyer un rappel de paiement à un parent
router.post('/payment-reminder/:paymentId', authorize('ADMIN', 'ACCOUNTANT'), async (req, res) => {
  try {
    const payment = await prisma.payment.findUnique({
      where: { id: req.params.paymentId },
      include: { student: { include: { parent: { include: { user: true } } } } }
    });

    if (!payment || !payment.student?.parent?.user?.email) {
      return res.status(400).json({ success: false, message: 'Parent ou email non trouvé' });
    }

    await emailService.sendPaymentReminder(
      payment.student.parent.user.email,
      `${payment.student.firstName} ${payment.student.lastName}`,
      payment.amount,
      payment.dueDate
    );

    res.json({ success: true, message: 'Rappel envoyé avec succès' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Envoyer un bulletin par email
router.post('/send-bulletin/:studentId', authorize('ADMIN', 'TEACHER'), async (req, res) => {
  try {
    const student = await prisma.student.findUnique({
      where: { id: req.params.studentId },
      include: { parent: { include: { user: true } }, grades: true }
    });

    if (!student?.parent?.user?.email) {
      return res.status(400).json({ success: false, message: 'Email parent non trouvé' });
    }

    const avg = student.grades.length > 0
      ? (student.grades.reduce((a, g) => a + g.value, 0) / student.grades.length).toFixed(2)
      : 'N/A';

    await emailService.sendBulletin(
      student.parent.user.email,
      `${student.firstName} ${student.lastName}`,
      avg,
      avg >= 16 ? 'Très Bien' : avg >= 12 ? 'Bien' : avg >= 10 ? 'Passable' : 'Insuffisant'
    );

    res.json({ success: true, message: 'Bulletin envoyé' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Envoyer un email personnalisé
router.post('/send', authorize('ADMIN'), async (req, res) => {
  try {
    const { to, subject, message } = req.body;
    await emailService.sendNotification(to, subject, message);
    res.json({ success: true, message: 'Email envoyé' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.get('/test', async (req, res) => {
  try {
    await emailService.sendTest('elromaniabdelmajid@gmail.com');
    res.json({ success: true, message: 'Email test envoyé !' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});




// Envoyer rappel paiement WhatsApp
router.post('/whatsapp/payment-reminder/:paymentId', authorize('ADMIN', 'ACCOUNTANT'), async (req, res) => {
  try {
    const payment = await prisma.payment.findUnique({
      where: { id: req.params.paymentId },
      include: { student: { include: { parent: true } } }
    });

    if (!payment?.student?.parent?.phone) {
      return res.status(400).json({ success: false, message: 'Téléphone parent non trouvé' });
    }

    await whatsappService.sendPaymentReminder(
      payment.student.parent.phone,
      `${payment.student.firstName} ${payment.student.lastName}`,
      payment.amount,
      payment.dueDate
    );

    res.json({ success: true, message: 'WhatsApp envoyé !' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Envoyer bulletin WhatsApp
router.post('/whatsapp/bulletin/:studentId', authorize('ADMIN', 'TEACHER'), async (req, res) => {
  try {
    const student = await prisma.student.findUnique({
      where: { id: req.params.studentId },
      include: { parent: true, grades: true }
    });

    if (!student?.parent?.phone) {
      return res.status(400).json({ success: false, message: 'Téléphone parent non trouvé' });
    }

    const avg = student.grades.length > 0
      ? (student.grades.reduce((a, g) => a + g.value, 0) / student.grades.length).toFixed(2)
      : 'N/A';

    await whatsappService.sendBulletin(
      student.parent.phone,
      `${student.firstName} ${student.lastName}`,
      avg,
      avg >= 16 ? 'Très Bien' : avg >= 12 ? 'Bien' : avg >= 10 ? 'Passable' : 'Insuffisant'
    );

    res.json({ success: true, message: 'Bulletin WhatsApp envoyé !' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Test WhatsApp
router.get('/whatsapp-test', async (req, res) => {
  try {
    await whatsappService.sendMessage('+212665146695', 'Test WhatsApp depuis SchoolPro v2 ! ✅');
    res.json({ success: true, message: 'WhatsApp test envoyé !' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

export default router;