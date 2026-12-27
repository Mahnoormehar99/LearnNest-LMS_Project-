import { Collection } from '../utils/fileDb.js';

export const Users = new Collection('users');
export const Courses = new Collection('courses');
export const Enrollments = new Collection('enrollments');
export const Assignments = new Collection('assignments');
export const Submissions = new Collection('submissions');
export const Announcements = new Collection('announcements');
export const Resources = new Collection('resources');

// Never send the password hash to the client
export const sanitizeUser = (user) => {
  const { passwordHash, ...safeUser } = user;
  return safeUser;
};
