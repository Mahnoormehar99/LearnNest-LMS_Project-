import { Router } from 'express';
import {
  getMyProgress,
  getCourseProgress,
  getStudentProgress,
} from '../controllers/progressController.js';
import { getDashboard } from '../controllers/dashboardController.js';
import { authenticate, authorize } from '../middleware/auth.js';

const router = Router();

router.get('/dashboard', authenticate, getDashboard);

router.get('/progress/me', authenticate, authorize('student'), getMyProgress);
router.get('/progress/courses/:courseId', authenticate, getCourseProgress);
router.get(
  '/progress/courses/:courseId/students/:studentId',
  authenticate,
  authorize('instructor', 'admin'),
  getStudentProgress
);

export default router;
