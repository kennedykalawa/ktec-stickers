import { pool } from '../../shared/config/db.js';

let visitorsTableReady = false;

export async function ensureVisitorsTable() {
  if (visitorsTableReady) return;
  await pool.execute(`
    CREATE TABLE IF NOT EXISTS visitor_events (
      id BIGINT AUTO_INCREMENT PRIMARY KEY,
      session_id VARCHAR(64) NULL,
      ip_address VARCHAR(64) NULL,
      user_agent VARCHAR(255) NULL,
      page VARCHAR(64) NOT NULL,
      action VARCHAR(64) NOT NULL,
      details_json JSON NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_visitor_action (action),
      INDEX idx_visitor_created (created_at)
    )
  `);
  visitorsTableReady = true;
}

export async function insertVisitorEvent({
  sessionId,
  ipAddress,
  userAgent,
  page,
  action,
  details,
}) {
  await ensureVisitorsTable();
  await pool.execute(
    `INSERT INTO visitor_events (session_id, ip_address, user_agent, page, action, details_json)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [
      sessionId || null,
      ipAddress || null,
      userAgent || null,
      page,
      action,
      details ? JSON.stringify(details) : null,
    ],
  );
}

export async function queryVisitorEvents({ action, page, search, limit = 150 }) {
  await ensureVisitorsTable();
  const conditions = [];
  const params = [];

  if (action) {
    conditions.push('action = ?');
    params.push(action);
  }
  if (page) {
    conditions.push('page = ?');
    params.push(page);
  }
  if (search) {
    conditions.push('(ip_address LIKE ? OR page LIKE ? OR action LIKE ? OR user_agent LIKE ?)');
    const term = `%${search}%`;
    params.push(term, term, term, term);
  }

  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  const safeLimit = Math.min(Math.max(Number(limit) || 150, 1), 500);
  const [rows] = await pool.execute(
    `SELECT * FROM visitor_events ${where} ORDER BY created_at DESC LIMIT ${safeLimit}`,
    params,
  );
  return rows;
}

export async function fetchVisitorSummary24h() {
  await ensureVisitorsTable();
  const [rows] = await pool.execute(`
    SELECT
      COUNT(*) AS total_events,
      COUNT(DISTINCT ip_address) AS unique_ips,
      SUM(CASE WHEN action = 'SAVE_STICKER' OR action = 'WHATSAPP_SHARE' THEN 1 ELSE 0 END) AS order_events,
      SUM(CASE WHEN action = 'SECURITY_BLOCKED' THEN 1 ELSE 0 END) AS blocked_events
    FROM visitor_events
    WHERE created_at >= (NOW() - INTERVAL 1 DAY)
  `);
  return rows[0] || { total_events: 0, unique_ips: 0, order_events: 0, blocked_events: 0 };
}
