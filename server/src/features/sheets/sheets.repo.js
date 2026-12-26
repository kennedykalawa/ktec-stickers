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
