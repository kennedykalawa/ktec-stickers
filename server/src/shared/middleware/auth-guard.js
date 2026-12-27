import jwt from 'jsonwebtoken';
import { pool } from '../config/db.js';
import { env } from '../config/env.js';

export const ALL_PERMISSIONS = [
  'orders:view',
  'orders:edit',
  'sheets:manage',
  'catalog:manage',
  'pricing:edit',
  'audit:view',
  'users:manage',
];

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

/**
 * Verifies the Bearer JWT and loads the admin's current role, permissions,
 * and `is_active` flag from MySQL so deactivated admins are revoked immediately.
 */
export async function authGuard(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;

  if (!token) {
    return res.status(401).json({ error: 'Authentication required' });
  }

  try {
    const payload = jwt.verify(token, env.jwtSecret);
    const [rows] = await pool.execute(
      'SELECT id, username, role, permissions, is_active FROM admins WHERE id = ? LIMIT 1',
      [payload.id],
    );
    const admin = rows[0];
    if (!admin || !admin.is_active) {
      return res.status(401).json({ error: 'Account disabled or no longer exists' });
    }

    req.admin = {
      id: admin.id,
      username: admin.username,
      role: admin.role || 'super_admin',
      permissions:
        admin.role === 'super_admin'
          ? ALL_PERMISSIONS
          : parsePermissions(admin.permissions),
    };
    return next();
  } catch {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
}

/**
 * Enforces a specific capability on an admin route.
 * `super_admin` automatically has all capabilities.
 */
export function requirePermission(permission) {
  return (req, res, next) => {
    if (!req.admin) {
      return res.status(401).json({ error: 'Authentication required' });
    }
    if (
      req.admin.role === 'super_admin' ||
      req.admin.permissions?.includes(permission)
    ) {
      return next();
    }
    return res.status(403).json({ error: `Missing permission: ${permission}` });
  };
}

/**
 * Restricts a route strictly to `super_admin` accounts.
 */
export function requireSuperAdmin(req, res, next) {
  if (!req.admin) {
    return res.status(401).json({ error: 'Authentication required' });
  }
  if (req.admin.role === 'super_admin') {
    return next();
  }
  return res.status(403).json({ error: 'Super Admin access required' });
}
