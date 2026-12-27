import bcrypt from 'bcryptjs';
import { Users } from './models/index.js';

const ADMIN_EMAIL = 'admin@learnnest.com';
const ADMIN_PASSWORD = 'Admin@123';

const existing = await Users.findOne((u) => u.email === ADMIN_EMAIL);

if (existing) {
  console.log('Admin already exists. Nothing to do.');
} else {
  await Users.create({
    name: 'System Admin',
    email: ADMIN_EMAIL,
    passwordHash: await bcrypt.hash(ADMIN_PASSWORD, 10),
    role: 'admin',
  });
  console.log(`Admin created -> ${ADMIN_EMAIL} / ${ADMIN_PASSWORD}`);
}
