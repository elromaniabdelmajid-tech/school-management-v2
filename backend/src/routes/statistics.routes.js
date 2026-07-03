import { Router } from 'express';
import { statisticsController } from '../controllers/statisticsController.js';
import { authenticate } from '../middlewares/auth.js';

const router = Router();
router.use(authenticate);

router.get('/dashboard', statisticsController.getDashboard);
router.get('/financial', statisticsController.getFinancialStats);
router.get('/academic', statisticsController.getAcademicStats);

export default router;