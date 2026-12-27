import {
  Courses,
  Enrollments,
  Users,
  Assignments,
  Submissions,
  Announcements,
  Resources,
  sanitizeUser,
} from '../models/index.js';
import { removeUploadedFile } from '../config/upload.js';

// Admin can manage any course; an instructor only their own
const canManage = (user, course) =>
  user.role === 'admin' || course.instructorId === user.id;

// Adds instructor name, enrolled count and "am I enrolled" to a course
const withDetails = (course, users, enrollments, viewer) => {
  const instructor = users.find((u) => u.id === course.instructorId);
  const courseEnrollments = enrollments.filter((e) => e.courseId === course.id);
  return {
    ...course,
    instructorName: instructor ? instructor.name : 'Unknown',
    enrolledCount: courseEnrollments.length,
    isEnrolled: courseEnrollments.some((e) => e.studentId === viewer.id),
  };
};

// GET /api/courses            -> course catalog
// GET /api/courses?mine=true  -> instructor: my courses, student: enrolled courses
export const listCourses = async (req, res, next) => {
  try {
    const [courses, users, enrollments] = await Promise.all([
      Courses.findAll(),
      Users.findAll(),
      Enrollments.findAll(),
    ]);

    let result = courses;

    if (req.query.mine === 'true') {
      if (req.user.role === 'instructor') {
        result = courses.filter((c) => c.instructorId === req.user.id);
      } else if (req.user.role === 'student') {
        const myCourseIds = enrollments
          .filter((e) => e.studentId === req.user.id)
          .map((e) => e.courseId);
        result = courses.filter((c) => myCourseIds.includes(c.id));
      }
    }

    res.json({
      courses: result.map((c) => withDetails(c, users, enrollments, req.user)),
    });
  } catch (err) {
    next(err);
  }
};

// GET /api/courses/:id
export const getCourse = async (req, res, next) => {
  try {
    const course = await Courses.findById(req.params.id);
    if (!course) return res.status(404).json({ message: 'Course not found' });

    const [users, enrollments] = await Promise.all([
      Users.findAll(),
      Enrollments.findAll(),
    ]);

    res.json({ course: withDetails(course, users, enrollments, req.user) });
  } catch (err) {
    next(err);
  }
};

// POST /api/courses   (instructor, admin)
export const createCourse = async (req, res, next) => {
  try {
    const { title, code, description = '', instructorId } = req.body;

    if (!title || !code) {
      return res.status(400).json({ message: 'Title and code are required' });
    }

    const normalizedCode = code.trim().toUpperCase();
    const duplicate = await Courses.findOne((c) => c.code === normalizedCode);
    if (duplicate) {
      return res.status(409).json({ message: 'A course with this code already exists' });
    }

    // Instructors own their own courses; admins must name an instructor
    let ownerId = req.user.id;
    if (req.user.role === 'admin') {
      if (!instructorId) {
        return res.status(400).json({ message: 'Admin must provide instructorId' });
      }
      const instructor = await Users.findById(instructorId);
      if (!instructor || instructor.role !== 'instructor') {
        return res.status(400).json({ message: 'instructorId must belong to an instructor' });
      }
      ownerId = instructor.id;
    }

    const course = await Courses.create({
      title: title.trim(),
      code: normalizedCode,
      description: description.trim(),
      instructorId: ownerId,
    });

    res.status(201).json({ course });
  } catch (err) {
    next(err);
  }
};

// PUT /api/courses/:id   (owner instructor or admin)
export const updateCourse = async (req, res, next) => {
  try {
    const course = await Courses.findById(req.params.id);
    if (!course) return res.status(404).json({ message: 'Course not found' });

    if (!canManage(req.user, course)) {
      return res.status(403).json({ message: 'You can only edit your own courses' });
    }

    const changes = {};
    const { title, code, description } = req.body;

    if (title !== undefined) {
      if (!title.trim()) return res.status(400).json({ message: 'Title cannot be empty' });
      changes.title = title.trim();
    }
    if (description !== undefined) changes.description = description.trim();
    if (code !== undefined) {
      const normalizedCode = code.trim().toUpperCase();
      if (!normalizedCode) return res.status(400).json({ message: 'Code cannot be empty' });
      const duplicate = await Courses.findOne(
        (c) => c.code === normalizedCode && c.id !== course.id
      );
      if (duplicate) {
        return res.status(409).json({ message: 'A course with this code already exists' });
      }
      changes.code = normalizedCode;
    }

    const updated = await Courses.update(course.id, changes);
    res.json({ course: updated });
  } catch (err) {
    next(err);
  }
};

// DELETE /api/courses/:id   (owner instructor or admin)
export const deleteCourse = async (req, res, next) => {
  try {
    const course = await Courses.findById(req.params.id);
    if (!course) return res.status(404).json({ message: 'Course not found' });

    if (!canManage(req.user, course)) {
      return res.status(403).json({ message: 'You can only delete your own courses' });
    }

    // Cascade: submission files, submissions, assignments, announcements, resources, enrollments
    const submissions = await Submissions.findAll((s) => s.courseId === course.id);
    await Promise.all(submissions.map((s) => removeUploadedFile(s.fileName)));
    await Submissions.removeWhere((s) => s.courseId === course.id);
    await Assignments.removeWhere((a) => a.courseId === course.id);
    await Announcements.removeWhere((a) => a.courseId === course.id);
    await Resources.removeWhere((r) => r.courseId === course.id);
    await Enrollments.removeWhere((e) => e.courseId === course.id);
    await Courses.remove(course.id);

    res.json({ message: 'Course deleted' });
  } catch (err) {
    next(err);
  }
};

// POST /api/courses/:id/enroll   (student)
export const enroll = async (req, res, next) => {
  try {
    const course = await Courses.findById(req.params.id);
    if (!course) return res.status(404).json({ message: 'Course not found' });

    const already = await Enrollments.findOne(
      (e) => e.courseId === course.id && e.studentId === req.user.id
    );
    if (already) {
      return res.status(409).json({ message: 'You are already enrolled in this course' });
    }

    const enrollment = await Enrollments.create({
      courseId: course.id,
      studentId: req.user.id,
    });

    res.status(201).json({ enrollment });
  } catch (err) {
    next(err);
  }
};

// DELETE /api/courses/:id/enroll   (student)
export const unenroll = async (req, res, next) => {
  try {
    const removed = await Enrollments.removeWhere(
      (e) => e.courseId === req.params.id && e.studentId === req.user.id
    );
    if (!removed) {
      return res.status(404).json({ message: 'You are not enrolled in this course' });
    }
    res.json({ message: 'Unenrolled successfully' });
  } catch (err) {
    next(err);
  }
};

// GET /api/courses/:id/students   (owner instructor or admin)
export const getCourseStudents = async (req, res, next) => {
  try {
    const course = await Courses.findById(req.params.id);
    if (!course) return res.status(404).json({ message: 'Course not found' });

    if (!canManage(req.user, course)) {
      return res.status(403).json({ message: 'You can only view students of your own courses' });
    }

    const [enrollments, users] = await Promise.all([
      Enrollments.findAll((e) => e.courseId === course.id),
      Users.findAll(),
    ]);

    const students = enrollments
      .map((e) => {
        const student = users.find((u) => u.id === e.studentId);
        return student ? { ...sanitizeUser(student), enrolledAt: e.createdAt } : null;
      })
      .filter(Boolean);

    res.json({ students });
  } catch (err) {
    next(err);
  }
};
