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
const hash = await bcrypt.hash(password, 10);
await pool.execute(
  `INSERT INTO admins (username, password_hash, role, permissions, is_active)
   VALUES (?, ?, 'super_admin', ?, 1)
   ON DUPLICATE KEY UPDATE
     password_hash = VALUES(password_hash),
     role = 'super_admin',
     permissions = VALUES(permissions),
     is_active = 1`,
  [username.trim(), hash, JSON.stringify(ALL_PERMISSIONS)],
);

console.log(`Super Admin credentials saved for "${username.trim()}".`);
await pool.end();
