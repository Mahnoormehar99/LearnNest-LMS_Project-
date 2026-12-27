import { Router } from 'express';
import {
  listAnnouncements,
  createAnnouncement,
  updateAnnouncement,
  deleteAnnouncement,
} from '../controllers/announcementController.js';
import {
  listResources,
  createResource,
  updateResource,
  deleteResource,
} from '../controllers/resourceController.js';
import { authenticate, authorize } from '../middleware/auth.js';

const router = Router();
const managers = authorize('instructor', 'admin');

// Announcements
router.get('/courses/:courseId/announcements', authenticate, listAnnouncements);
router.post('/courses/:courseId/announcements', authenticate, managers, createAnnouncement);
router.put('/announcements/:id', authenticate, managers, updateAnnouncement);
router.delete('/announcements/:id', authenticate, managers, deleteAnnouncement);

// Resources
router.get('/courses/:courseId/resources', authenticate, listResources);
router.post('/courses/:courseId/resources', authenticate, managers, createResource);
router.put('/resources/:id', authenticate, managers, updateResource);
router.delete('/resources/:id', authenticate, managers, deleteResource);

export default router;
