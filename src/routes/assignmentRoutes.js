import { Router } from 'express';
import {
  listAssignments,
  createAssignment,
  getAssignment,
  updateAssignment,
  deleteAssignment,
} from '../controllers/assignmentController.js';
import {
  submitAssignment,
  getMySubmission,
  listSubmissions,
  gradeSubmission,
  downloadSubmission,
} from '../controllers/submissionController.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { upload } from '../config/upload.js';

const router = Router();

// Assignments inside a course
router.get('/courses/:courseId/assignments', authenticate, listAssignments);
router.post(
  '/courses/:courseId/assignments',
  authenticate,
  authorize('instructor', 'admin'),
  createAssignment
);

// Single assignment
router.get('/assignments/:id', authenticate, getAssignment);
router.put('/assignments/:id', authenticate, authorize('instructor', 'admin'), updateAssignment);
router.delete('/assignments/:id', authenticate, authorize('instructor', 'admin'), deleteAssignment);

// Submissions of an assignment
router.post(
  '/assignments/:id/submissions',
  authenticate,
  authorize('student'),
  upload.single('file'),
  submitAssignment
);
router.get('/assignments/:id/my-submission', authenticate, authorize('student'), getMySubmission);
router.get(
  '/assignments/:id/submissions',
  authenticate,
  authorize('instructor', 'admin'),
  listSubmissions
);

// Single submission
router.put(
  '/submissions/:id/grade',
  authenticate,
  authorize('instructor', 'admin'),
  gradeSubmission
);
router.get('/submissions/:id/download', authenticate, downloadSubmission);

export default router;
