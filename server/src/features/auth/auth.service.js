import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { env } from '../../shared/config/env.js';
import { ALL_PERMISSIONS } from '../../shared/middleware/auth-guard.js';
import { recordAudit } from '../audit/audit.service.js';
import {
  countSuperAdmins,
  createAdmin,
  deleteAdminById,
  findAdminById,
  findAdminByUsername,
  listAllAdmins,
  updateAdminRecord,
} from './auth.repo.js';

function parsePermissions(raw) {
  if (Array.isArray(raw)) return raw;
  if (typeof raw === 'string') {
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }
  return [];
}

function serializeAdmin(row) {
  if (!row) return null;
  const role = row.role || 'admin';
  return {
    id: row.id,
    username: row.username,
    role,
    permissions: role === 'super_admin' ? ALL_PERMISSIONS : parsePermissions(row.permissions),
    isActive: Boolean(row.is_active),
    createdBy: row.created_by || null,
    createdAt: row.created_at,
  };
}

export async function loginAdmin({ username, password }, req) {
  if (!username || !password) {
    const err = new Error('Username and password are required');
    err.status = 400;
    throw err;
  }

  const cleanUsername = username.trim();
  const admin = await findAdminByUsername(cleanUsername);
  if (!admin) {
    await recordAudit({
      req,
      actor: { username: cleanUsername },
      action: 'LOGIN_FAILED',
      target: cleanUsername,
      details: { reason: 'unknown_user' },
    });
    const err = new Error('Invalid credentials');
    err.status = 401;
    throw err;
  }

  if (!admin.is_active) {
    await recordAudit({
      req,
      actor: { id: admin.id, username: admin.username },
      action: 'LOGIN_FAILED',
      target: admin.username,
      details: { reason: 'account_disabled' },
    });
    const err = new Error('This admin account has been disabled');
    err.status = 403;
    throw err;
  }

  const matches = await bcrypt.compare(password, admin.password_hash);
  if (!matches) {
    await recordAudit({
      req,
      actor: { id: admin.id, username: admin.username },
      action: 'LOGIN_FAILED',
      target: admin.username,
      details: { reason: 'wrong_password' },
    });
    const err = new Error('Invalid credentials');
    err.status = 401;
    throw err;
  }

  const token = jwt.sign(
    { id: admin.id, username: admin.username, role: admin.role || 'super_admin' },
    env.jwtSecret,
    { expiresIn: '1h' },
  );

  await recordAudit({
    req,
    actor: { id: admin.id, username: admin.username },
    action: 'LOGIN_SUCCESS',
    target: admin.username,
  });

  return {
    token,
    admin: serializeAdmin(admin),
  };
}

export async function getAllAdmins() {
  const rows = await listAllAdmins();
  return rows.map(serializeAdmin);
}

export async function createSubAdmin(payload, actor, req) {
  const username = (payload.username || '').trim();
  const password = payload.password || '';
  const role = payload.role === 'super_admin' ? 'super_admin' : 'admin';
  const permissions = Array.isArray(payload.permissions)
    ? payload.permissions.filter((p) => ALL_PERMISSIONS.includes(p))
    : ['orders:view'];

  if (!username || username.length < 3) {
    const err = new Error('Username must be at least 3 characters');
    err.status = 400;
