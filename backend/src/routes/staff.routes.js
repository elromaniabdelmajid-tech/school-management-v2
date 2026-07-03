import { Router } from 'express';
import { staffController } from '../controllers/staffController.js';
import { authenticate, authorize } from '../middlewares/auth.js';

const router = Router();
router.use(authenticate);

router.get('/', staffController.getAll);
router.get('/:id', staffController.getById);
router.post('/', authorize('ADMIN'), staffController.create);
router.put('/:id', authorize('ADMIN'), staffController.update);
router.delete('/:id', authorize('ADMIN'), staffController.delete);

export default router;