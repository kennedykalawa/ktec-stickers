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
      sticker.heightMm,
      sticker.quantity,
      sticker.unitPrice,
      sticker.totalPrice,
      sticker.finish,
      sticker.notes || null,
      sticker.imagePath,
      sticker.canvasJson ? JSON.stringify(sticker.canvasJson) : null,
      sticker.status || 'saved',
    ],
  );
  return findStickerById(result.insertId);
}

export async function findStickerById(id) {
  const [rows] = await pool.execute('SELECT * FROM stickers WHERE id = ? LIMIT 1', [id]);
  return rows[0] || null;
}

export async function findStickerByCode(shortCode) {
  const [rows] = await pool.execute(
    'SELECT * FROM stickers WHERE short_code = ? LIMIT 1',
    [shortCode],
  );
  return rows[0] || null;
}

export async function findStickersByCodes(codes) {
  if (!codes.length) return [];
  const placeholders = codes.map(() => '?').join(', ');
  const [rows] = await pool.execute(
    `SELECT * FROM stickers WHERE short_code IN (${placeholders})`,
    codes,
  );
  return rows;
}

export async function listStickers({ status, search, limit = 100 }) {
  const conditions = [];
  const params = [];

  if (status) {
    conditions.push('status = ?');
    params.push(status);
  }
  if (search) {
    conditions.push('(short_code LIKE ? OR customer_name LIKE ? OR customer_phone LIKE ?)');
    const term = `%${search}%`;
    params.push(term, term, term);
  }

  const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  const safeLimit = Math.min(Math.max(Number(limit) || 100, 1), 500);

  const [rows] = await pool.execute(
    `SELECT * FROM stickers ${whereClause} ORDER BY created_at DESC LIMIT ${safeLimit}`,
    params,
  );
  return rows;
}

export async function markWhatsappSent(shortCode) {
  await pool.execute(
    `UPDATE stickers
     SET status = IF(status = 'saved', 'sent_whatsapp', status),
         whatsapp_sent_at = COALESCE(whatsapp_sent_at, NOW())
     WHERE short_code = ?`,
    [shortCode],
  );
  return findStickerByCode(shortCode);
}

export async function updateStickerStatus(shortCode, status) {
  await pool.execute('UPDATE stickers SET status = ? WHERE short_code = ?', [
    status,
    shortCode,
  ]);
  return findStickerByCode(shortCode);
}

export async function updateStickerDesign(shortCode, { imagePath, canvasJson }) {
  await pool.execute(
    `UPDATE stickers
     SET image_path = COALESCE(?, image_path),
         canvas_json = ?
     WHERE short_code = ?`,
    [imagePath || null, canvasJson ? JSON.stringify(canvasJson) : null, shortCode],
  );
  return findStickerByCode(shortCode);
}

export async function ensurePricingTables(defaultTiers, defaultFinishes) {
  await pool.execute(`
    CREATE TABLE IF NOT EXISTS pricing_tiers (
      id VARCHAR(32) PRIMARY KEY,
      label VARCHAR(64) NOT NULL,
