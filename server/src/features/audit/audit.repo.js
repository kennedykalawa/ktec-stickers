import { pool } from '../../shared/config/db.js';

let auditTableReady = false;

/**
 * Ensures the audit_logs table exists on older databases without manual migration.
 */
export async function ensureAuditTable() {
  if (auditTableReady) return;
  await pool.execute(`
    CREATE TABLE IF NOT EXISTS audit_logs (
      id INT AUTO_INCREMENT PRIMARY KEY,
      actor_id INT NULL,
      actor_username VARCHAR(64) NOT NULL,
      action VARCHAR(64) NOT NULL,
      target VARCHAR(128) NULL,
      details_json JSON NULL,
      ip_address VARCHAR(64) NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_audit_action (action),
      INDEX idx_audit_created (created_at)
    )
  `);
  auditTableReady = true;
}

export async function insertAuditLog({
  actorId,
  actorUsername,
  action,
  target,
  details,
  ipAddress,
}) {
  await ensureAuditTable();
  await pool.execute(
    `INSERT INTO audit_logs (actor_id, actor_username, action, target, details_json, ip_address)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [
      actorId || null,
      actorUsername || 'system',
      action,
      target || null,
      details ? JSON.stringify(details) : null,
      ipAddress || null,
    ],
  );
}

export async function queryAuditLogs({ action, actor, search, limit = 100 }) {
  await ensureAuditTable();
  const conditions = [];
  const params = [];

  if (action) {
    conditions.push('action = ?');
    params.push(action);
  }
  if (actor) {
    conditions.push('actor_username LIKE ?');
    params.push(`%${actor}%`);
  }
  if (search) {
    conditions.push('(actor_username LIKE ? OR action LIKE ? OR target LIKE ?)');
    const term = `%${search}%`;
    params.push(term, term, term);
  }

  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  const safeLimit = Math.min(Math.max(Number(limit) || 100, 1), 500);
  const [rows] = await pool.execute(
    `SELECT * FROM audit_logs ${where} ORDER BY created_at DESC LIMIT ${safeLimit}`,
    params,
  );
  return rows;
}
