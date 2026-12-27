import { Router } from 'express';
import {
  listCourses,
  getCourse,
  createCourse,
  updateCourse,
  deleteCourse,
  enroll,
  unenroll,
  getCourseStudents,
} from '../controllers/courseController.js';
import { authenticate, authorize } from '../middleware/auth.js';

const router = Router();

// Every course route requires a logged-in user
router.use(authenticate);

router.get('/', listCourses);
router.post('/', authorize('instructor', 'admin'), createCourse);

router.get('/:id', getCourse);
router.put('/:id', authorize('instructor', 'admin'), updateCourse);
router.delete('/:id', authorize('instructor', 'admin'), deleteCourse);

router.post('/:id/enroll', authorize('student'), enroll);
router.delete('/:id/enroll', authorize('student'), unenroll);
router.get('/:id/students', authorize('instructor', 'admin'), getCourseStudents);

export default router;
