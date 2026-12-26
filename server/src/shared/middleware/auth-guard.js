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
