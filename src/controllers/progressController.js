import {
  Courses,
  Enrollments,
  Assignments,
  Submissions,
  Users,
} from '../models/index.js';
import { canManageCourse, isEnrolled } from '../utils/access.js';
import { computeCourseProgress, combineProgress } from '../utils/progress.js';

const courseInfo = (c) => ({ id: c.id, title: c.title, code: c.code });

// GET /api/progress/me   (student): progress in every enrolled course
export const getMyProgress = async (req, res, next) => {
  try {
    const enrollments = await Enrollments.findAll((e) => e.studentId === req.user.id);
    const courseIds = enrollments.map((e) => e.courseId);

    const [courses, assignments, submissions] = await Promise.all([
      Courses.findAll((c) => courseIds.includes(c.id)),
      Assignments.findAll((a) => courseIds.includes(a.courseId)),
      Submissions.findAll((s) => s.studentId === req.user.id),
    ]);

    const perCourse = courses.map((course) => ({
      course: courseInfo(course),
      ...computeCourseProgress(
        assignments.filter((a) => a.courseId === course.id),
        submissions
      ),
    }));

    res.json({ overall: combineProgress(perCourse), courses: perCourse });
  } catch (err) {
    next(err);
  }
};

// GET /api/progress/courses/:courseId
//  student            -> own detailed progress in that course
//  owner instructor / admin -> summary of every enrolled student
export const getCourseProgress = async (req, res, next) => {
  try {
    const course = await Courses.findById(req.params.courseId);
    if (!course) return res.status(404).json({ message: 'Course not found' });

    const assignments = await Assignments.findAll((a) => a.courseId === course.id);

    // ----- Student view -----
    if (req.user.role === 'student') {
      if (!(await isEnrolled(course.id, req.user.id))) {
        return res.status(403).json({ message: 'You are not enrolled in this course' });
      }
      const mine = await Submissions.findAll(
        (s) => s.courseId === course.id && s.studentId === req.user.id
      );
      return res.json({
        course: courseInfo(course),
        progress: computeCourseProgress(assignments, mine),
      });
    }

    // ----- Instructor / admin view -----
    if (!canManageCourse(req.user, course)) {
      return res.status(403).json({ message: 'You can only view progress of your own courses' });
    }

    const [enrollments, users, submissions] = await Promise.all([
      Enrollments.findAll((e) => e.courseId === course.id),
      Users.findAll(),
      Submissions.findAll((s) => s.courseId === course.id),
    ]);

    const students = enrollments
      .map((e) => {
        const student = users.find((u) => u.id === e.studentId);
        if (!student) return null;

        const { assignments: _omit, ...summary } = computeCourseProgress(
          assignments,
          submissions.filter((s) => s.studentId === student.id)
        );
        return {
          student: { id: student.id, name: student.name, email: student.email },
          ...summary,
        };
      })
      .filter(Boolean);

    const graded = students.filter((s) => s.averagePercentage !== null);
    const average = (list, key) =>
      list.length
        ? Math.round((list.reduce((sum, s) => sum + s[key], 0) / list.length) * 10) / 10
        : null;

    res.json({
      course: courseInfo(course),
      summary: {
        totalStudents: students.length,
        totalAssignments: assignments.length,
        averageCompletion: average(students, 'completionPercentage'),
        averageGrade: average(graded, 'averagePercentage'),
      },
      students,
    });
  } catch (err) {
    next(err);
  }
};

// GET /api/progress/courses/:courseId/students/:studentId   (owner instructor, admin)
export const getStudentProgress = async (req, res, next) => {
  try {
    const course = await Courses.findById(req.params.courseId);
    if (!course) return res.status(404).json({ message: 'Course not found' });

    if (!canManageCourse(req.user, course)) {
      return res.status(403).json({ message: 'You can only view progress of your own courses' });
    }

    const { studentId } = req.params;
    if (!(await isEnrolled(course.id, studentId))) {
      return res.status(404).json({ message: 'This student is not enrolled in the course' });
    }

    const [student, assignments, submissions] = await Promise.all([
      Users.findById(studentId),
      Assignments.findAll((a) => a.courseId === course.id),
      Submissions.findAll((s) => s.courseId === course.id && s.studentId === studentId),
    ]);

    res.json({
      course: courseInfo(course),
      student: { id: student.id, name: student.name, email: student.email },
      progress: computeCourseProgress(assignments, submissions),
    });
  } catch (err) {
    next(err);
  }
};
