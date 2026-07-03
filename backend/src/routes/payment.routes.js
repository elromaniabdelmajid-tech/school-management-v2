import { Router } from 'express';
import { paymentController } from '../controllers/paymentController.js';
import { authenticate, authorize } from '../middlewares/auth.js';

const router = Router();
router.use(authenticate);

router.get('/', paymentController.getAll);
router.get('/stats', paymentController.getStats);
router.get('/student/:studentId', paymentController.getByStudent);
router.get('/:id', paymentController.getById);
router.post('/', authorize('ADMIN', 'ACCOUNTANT'), paymentController.create);
router.put('/:id', authorize('ADMIN', 'ACCOUNTANT'), paymentController.update);
router.patch('/:id/pay', authorize('ADMIN', 'ACCOUNTANT'), paymentController.markAsPaid);
router.delete('/:id', authorize('ADMIN'), paymentController.delete);

export default router;