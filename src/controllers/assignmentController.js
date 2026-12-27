import { Assignments, Submissions, Courses } from '../models/index.js';
import { canManageCourse, canViewCourse } from '../utils/access.js';
import { removeUploadedFile } from '../config/upload.js';

const parseMaxMarks = (value) => {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? n : null;
};

const parseDate = (value) => {
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
};

// GET /api/courses/:courseId/assignments
export const listAssignments = async (req, res, next) => {
  try {
    const course = await Courses.findById(req.params.courseId);
    if (!course) return res.status(404).json({ message: 'Course not found' });

    if (!(await canViewCourse(req.user, course))) {
      return res.status(403).json({ message: 'You do not have access to this course' });
    }

    const assignments = await Assignments.findAll((a) => a.courseId === course.id);
    assignments.sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate));

    let result = assignments;

    if (req.user.role === 'student') {
      // Students also see the state of their own submission
      const mine = await Submissions.findAll((s) => s.studentId === req.user.id);
      result = assignments.map((a) => {
        const sub = mine.find((s) => s.assignmentId === a.id);
        return {
          ...a,
          mySubmission: sub
            ? { id: sub.id, status: sub.status, grade: sub.grade, isLate: sub.isLate }
            : null,
        };
      });
    } else {
      const all = await Submissions.findAll((s) => s.courseId === course.id);
      result = assignments.map((a) => ({
        ...a,
        submissionCount: all.filter((s) => s.assignmentId === a.id).length,
      }));
    }

    res.json({ assignments: result });
  } catch (err) {
    next(err);
  }
};

// POST /api/courses/:courseId/assignments   (owner instructor, admin)
export const createAssignment = async (req, res, next) => {
  try {
    const course = await Courses.findById(req.params.courseId);
    if (!course) return res.status(404).json({ message: 'Course not found' });

    if (!canManageCourse(req.user, course)) {
      return res
        .status(403)
        .json({ message: 'You can only add assignments to your own courses' });
    }

    const { title, description = '', dueDate, maxMarks = 100 } = req.body;

    if (!title || !title.trim()) {
      return res.status(400).json({ message: 'Title is required' });
    }
    const due = dueDate ? parseDate(dueDate) : null;
    if (!due) {
      return res.status(400).json({ message: 'A valid dueDate is required' });
    }
    const marks = parseMaxMarks(maxMarks);
    if (!marks) {
      return res.status(400).json({ message: 'maxMarks must be a positive number' });
    }

    const assignment = await Assignments.create({
      courseId: course.id,
      title: title.trim(),
      description: description.trim(),
      dueDate: due,
      maxMarks: marks,
      createdBy: req.user.id,
    });

    res.status(201).json({ assignment });
  } catch (err) {
    next(err);
  }
};

// GET /api/assignments/:id
export const getAssignment = async (req, res, next) => {
  try {
    const assignment = await Assignments.findById(req.params.id);
    if (!assignment) return res.status(404).json({ message: 'Assignment not found' });

    const course = await Courses.findById(assignment.courseId);
    if (!course || !(await canViewCourse(req.user, course))) {
      return res.status(403).json({ message: 'You do not have access to this assignment' });
    }

    res.json({ assignment });
  } catch (err) {
    next(err);
  }
};

// PUT /api/assignments/:id   (owner instructor, admin)
export const updateAssignment = async (req, res, next) => {
  try {
    const assignment = await Assignments.findById(req.params.id);
    if (!assignment) return res.status(404).json({ message: 'Assignment not found' });

    const course = await Courses.findById(assignment.courseId);
    if (!course || !canManageCourse(req.user, course)) {
      return res.status(403).json({ message: 'You can only edit your own assignments' });
    }

    const { title, description, dueDate, maxMarks } = req.body;
    const changes = {};

    if (title !== undefined) {
      if (!title.trim()) return res.status(400).json({ message: 'Title cannot be empty' });
      changes.title = title.trim();
    }
    if (description !== undefined) changes.description = description.trim();
    if (dueDate !== undefined) {
      const due = parseDate(dueDate);
      if (!due) return res.status(400).json({ message: 'Invalid dueDate' });
      changes.dueDate = due;
    }
    if (maxMarks !== undefined) {
      const marks = parseMaxMarks(maxMarks);
      if (!marks) return res.status(400).json({ message: 'maxMarks must be a positive number' });
      changes.maxMarks = marks;
    }

    const updated = await Assignments.update(assignment.id, changes);
    res.json({ assignment: updated });
  } catch (err) {
    next(err);
  }
};

// DELETE /api/assignments/:id   (owner instructor, admin)
export const deleteAssignment = async (req, res, next) => {
  try {
    const assignment = await Assignments.findById(req.params.id);
    if (!assignment) return res.status(404).json({ message: 'Assignment not found' });

    const course = await Courses.findById(assignment.courseId);
    if (!course || !canManageCourse(req.user, course)) {
      return res.status(403).json({ message: 'You can only delete your own assignments' });
    }

    // Cascade: delete submission files, then submission records
    const submissions = await Submissions.findAll((s) => s.assignmentId === assignment.id);
    await Promise.all(submissions.map((s) => removeUploadedFile(s.fileName)));
    await Submissions.removeWhere((s) => s.assignmentId === assignment.id);
    await Assignments.remove(assignment.id);

    res.json({ message: 'Assignment deleted' });
  } catch (err) {
    next(err);
  }
};
