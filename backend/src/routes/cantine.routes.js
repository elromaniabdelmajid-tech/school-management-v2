import { Router } from 'express';
import { cantineController } from '../controllers/cantineController.js';
import { authenticate, authorize } from '../middlewares/auth.js';

const router = Router();
router.use(authenticate);

router.get('/', cantineController.getAll);
router.get('/student/:studentId', cantineController.getStudentCantine);
router.get('/:id', cantineController.getById);
router.post('/', authorize('ADMIN'), cantineController.create);
router.put('/:id', authorize('ADMIN'), cantineController.update);
router.delete('/:id', authorize('ADMIN'), cantineController.delete);
router.post('/assign', authorize('ADMIN'), cantineController.assignStudent);
router.delete('/remove/:id', authorize('ADMIN'), cantineController.removeStudent);
router.get('/:id/pdf', cantineController.exportPdf);

export default router;