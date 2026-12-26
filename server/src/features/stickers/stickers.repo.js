import { pool } from '../../shared/config/db.js';

export async function ensureStickersNotesColumn() {
  const [cols] = await pool.execute("SHOW COLUMNS FROM stickers LIKE 'notes'");
  if (cols.length === 0) {
    await pool.execute('ALTER TABLE stickers ADD COLUMN notes TEXT NULL AFTER finish');
  }
}

export async function insertSticker(sticker) {
  await ensureStickersNotesColumn();
  const [result] = await pool.execute(
    `INSERT INTO stickers (
      short_code, customer_name, customer_phone,
      size_tier, width_mm, height_mm, quantity,
      unit_price, total_price, finish, notes,
      image_path, canvas_json, status
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      sticker.shortCode,
      sticker.customerName || null,
      sticker.customerPhone || null,
      sticker.sizeTier,
      sticker.widthMm,
