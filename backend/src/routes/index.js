import { Router } from 'express';
import authRoutes from './auth.routes.js';
import studentRoutes from './student.routes.js';
import teacherRoutes from './teacher.routes.js';
import parentRoutes from './parent.routes.js';
import classRoutes from './class.routes.js';
import subjectRoutes from './subject.routes.js';
import gradeRoutes from './grade.routes.js';
import enrollmentRoutes from './enrollment.routes.js';
import paymentRoutes from './payment.routes.js';
import scheduleRoutes from './schedule.routes.js';
import transportRoutes from './transport.routes.js';
import cantineRoutes from './cantine.routes.js';
import stockRoutes from './stock.routes.js';
import staffRoutes from './staff.routes.js';
import statisticsRoutes from './statistics.routes.js';
import settingsRoutes from './settings.routes.js';
import reportRoutes from './report.routes.js';
import notificationRoutes from './notification.routes.js';


const router = Router();

router.use('/auth', authRoutes);
router.use('/students', studentRoutes);
router.use('/teachers', teacherRoutes);
router.use('/parents', parentRoutes);
router.use('/classes', classRoutes);
router.use('/subjects', subjectRoutes);
router.use('/grades', gradeRoutes);
router.use('/enrollments', enrollmentRoutes);
router.use('/payments', paymentRoutes);
router.use('/schedules', scheduleRoutes);
router.use('/transports', transportRoutes);
router.use('/cantines', cantineRoutes);
router.use('/stocks', stockRoutes);
router.use('/staff', staffRoutes);
router.use('/statistics', statisticsRoutes);
router.use('/settings', settingsRoutes);
router.use('/reports', reportRoutes);
router.use('/notifications', notificationRoutes);

router.get('/health', (req, res) => res.json({ status: 'OK' }));

export default router;