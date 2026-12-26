import { pool } from '../../shared/config/db.js';

export async function insertSheet({ title, paperSize = 'a4', layoutJson }) {
  const [result] = await pool.execute(
    'INSERT INTO print_sheets (title, paper_size, layout_json, status) VALUES (?, ?, ?, ?)',
    [title, paperSize, JSON.stringify(layoutJson), 'draft'],
  );
  return findSheetById(result.insertId);
}

export async function findSheetById(id) {
  const [rows] = await pool.execute('SELECT * FROM print_sheets WHERE id = ? LIMIT 1', [id]);
  return rows[0] || null;
}

export async function listSheets(limit = 50) {
  const safeLimit = Math.min(Math.max(Number(limit) || 50, 1), 200);
  const [rows] = await pool.execute(
    `SELECT * FROM print_sheets ORDER BY created_at DESC LIMIT ${safeLimit}`,
  );
  return rows;
}

export async function updateSheetStatus(id, status) {
  await pool.execute('UPDATE print_sheets SET status = ? WHERE id = ?', [status, id]);
  return findSheetById(id);
}
