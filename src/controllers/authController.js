import bcrypt from 'bcryptjs';
import { Users, sanitizeUser } from '../models/index.js';
import { signToken } from '../utils/token.js';

export const register = async (req, res, next) => {
  try {
    const { name, email, password, role = 'student' } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ message: 'Name, email and password are required' });
    }
    if (password.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters' });
    }
    if (!['student', 'instructor'].includes(role)) {
      return res.status(400).json({ message: 'Role must be student or instructor' });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const existing = await Users.findOne((u) => u.email === normalizedEmail);
    if (existing) {
      return res.status(409).json({ message: 'Email is already registered' });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await Users.create({
      name: name.trim(),
      email: normalizedEmail,
      passwordHash,
      role,
    });

    res.status(201).json({ user: sanitizeUser(user), token: signToken(user) });
  } catch (err) {
    next(err);
  }
};

export const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required' });
    }

    const user = await Users.findOne((u) => u.email === email.trim().toLowerCase());
    const valid = user && (await bcrypt.compare(password, user.passwordHash));

    if (!valid) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    res.json({ user: sanitizeUser(user), token: signToken(user) });
  } catch (err) {
    next(err);
  }
};

export const getMe = (req, res) => {
  res.json({ user: req.user });
};
