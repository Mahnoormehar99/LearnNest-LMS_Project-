import { Users, sanitizeUser } from '../models/index.js';

// GET /api/users/instructors   (admin)
export const listInstructors = async (req, res, next) => {
  try {
    const instructors = await Users.findAll((u) => u.role === 'instructor');
    res.json({ instructors: instructors.map(sanitizeUser) });
  } catch (err) {
    next(err);
  }
};
