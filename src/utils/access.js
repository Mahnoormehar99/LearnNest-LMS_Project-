import { Enrollments } from '../models/index.js';

// Admin manages any course; an instructor only their own
export const canManageCourse = (user, course) =>
  user.role === 'admin' || course.instructorId === user.id;

export const isEnrolled = async (courseId, studentId) =>
  Boolean(
    await Enrollments.findOne((e) => e.courseId === courseId && e.studentId === studentId)
  );

// Who may see a course's assignments: managers and enrolled students
export const canViewCourse = async (user, course) => {
  if (canManageCourse(user, course)) return true;
  if (user.role === 'student') return isEnrolled(course.id, user.id);
  return false;
};
