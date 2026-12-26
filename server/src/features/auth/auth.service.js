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

