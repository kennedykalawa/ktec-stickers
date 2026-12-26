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
