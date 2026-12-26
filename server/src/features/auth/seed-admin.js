import bcrypt from 'bcryptjs';
import { pool } from '../../shared/config/db.js';
import { ALL_PERMISSIONS } from '../../shared/middleware/auth-guard.js';
import { ensureAdminRbacColumns } from './auth.repo.js';

const [, , username, password] = process.argv;

if (!username || !password || password.length < 6) {
  console.error('Usage: node src/features/auth/seed-admin.js <username> <password (min 6 chars)>');
  process.exit(1);
}

await ensureAdminRbacColumns();
