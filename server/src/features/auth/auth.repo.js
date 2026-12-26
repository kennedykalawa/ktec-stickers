import { pool } from '../../shared/config/db.js';

/**
 * Ensures RBAC columns exist on the admins table for existing databases,
 * promoting the earliest admin to `super_admin` if none exists yet.
 */
export async function ensureAdminRbacColumns() {
  const [cols] = await pool.execute("SHOW COLUMNS FROM admins LIKE 'role'");
  if (cols.length === 0) {
    await pool.execute(
      "ALTER TABLE admins ADD COLUMN role ENUM('super_admin', 'admin') NOT NULL DEFAULT 'admin' AFTER password_hash",
    );
    await pool.execute('ALTER TABLE admins ADD COLUMN permissions JSON NULL AFTER role');
    await pool.execute(
      'ALTER TABLE admins ADD COLUMN is_active TINYINT(1) NOT NULL DEFAULT 1 AFTER permissions',
    );
    await pool.execute('ALTER TABLE admins ADD COLUMN created_by INT NULL AFTER is_active');
    await pool.execute(
      "UPDATE admins SET role = 'super_admin' WHERE id = (SELECT min_id FROM (SELECT MIN(id) AS min_id FROM admins) t)",
    );
  }
}

export async function findAdminByUsername(username) {
  await ensureAdminRbacColumns();
  const [rows] = await pool.execute(
    'SELECT id, username, password_hash, role, permissions, is_active, created_at FROM admins WHERE username = ? LIMIT 1',
    [username],
  );
  return rows[0] || null;
}

export async function findAdminById(id) {
  await ensureAdminRbacColumns();
  const [rows] = await pool.execute(
    'SELECT id, username, role, permissions, is_active, created_by, created_at FROM admins WHERE id = ? LIMIT 1',
    [id],
  );
  return rows[0] || null;
}

export async function listAllAdmins() {
  await ensureAdminRbacColumns();
  const [rows] = await pool.execute(
    'SELECT id, username, role, permissions, is_active, created_by, created_at FROM admins ORDER BY id ASC',
  );
  return rows;
}

export async function createAdmin({
  username,
  passwordHash,
  role = 'admin',
  permissions = [],
  createdBy = null,
}) {
  await ensureAdminRbacColumns();
  const [result] = await pool.execute(
    'INSERT INTO admins (username, password_hash, role, permissions, is_active, created_by) VALUES (?, ?, ?, ?, 1, ?)',
    [username, passwordHash, role, JSON.stringify(permissions), createdBy],
  );
  return findAdminById(result.insertId);
}

export async function updateAdminRecord(id, { role, permissions, isActive, passwordHash }) {
  await ensureAdminRbacColumns();
  const fields = [];
  const params = [];

  if (role !== undefined) {
    fields.push('role = ?');
    params.push(role);
  }
  if (permissions !== undefined) {
    fields.push('permissions = ?');
    params.push(JSON.stringify(permissions));
  }
  if (isActive !== undefined) {
