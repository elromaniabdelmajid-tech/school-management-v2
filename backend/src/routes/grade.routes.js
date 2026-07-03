import { Router } from 'express';
import { gradeController } from '../controllers/gradeController.js';
import { authenticate, authorize } from '../middlewares/auth.js';

const router = Router();
router.use(authenticate);

router.get('/', gradeController.getAll);
router.get('/student/:studentId', gradeController.getByStudent);
router.get('/class', gradeController.getByClass);
router.post('/', authorize('ADMIN', 'TEACHER'), gradeController.create);
router.post('/bulk', authorize('ADMIN', 'TEACHER'), gradeController.createBulk);
router.put('/:id', authorize('ADMIN', 'TEACHER'), gradeController.update);
router.delete('/:id', authorize('ADMIN'), gradeController.delete);

export default router;