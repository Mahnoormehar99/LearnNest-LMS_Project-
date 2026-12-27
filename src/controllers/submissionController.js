import { Assignments, Submissions, Courses, Users } from '../models/index.js';
import { canManageCourse, isEnrolled } from '../utils/access.js';
import { removeUploadedFile, getUploadPath } from '../config/upload.js';

// POST /api/assignments/:id/submissions   (student, multipart field name: "file")
export const submitAssignment = async (req, res, next) => {
  // multer has already saved the file by the time we get here,
  // so every early return below must delete it again
  const uploadedName = req.file ? req.file.filename : null;
  const reject = async (status, message) => {
    await removeUploadedFile(uploadedName);
    return res.status(status).json({ message });
  };

  try {
    const assignment = await Assignments.findById(req.params.id);
    if (!assignment) return reject(404, 'Assignment not found');

    if (!(await isEnrolled(assignment.courseId, req.user.id))) {
      return reject(403, 'You must be enrolled in this course to submit');
    }
    if (!req.file) {
      return reject(400, 'Please attach a file in the "file" field');
    }

    const existing = await Submissions.findOne(
      (s) => s.assignmentId === assignment.id && s.studentId === req.user.id
    );
    if (existing && existing.status === 'graded') {
      return reject(409, 'This submission is already graded and can no longer be changed');
    }

    const now = new Date();
    const fileData = {
      originalName: req.file.originalname,
      fileName: req.file.filename,
      mimeType: req.file.mimetype,
      size: req.file.size,
      submittedAt: now.toISOString(),
      isLate: now > new Date(assignment.dueDate),
    };

    let submission;
    if (existing) {
      // Re-submission: replace the old file
      await removeUploadedFile(existing.fileName);
      submission = await Submissions.update(existing.id, fileData);
    } else {
      submission = await Submissions.create({
        assignmentId: assignment.id,
        courseId: assignment.courseId,
        studentId: req.user.id,
        ...fileData,
        status: 'submitted',
        grade: null,
        feedback: '',
      });
    }

    res.status(existing ? 200 : 201).json({ submission });
  } catch (err) {
    await removeUploadedFile(uploadedName);
    next(err);
  }
};

// GET /api/assignments/:id/my-submission   (student)
export const getMySubmission = async (req, res, next) => {
  try {
    const submission = await Submissions.findOne(
      (s) => s.assignmentId === req.params.id && s.studentId === req.user.id
    );
    if (!submission) return res.status(404).json({ message: 'You have not submitted yet' });
    res.json({ submission });
  } catch (err) {
    next(err);
  }
};

// GET /api/assignments/:id/submissions   (owner instructor, admin)
export const listSubmissions = async (req, res, next) => {
  try {
    const assignment = await Assignments.findById(req.params.id);
    if (!assignment) return res.status(404).json({ message: 'Assignment not found' });

    const course = await Courses.findById(assignment.courseId);
    if (!course || !canManageCourse(req.user, course)) {
      return res.status(403).json({ message: 'You can only view submissions of your own courses' });
    }

    const [submissions, users] = await Promise.all([
      Submissions.findAll((s) => s.assignmentId === assignment.id),
      Users.findAll(),
    ]);

    const result = submissions.map((s) => {
      const student = users.find((u) => u.id === s.studentId);
      return {
        ...s,
        studentName: student ? student.name : 'Unknown',
        studentEmail: student ? student.email : '',
      };
    });

    res.json({ assignment, submissions: result });
  } catch (err) {
    next(err);
  }
};

// PUT /api/submissions/:id/grade   (owner instructor, admin)
export const gradeSubmission = async (req, res, next) => {
  try {
    const submission = await Submissions.findById(req.params.id);
    if (!submission) return res.status(404).json({ message: 'Submission not found' });

    const assignment = await Assignments.findById(submission.assignmentId);
    const course = assignment ? await Courses.findById(assignment.courseId) : null;
    if (!course || !canManageCourse(req.user, course)) {
      return res.status(403).json({ message: 'You can only grade submissions of your own courses' });
    }

    const { grade, feedback = '' } = req.body;
    const value = Number(grade);

    if (grade === undefined || grade === null || grade === '' || !Number.isFinite(value)) {
      return res.status(400).json({ message: 'grade must be a number' });
    }
    if (value < 0 || value > assignment.maxMarks) {
      return res
        .status(400)
        .json({ message: `grade must be between 0 and ${assignment.maxMarks}` });
    }

    const updated = await Submissions.update(submission.id, {
      grade: value,
      feedback: String(feedback).trim(),
      status: 'graded',
      gradedAt: new Date().toISOString(),
      gradedBy: req.user.id,
    });

    res.json({ submission: updated });
  } catch (err) {
    next(err);
  }
};

// GET /api/submissions/:id/download   (the student who owns it, owner instructor, admin)
export const downloadSubmission = async (req, res, next) => {
  try {
    const submission = await Submissions.findById(req.params.id);
    if (!submission) return res.status(404).json({ message: 'Submission not found' });

    let allowed = req.user.role === 'student' && submission.studentId === req.user.id;
    if (!allowed) {
      const course = await Courses.findById(submission.courseId);
      allowed = Boolean(course) && canManageCourse(req.user, course);
    }
    if (!allowed) {
      return res.status(403).json({ message: 'You do not have access to this file' });
    }

    res.download(getUploadPath(submission.fileName), submission.originalName, (err) => {
      if (err && !res.headersSent) {
        res.status(404).json({ message: 'File not found on server' });
      }
    });
  } catch (err) {
    next(err);
  }
};
