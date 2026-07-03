import { Router } from 'express';
import { reportController } from '../controllers/reportController.js';
import { authenticate } from '../middlewares/auth.js';

const router = Router();
router.use(authenticate);

router.get('/student/:studentId', reportController.getStudentReport);
router.get('/student/:studentId/pdf', reportController.generatePdf);
router.get('/class/:classId', reportController.getClassReport);

export default router;