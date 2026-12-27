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
}

export async function purgeStickerByCode(shortCode) {
  await ensureStickersNotesColumn();
  const [result] = await pool.execute(
    'DELETE FROM stickers WHERE short_code = ? AND deleted_at IS NOT NULL',
    [shortCode],
  );
  return result.affectedRows > 0;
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
  if (pricingTablesReady) return;
  await pool.execute(`
    CREATE TABLE IF NOT EXISTS pricing_tiers (
      id VARCHAR(32) PRIMARY KEY,
      label VARCHAR(64) NOT NULL,
      width_mm INT NOT NULL,
      height_mm INT NOT NULL,
      unit_price_kes DECIMAL(10, 2) NOT NULL,
      sort_order INT NOT NULL DEFAULT 0
    )
  `);
  await pool.execute(`
    CREATE TABLE IF NOT EXISTS pricing_finishes (
      id VARCHAR(32) PRIMARY KEY,
      label VARCHAR(64) NOT NULL,
      extra_per_unit_kes DECIMAL(10, 2) NOT NULL DEFAULT 0
    )
  `);

  const [tierCount] = await pool.execute('SELECT COUNT(*) AS total FROM pricing_tiers');
  if (Number(tierCount[0]?.total || 0) === 0) {
    for (let i = 0; i < defaultTiers.length; i += 1) {
      const t = defaultTiers[i];
      await pool.execute(
        'INSERT INTO pricing_tiers (id, label, width_mm, height_mm, unit_price_kes, sort_order) VALUES (?, ?, ?, ?, ?, ?)',
        [t.id, t.label, t.widthMm, t.heightMm, t.unitPriceKes, i],
      );
    }
  } else {
    // Ensure half_a4 defaults to horizontal (210x148 mm) if it was seeded vertically
    await pool.execute(
      "UPDATE pricing_tiers SET width_mm = 210, height_mm = 148, label = 'Half A4 (Horizontal)' WHERE id = 'half_a4' AND width_mm = 148 AND height_mm = 210",
    );
  }

  const [finishCount] = await pool.execute('SELECT COUNT(*) AS total FROM pricing_finishes');
  if (Number(finishCount[0]?.total || 0) === 0) {
    for (const f of defaultFinishes) {
      await pool.execute(
        'INSERT INTO pricing_finishes (id, label, extra_per_unit_kes) VALUES (?, ?, ?)',
        [f.id, f.label, f.extraPerUnitKes],
      );
    }
  }
  await pool.execute(`
    CREATE TABLE IF NOT EXISTS pricing_settings (
      id INT PRIMARY KEY DEFAULT 1,
      normal_moq INT NOT NULL DEFAULT 3,
      bulk_moq INT NOT NULL DEFAULT 50,
      bulk_discount_50 INT NOT NULL DEFAULT 10,
      bulk_discount_100 INT NOT NULL DEFAULT 15,
      bulk_discount_250 INT NOT NULL DEFAULT 25
    )
  `);
  await pool.execute(
    'INSERT IGNORE INTO pricing_settings (id, normal_moq, bulk_moq, bulk_discount_50, bulk_discount_100, bulk_discount_250) VALUES (1, 3, 50, 10, 15, 25)',
  );
  pricingTablesReady = true;
}

export async function fetchPricingFromDb() {
  const [tiers] = await pool.execute(
    'SELECT id, label, width_mm, height_mm, unit_price_kes FROM pricing_tiers ORDER BY sort_order ASC',
  );
  const [finishes] = await pool.execute(
    'SELECT id, label, extra_per_unit_kes FROM pricing_finishes',
  );
  const [settingsRows] = await pool.execute(
    'SELECT normal_moq, bulk_moq, bulk_discount_50, bulk_discount_100, bulk_discount_250 FROM pricing_settings WHERE id = 1 LIMIT 1',
  );
  return { tiers, finishes, settings: settingsRows[0] || null };
}

export async function savePricingToDb({ sizeTiers, finishes, settings }) {
  for (let i = 0; i < sizeTiers.length; i += 1) {
    const t = sizeTiers[i];
    await pool.execute(
      `UPDATE pricing_tiers
       SET label = ?, width_mm = ?, height_mm = ?, unit_price_kes = ?, sort_order = ?
       WHERE id = ?`,
      [t.label, Number(t.widthMm), Number(t.heightMm), Number(t.unitPriceKes), i, t.id],
    );
  }
  for (const f of finishes) {
    await pool.execute(
      `UPDATE pricing_finishes
       SET label = ?, extra_per_unit_kes = ?
       WHERE id = ?`,
      [f.label, Number(f.extraPerUnitKes), f.id],
    );
  }
  if (settings) {
    await pool.execute(
      `UPDATE pricing_settings
       SET normal_moq = ?, bulk_moq = ?, bulk_discount_50 = ?, bulk_discount_100 = ?, bulk_discount_250 = ?
       WHERE id = 1`,
      [
        Number(settings.normalMoq),
        Number(settings.bulkMoq),
        Number(settings.bulkDiscount50),
        Number(settings.bulkDiscount100),
        Number(settings.bulkDiscount250),
      ],
    );
  }
  return fetchPricingFromDb();
}

export async function ensureCatalogTable() {
  if (catalogTableReady) return;
  await pool.execute(`
    CREATE TABLE IF NOT EXISTS catalog_stickers (
      id INT AUTO_INCREMENT PRIMARY KEY,
      title VARCHAR(100) NOT NULL,
      category VARCHAR(48) NOT NULL DEFAULT 'Trending',
      image_path VARCHAR(255) NOT NULL,
      default_size_tier ENUM('small', 'medium', 'half_a4', 'a4') NOT NULL DEFAULT 'small',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);
  catalogTableReady = true;
}

export async function listCatalogStickers() {
  await ensureCatalogTable();
  const [rows] = await pool.execute('SELECT * FROM catalog_stickers ORDER BY created_at DESC');
  return rows;
}

export async function insertCatalogSticker({ title, category, imagePath, defaultSizeTier }) {
  await ensureCatalogTable();
  const [result] = await pool.execute(
    'INSERT INTO catalog_stickers (title, category, image_path, default_size_tier) VALUES (?, ?, ?, ?)',
    [title, category, imagePath, defaultSizeTier],
  );
  const [rows] = await pool.execute('SELECT * FROM catalog_stickers WHERE id = ? LIMIT 1', [
    result.insertId,
  ]);
  return rows[0];
}

export async function deleteCatalogStickerById(id) {
  await ensureCatalogTable();
  const [result] = await pool.execute('DELETE FROM catalog_stickers WHERE id = ?', [id]);
  return result.affectedRows > 0;
}

export async function deleteCatalogStickersByIds(ids) {
  if (!ids.length) return 0;
  await ensureCatalogTable();
  const placeholders = ids.map(() => '?').join(', ');
  const [result] = await pool.execute(
    `DELETE FROM catalog_stickers WHERE id IN (${placeholders})`,
    ids,
  );
  return result.affectedRows;
}
