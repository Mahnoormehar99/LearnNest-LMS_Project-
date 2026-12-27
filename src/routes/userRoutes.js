import { Router } from 'express';
import { listInstructors } from '../controllers/userController.js';
import { authenticate, authorize } from '../middleware/auth.js';

const router = Router();

router.get('/instructors', authenticate, authorize('admin'), listInstructors);

export default router;
