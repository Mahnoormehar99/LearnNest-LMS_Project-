import { Announcements, Courses, Users } from '../models/index.js';
import { canManageCourse, canViewCourse } from '../utils/access.js';

// GET /api/courses/:courseId/announcements   (managers and enrolled students)
export const listAnnouncements = async (req, res, next) => {
  try {
    const course = await Courses.findById(req.params.courseId);
    if (!course) return res.status(404).json({ message: 'Course not found' });

    if (!(await canViewCourse(req.user, course))) {
      return res.status(403).json({ message: 'You do not have access to this course' });
    }

    const [announcements, users] = await Promise.all([
      Announcements.findAll((a) => a.courseId === course.id),
      Users.findAll(),
    ]);

    // Pinned first, then newest first
    announcements.sort(
      (a, b) =>
        Number(b.pinned) - Number(a.pinned) ||
        new Date(b.createdAt) - new Date(a.createdAt)
    );

    const result = announcements.map((a) => {
      const author = users.find((u) => u.id === a.createdBy);
      return { ...a, authorName: author ? author.name : 'Unknown' };
    });

    res.json({ announcements: result });
  } catch (err) {
    next(err);
  }
};

// POST /api/courses/:courseId/announcements   (owner instructor, admin)
export const createAnnouncement = async (req, res, next) => {
  try {
    const course = await Courses.findById(req.params.courseId);
    if (!course) return res.status(404).json({ message: 'Course not found' });

    if (!canManageCourse(req.user, course)) {
      return res
        .status(403)
        .json({ message: 'You can only post announcements in your own courses' });
    }

    const { title, message, pinned = false } = req.body;
    if (!title || !title.trim() || !message || !message.trim()) {
      return res.status(400).json({ message: 'Title and message are required' });
    }

    const announcement = await Announcements.create({
      courseId: course.id,
      title: title.trim(),
      message: message.trim(),
      pinned: Boolean(pinned),
      createdBy: req.user.id,
    });

    res.status(201).json({ announcement });
  } catch (err) {
    next(err);
  }
};

// PUT /api/announcements/:id   (owner instructor, admin)
export const updateAnnouncement = async (req, res, next) => {
  try {
    const announcement = await Announcements.findById(req.params.id);
    if (!announcement) return res.status(404).json({ message: 'Announcement not found' });

    const course = await Courses.findById(announcement.courseId);
    if (!course || !canManageCourse(req.user, course)) {
      return res.status(403).json({ message: 'You can only edit your own announcements' });
    }

    const { title, message, pinned } = req.body;
    const changes = {};

    if (title !== undefined) {
      if (!title.trim()) return res.status(400).json({ message: 'Title cannot be empty' });
      changes.title = title.trim();
    }
    if (message !== undefined) {
      if (!message.trim()) return res.status(400).json({ message: 'Message cannot be empty' });
      changes.message = message.trim();
    }
    if (pinned !== undefined) changes.pinned = Boolean(pinned);

    const updated = await Announcements.update(announcement.id, changes);
    res.json({ announcement: updated });
  } catch (err) {
    next(err);
  }
};

// DELETE /api/announcements/:id   (owner instructor, admin)
export const deleteAnnouncement = async (req, res, next) => {
  try {
    const announcement = await Announcements.findById(req.params.id);
    if (!announcement) return res.status(404).json({ message: 'Announcement not found' });

    const course = await Courses.findById(announcement.courseId);
    if (!course || !canManageCourse(req.user, course)) {
      return res.status(403).json({ message: 'You can only delete your own announcements' });
    }

    await Announcements.remove(announcement.id);
    res.json({ message: 'Announcement deleted' });
  } catch (err) {
    next(err);
  }
};
