import bcrypt from 'bcryptjs';
import { pool } from '../../shared/config/db.js';

const [, , username, password] = process.argv;

if (!username || !password || password.length < 6) {
  console.error('Usage: node src/features/auth/seed-admin.js <username> <password (min 6 chars)>');
  process.exit(1);
}

const hash = await bcrypt.hash(password, 10);
await pool.execute(
  `INSERT INTO admins (username, password_hash)
   VALUES (?, ?)
   ON DUPLICATE KEY UPDATE password_hash = VALUES(password_hash)`,
  [username.trim(), hash],
);

console.log(`Admin credentials saved for "${username.trim()}".`);
await pool.end();
