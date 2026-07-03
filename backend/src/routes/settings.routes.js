import { Router } from 'express';
import { settingsController } from '../controllers/settingsController.js';
import { authenticate, authorize } from '../middlewares/auth.js';

const router = Router();
router.use(authenticate);

router.get('/profile', settingsController.getProfile);
router.put('/profile', settingsController.updateProfile);
router.put('/password', settingsController.changePassword);
router.get('/users', authorize('ADMIN'), settingsController.getUsers);
router.patch('/users/:id/toggle', authorize('ADMIN'), settingsController.toggleUserStatus);
router.get('/school', settingsController.getSchoolInfo);

export default router;