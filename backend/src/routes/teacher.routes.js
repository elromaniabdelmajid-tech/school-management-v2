import { Router } from 'express';
import { teacherController } from '../controllers/teacherController.js';
import { authenticate, authorize } from '../middlewares/auth.js';

const router = Router();

router.use(authenticate);

router.get('/', teacherController.getAll);
router.get('/:id', teacherController.getById);
router.post('/', authorize('ADMIN'), teacherController.create);
router.put('/:id', authorize('ADMIN'), teacherController.update);
router.delete('/:id', authorize('ADMIN'), teacherController.delete);
router.post('/:id/assign-class', authorize('ADMIN'), teacherController.assignClass);
router.delete('/:id/remove-class/:classId', authorize('ADMIN'), teacherController.removeClass);

export default router;