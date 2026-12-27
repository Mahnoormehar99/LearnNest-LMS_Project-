import {
  Users,
  Courses,
  Enrollments,
  Assignments,
  Submissions,
  Announcements,
} from '../models/index.js';
import { computeCourseProgress, combineProgress } from '../utils/progress.js';

const studentDashboard = async (user) => {
  const enrollments = await Enrollments.findAll((e) => e.studentId === user.id);
  const courseIds = enrollments.map((e) => e.courseId);

  const [courses, assignments, submissions, announcements] = await Promise.all([
    Courses.findAll((c) => courseIds.includes(c.id)),
    Assignments.findAll((a) => courseIds.includes(a.courseId)),
    Submissions.findAll((s) => s.studentId === user.id),
    Announcements.findAll((a) => courseIds.includes(a.courseId)),
  ]);

  const titleOf = (courseId) => courses.find((c) => c.id === courseId)?.title || 'Unknown';
  const now = new Date();

  const perCourse = courses.map((course) =>
    computeCourseProgress(
      assignments.filter((a) => a.courseId === course.id),
      submissions
    )
  );

  const upcomingDeadlines = assignments
    .filter(
      (a) => new Date(a.dueDate) >= now && !submissions.some((s) => s.assignmentId === a.id)
    )
    .sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate))
    .slice(0, 5)
    .map((a) => ({
      id: a.id,
      title: a.title,
      dueDate: a.dueDate,
      courseId: a.courseId,
      courseTitle: titleOf(a.courseId),
    }));

  const recentAnnouncements = announcements
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    .slice(0, 5)
    .map((a) => ({ ...a, courseTitle: titleOf(a.courseId) }));

  return {
    role: 'student',
    enrolledCourses: courses.length,
    overall: combineProgress(perCourse),
    upcomingDeadlines,
    recentAnnouncements,
  };
};

const instructorDashboard = async (user) => {
  const courses = await Courses.findAll((c) => c.instructorId === user.id);
  const courseIds = courses.map((c) => c.id);

  const [enrollments, assignments, submissions, users] = await Promise.all([
    Enrollments.findAll((e) => courseIds.includes(e.courseId)),
    Assignments.findAll((a) => courseIds.includes(a.courseId)),
    Submissions.findAll((s) => courseIds.includes(s.courseId)),
    Users.findAll(),
  ]);

  const awaitingGrading = submissions
    .filter((s) => s.status === 'submitted')
    .sort((a, b) => new Date(b.submittedAt) - new Date(a.submittedAt));

  const recentSubmissions = awaitingGrading.slice(0, 5).map((s) => ({
    id: s.id,
    studentName: users.find((u) => u.id === s.studentId)?.name || 'Unknown',
    assignmentTitle: assignments.find((a) => a.id === s.assignmentId)?.title || 'Unknown',
    courseTitle: courses.find((c) => c.id === s.courseId)?.title || 'Unknown',
    submittedAt: s.submittedAt,
    isLate: s.isLate,
  }));

  return {
    role: 'instructor',
    totalCourses: courses.length,
    totalStudents: new Set(enrollments.map((e) => e.studentId)).size,
    totalAssignments: assignments.length,
    awaitingGrading: awaitingGrading.length,
    recentSubmissions,
  };
};

const adminDashboard = async () => {
  const [users, courses, enrollments, assignments, submissions] = await Promise.all([
    Users.findAll(),
    Courses.findAll(),
    Enrollments.findAll(),
    Assignments.findAll(),
    Submissions.findAll(),
  ]);

  const countRole = (role) => users.filter((u) => u.role === role).length;

  return {
    role: 'admin',
    users: {
      total: users.length,
      students: countRole('student'),
      instructors: countRole('instructor'),
      admins: countRole('admin'),
    },
    totalCourses: courses.length,
    totalEnrollments: enrollments.length,
    totalAssignments: assignments.length,
    totalSubmissions: submissions.length,
  };
};

// GET /api/dashboard   (any logged-in user, the content depends on the role)
export const getDashboard = async (req, res, next) => {
  try {
    let data;
    if (req.user.role === 'student') data = await studentDashboard(req.user);
    else if (req.user.role === 'instructor') data = await instructorDashboard(req.user);
    else data = await adminDashboard();

    res.json({ dashboard: data });
  } catch (err) {
    next(err);
  }
};
