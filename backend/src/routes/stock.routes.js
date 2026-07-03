import { Router } from 'express';
import { stockController } from '../controllers/stockController.js';
import { authenticate, authorize } from '../middlewares/auth.js';

const router = Router();
router.use(authenticate);

router.get('/', stockController.getAll);
router.get('/movements', stockController.getMovements);
router.get('/:id', stockController.getById);
router.post('/', authorize('ADMIN'), stockController.create);
router.put('/:id', authorize('ADMIN'), stockController.update);
router.delete('/:id', authorize('ADMIN'), stockController.delete);
router.post('/movement', authorize('ADMIN'), stockController.addMovement);

export default router;