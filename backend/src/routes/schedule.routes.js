import { Router } from 'express';
import { scheduleController } from '../controllers/scheduleController.js';
import { authenticate, authorize } from '../middlewares/auth.js';

const router = Router();
router.use(authenticate);

router.get('/class/:classId', scheduleController.getByClass);
router.get('/teacher/:teacherId', scheduleController.getByTeacher);
router.get('/available/:classId', scheduleController.getAvailableSlots);
router.post('/', authorize('ADMIN'), scheduleController.create);
router.post('/bulk', authorize('ADMIN'), scheduleController.createBulk);
router.put('/:id', authorize('ADMIN'), scheduleController.update);
router.delete('/:id', authorize('ADMIN'), scheduleController.delete);

export default router;