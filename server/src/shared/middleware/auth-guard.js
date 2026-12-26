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
