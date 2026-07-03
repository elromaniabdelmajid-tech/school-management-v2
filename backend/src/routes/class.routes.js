import { Router } from 'express';
import { classController } from '../controllers/classController.js';
import { authenticate, authorize } from '../middlewares/auth.js';

const router = Router();
router.use(authenticate);

router.get('/', classController.getAll);
router.get('/:id', classController.getById);
router.get('/:id/students', classController.getStudents);
router.post('/', authorize('ADMIN'), classController.create);
router.put('/:id', authorize('ADMIN'), classController.update);
router.delete('/:id', authorize('ADMIN'), classController.delete);

export default router;