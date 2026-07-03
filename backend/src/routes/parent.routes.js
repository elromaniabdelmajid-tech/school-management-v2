import { Router } from 'express';
import { parentController } from '../controllers/parentController.js';
import { authenticate, authorize } from '../middlewares/auth.js';

const router = Router();

router.use(authenticate);

router.get('/', parentController.getAll);
router.get('/:id', parentController.getById);
router.post('/', authorize('ADMIN'), parentController.create);
router.put('/:id', authorize('ADMIN'), parentController.update);
router.delete('/:id', authorize('ADMIN'), parentController.delete);
router.post('/:id/assign-student', authorize('ADMIN'), parentController.assignStudent);
router.delete('/:id/remove-student/:studentId', authorize('ADMIN'), parentController.removeStudent);

export default router;