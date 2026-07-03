import { Router } from 'express';
import { transportController } from '../controllers/transportController.js';
import { authenticate, authorize } from '../middlewares/auth.js';

const router = Router();
router.use(authenticate);

router.get('/', transportController.getAllRoutes);
router.get('/student/:studentId', transportController.getStudentTransport);
router.get('/:id', transportController.getRoute);
router.post('/', authorize('ADMIN'), transportController.createRoute);
router.put('/:id', authorize('ADMIN'), transportController.updateRoute);
router.delete('/:id', authorize('ADMIN'), transportController.deleteRoute);
router.post('/assign', authorize('ADMIN'), transportController.assignStudent);
router.delete('/remove/:id', authorize('ADMIN'), transportController.removeStudent);
router.get('/:id/pdf', transportController.exportPdf);

export default router;