import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { env } from '../../shared/config/env.js';
import { countAdmins, createAdmin, findAdminByUsername } from './auth.repo.js';

export async function loginAdmin({ username, password }) {
  if (!username || !password) {
    const err = new Error('Username and password are required');
    err.status = 400;
    throw err;
  }

  const admin = await findAdminByUsername(username.trim());
  if (!admin) {
    const err = new Error('Invalid credentials');
    err.status = 401;
    throw err;
  }

  const matches = await bcrypt.compare(password, admin.password_hash);
  if (!matches) {
    const err = new Error('Invalid credentials');
    err.status = 401;
    throw err;
  }

  const token = jwt.sign(
    { id: admin.id, username: admin.username, role: 'admin' },
    env.jwtSecret,
    { expiresIn: '1h' },
  );

  return {
    token,
    admin: { id: admin.id, username: admin.username },
  };
}

export async function setupInitialAdmin({ username, password }) {
