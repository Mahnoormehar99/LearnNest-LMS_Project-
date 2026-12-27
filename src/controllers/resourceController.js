import { Resources, Courses } from '../models/index.js';
import { canManageCourse, canViewCourse } from '../utils/access.js';

const ALLOWED_TYPES = ['pdf', 'document', 'video', 'link', 'other'];

// Only http and https links are accepted (blocks things like javascript:)
const isValidUrl = (value) => {
  try {
    const { protocol } = new URL(value);
    return protocol === 'http:' || protocol === 'https:';
  } catch {
    return false;
  }
};

// If no type is given, guess it from the link
const guessType = (url) => {
  const lower = url.toLowerCase().split('?')[0];
  if (lower.endsWith('.pdf')) return 'pdf';
  if (/\.(docx?|pptx?|xlsx?|txt)$/.test(lower)) return 'document';
  if (/youtube\.com|youtu\.be|vimeo\.com/.test(lower)) return 'video';
  return 'link';
};

// GET /api/courses/:courseId/resources   (managers and enrolled students)
export const listResources = async (req, res, next) => {
  try {
    const course = await Courses.findById(req.params.courseId);
    if (!course) return res.status(404).json({ message: 'Course not found' });

    if (!(await canViewCourse(req.user, course))) {
      return res.status(403).json({ message: 'You do not have access to this course' });
    }

    const resources = await Resources.findAll((r) => r.courseId === course.id);
    resources.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    res.json({ resources });
  } catch (err) {
    next(err);
  }
};

// POST /api/courses/:courseId/resources   (owner instructor, admin)
export const createResource = async (req, res, next) => {
  try {
    const course = await Courses.findById(req.params.courseId);
    if (!course) return res.status(404).json({ message: 'Course not found' });

    if (!canManageCourse(req.user, course)) {
      return res.status(403).json({ message: 'You can only add resources to your own courses' });
    }

    const { title, url, description = '', type } = req.body;

    if (!title || !title.trim()) {
      return res.status(400).json({ message: 'Title is required' });
    }
    if (!url || !isValidUrl(url.trim())) {
      return res.status(400).json({ message: 'A valid http(s) url is required' });
    }
    if (type !== undefined && !ALLOWED_TYPES.includes(type)) {
      return res.status(400).json({ message: `type must be one of: ${ALLOWED_TYPES.join(', ')}` });
    }

    const cleanUrl = url.trim();
    const resource = await Resources.create({
      courseId: course.id,
      title: title.trim(),
      url: cleanUrl,
      description: description.trim(),
      type: type || guessType(cleanUrl),
      createdBy: req.user.id,
    });

    res.status(201).json({ resource });
  } catch (err) {
    next(err);
  }
};

// PUT /api/resources/:id   (owner instructor, admin)
export const updateResource = async (req, res, next) => {
  try {
    const resource = await Resources.findById(req.params.id);
    if (!resource) return res.status(404).json({ message: 'Resource not found' });

    const course = await Courses.findById(resource.courseId);
    if (!course || !canManageCourse(req.user, course)) {
      return res.status(403).json({ message: 'You can only edit your own resources' });
    }

    const { title, url, description, type } = req.body;
    const changes = {};

    if (title !== undefined) {
      if (!title.trim()) return res.status(400).json({ message: 'Title cannot be empty' });
      changes.title = title.trim();
    }
    if (url !== undefined) {
      if (!isValidUrl(url.trim())) {
        return res.status(400).json({ message: 'A valid http(s) url is required' });
      }
      changes.url = url.trim();
    }
    if (description !== undefined) changes.description = description.trim();
    if (type !== undefined) {
      if (!ALLOWED_TYPES.includes(type)) {
        return res.status(400).json({ message: `type must be one of: ${ALLOWED_TYPES.join(', ')}` });
      }
      changes.type = type;
    }

    const updated = await Resources.update(resource.id, changes);
    res.json({ resource: updated });
  } catch (err) {
    next(err);
  }
};

// DELETE /api/resources/:id   (owner instructor, admin)
export const deleteResource = async (req, res, next) => {
  try {
    const resource = await Resources.findById(req.params.id);
    if (!resource) return res.status(404).json({ message: 'Resource not found' });

    const course = await Courses.findById(resource.courseId);
    if (!course || !canManageCourse(req.user, course)) {
      return res.status(403).json({ message: 'You can only delete your own resources' });
    }

    await Resources.remove(resource.id);
    res.json({ message: 'Resource deleted' });
  } catch (err) {
    next(err);
  }
};
