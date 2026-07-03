import { Router } from 'express';
import { enrollmentController } from '../controllers/enrollmentController.js';
import { authenticate, authorize } from '../middlewares/auth.js';

const router = Router();
router.use(authenticate);

router.get('/', enrollmentController.getAll);
router.get('/stats', enrollmentController.getStats);
router.get('/:id', enrollmentController.getById);
router.post('/', authorize('ADMIN'), enrollmentController.create);
router.patch('/:id/status', authorize('ADMIN'), enrollmentController.updateStatus);
router.delete('/:id', authorize('ADMIN'), enrollmentController.delete);

export default router;