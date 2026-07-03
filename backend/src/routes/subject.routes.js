import { Router } from 'express';
import { subjectController } from '../controllers/subjectController.js';
import { authenticate, authorize } from '../middlewares/auth.js';

const router = Router();
router.use(authenticate);

router.get('/', subjectController.getAll);
router.get('/class/:classId', subjectController.getByClass);
router.get('/:id', subjectController.getById);
router.post('/', authorize('ADMIN'), subjectController.create);
router.put('/:id', authorize('ADMIN'), subjectController.update);
router.delete('/:id', authorize('ADMIN'), subjectController.delete);

export default router;