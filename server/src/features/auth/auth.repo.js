import { pool } from '../../shared/config/db.js';

export async function findAdminByUsername(username) {
  const [rows] = await pool.execute(
    'SELECT id, username, password_hash, created_at FROM admins WHERE username = ? LIMIT 1',
    [username],
  );
  return rows[0] || null;
}

export async function createAdmin(username, passwordHash) {
  const [result] = await pool.execute(
    'INSERT INTO admins (username, password_hash) VALUES (?, ?)',
    [username, passwordHash],
  );
  return { id: result.insertId, username };
}

export async function countAdmins() {
  const [rows] = await pool.execute('SELECT COUNT(*) AS total FROM admins');
  return Number(rows[0]?.total || 0);
}
