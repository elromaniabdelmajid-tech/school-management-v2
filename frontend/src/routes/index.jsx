import enrollmentRoutes from './enrollment.routes.js';
import gradeRoutes from './grade.routes.js';
import statisticsRoutes from './statistics.routes.js';

router.use('/enrollments', enrollmentRoutes);
router.use('/grades', gradeRoutes);
router.use('/statistics', statisticsRoutes);

export { default } from './AppRoutes';