import { pool } from '../../shared/config/db.js';

let notesColumnReady = false;
let pricingTablesReady = false;
let catalogTableReady = false;

export async function ensureStickersNotesColumn() {
  if (notesColumnReady) return;
  const [cols] = await pool.execute("SHOW COLUMNS FROM stickers LIKE 'notes'");
  if (cols.length === 0) {
    await pool.execute('ALTER TABLE stickers ADD COLUMN notes TEXT NULL AFTER finish');
  }
  const [orderTypeCols] = await pool.execute("SHOW COLUMNS FROM stickers LIKE 'order_type'");
  if (orderTypeCols.length === 0) {
    await pool.execute(
      "ALTER TABLE stickers ADD COLUMN order_type ENUM('normal', 'bulk') NOT NULL DEFAULT 'normal' AFTER finish",
    );
    await pool.execute(
      'ALTER TABLE stickers ADD COLUMN organization_name VARCHAR(120) NULL AFTER order_type',
    );
    await pool.execute(
      'ALTER TABLE stickers ADD COLUMN discount_percent INT NOT NULL DEFAULT 0 AFTER organization_name',
    );
  }
  const [deletedCols] = await pool.execute("SHOW COLUMNS FROM stickers LIKE 'deleted_at'");
  if (deletedCols.length === 0) {
    await pool.execute('ALTER TABLE stickers ADD COLUMN deleted_at DATETIME NULL AFTER whatsapp_sent_at');
  }
  notesColumnReady = true;
}

export async function insertSticker(sticker) {
  await ensureStickersNotesColumn();
  const [result] = await pool.execute(
    `INSERT INTO stickers (
      short_code, customer_name, customer_phone,
      size_tier, width_mm, height_mm, quantity,
      unit_price, total_price, finish, order_type, organization_name, discount_percent, notes,
      image_path, canvas_json, status
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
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
      sticker.orderType || 'normal',
      sticker.organizationName || null,
      sticker.discountPercent || 0,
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

export async function listStickers({
  status,
  orderType,
  search,
  activeOnly = false,
  onlyDeleted = false,
  limit = 100,
}) {
  await ensureStickersNotesColumn();
  const conditions = [];
  const params = [];

  if (onlyDeleted) {
    conditions.push('deleted_at IS NOT NULL');
  } else {
    conditions.push('deleted_at IS NULL');
  }

  if (status) {
    conditions.push('status = ?');
    params.push(status);
  } else if (activeOnly && !search && !onlyDeleted) {
    conditions.push("status != 'printed'");
  }

  if (orderType) {
    conditions.push('order_type = ?');
    params.push(orderType);
  }
  if (search) {
    conditions.push(
      '(short_code LIKE ? OR customer_name LIKE ? OR customer_phone LIKE ? OR organization_name LIKE ?)',
    );
    const term = `%${search}%`;
    params.push(term, term, term, term);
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

export async function softDeleteStickerByCode(shortCode) {
  await ensureStickersNotesColumn();
  const [result] = await pool.execute(
    'UPDATE stickers SET deleted_at = NOW() WHERE short_code = ? AND deleted_at IS NULL',
    [shortCode],
  );
  return result.affectedRows > 0;
}

export async function restoreStickerByCode(shortCode) {
  await ensureStickersNotesColumn();
  await pool.execute('UPDATE stickers SET deleted_at = NULL WHERE short_code = ?', [shortCode]);
  return findStickerByCode(shortCode);
