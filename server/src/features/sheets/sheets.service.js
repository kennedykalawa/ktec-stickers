import { changeStickerStatus, getStickersByCodes } from '../stickers/stickers.service.js';
import { findSheetById, insertSheet, listSheets, updateSheetStatus } from './sheets.repo.js';

export const A4_MM = { width: 210, height: 297 };

/**
 * Normalizes and clamps every placed sticker to physical A4 dimensions (210x297 mm)
 * before saving a print sheet layout.
 */
export function validateSheetLayout(items) {
  if (!Array.isArray(items) || items.length === 0) {
    const err = new Error('Sheet layout must include at least one sticker');
    err.status = 400;
    throw err;
  }

  return items.map((item, idx) => {
    if (!item.shortCode) {
      const err = new Error(`Layout item at index ${idx} is missing shortCode`);
      err.status = 400;
      throw err;
    }
    const widthMm = Number(item.widthMm);
    const heightMm = Number(item.heightMm);
    const xMm = Number(item.xMm ?? 0);
    const yMm = Number(item.yMm ?? 0);
    const rotationDeg = Number(item.rotationDeg ?? 0);

    if (widthMm <= 0 || heightMm <= 0) {
      const err = new Error(`Invalid dimensions for ${item.shortCode}`);
      err.status = 400;
      throw err;
    }

    return {
      shortCode: String(item.shortCode),
      imagePath: item.imagePath || '',
      xMm: Math.max(0, Math.min(A4_MM.width, xMm)),
      yMm: Math.max(0, Math.min(A4_MM.height, yMm)),
      widthMm,
      heightMm,
      rotationDeg,
    };
  });
}

function serializeSheet(row) {
  if (!row) return null;
  let layout = row.layout_json;
  if (typeof layout === 'string') {
    try {
      layout = JSON.parse(layout);
    } catch {
      layout = [];
    }
  }
  return {
    id: row.id,
    title: row.title,
    paperSize: row.paper_size,
    layout,
    status: row.status,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export async function createPrintSheet({ title, layout }) {
  const cleanTitle = (title || '').trim() || `A4 Sheet ${new Date().toLocaleDateString('en-KE')}`;
  const validated = validateSheetLayout(layout);

  const uniqueCodes = [...new Set(validated.map((item) => item.shortCode))];
  const stickers = await getStickersByCodes(uniqueCodes);
  const byCode = new Map(stickers.map((s) => [s.shortCode, s]));

  const hydratedLayout = validated.map((item) => {
    const sticker = byCode.get(item.shortCode);
    if (!sticker) {
      const err = new Error(`Sticker not found for sheet: ${item.shortCode}`);
      err.status = 404;
      throw err;
    }
    return {
      ...item,
      imagePath: sticker.imagePath,
    };
  });

  const created = await insertSheet({
    title: cleanTitle,
    paperSize: 'a4',
    layoutJson: hydratedLayout,
  });
  return serializeSheet(created);
}

export async function getAllSheets() {
  const rows = await listSheets();
  return rows.map(serializeSheet);
}

export async function markSheetAsPrinted(sheetId) {
  const existing = await findSheetById(sheetId);
  if (!existing) {
    const err = new Error(`Print sheet not found: ${sheetId}`);
    err.status = 404;
    throw err;
  }

  const updated = await updateSheetStatus(sheetId, 'printed');
  const serialized = serializeSheet(updated);

  // Respect feature boundaries by updating sticker statuses through stickers.service.
  const uniqueCodes = [...new Set(serialized.layout.map((item) => item.shortCode))];
  await Promise.all(uniqueCodes.map((code) => changeStickerStatus(code, 'printed')));

  return serialized;
}
