import { env } from '../../shared/config/env.js';
import { persistUploadedImage } from '../../shared/middleware/upload.js';
import { generateShortCode } from '../../shared/utils/code-generator.js';
import { formatKes } from '../../shared/utils/currency.js';
import {
  DEFAULT_FINISH_OPTIONS,
  DEFAULT_SIZE_TIERS,
  calculateStickerPrice,
  mmTo300DpiPx,
} from './stickers.pricing.js';
import {
  deleteCatalogStickerById,
  deleteCatalogStickersByIds,
  ensurePricingTables,
  fetchPricingFromDb,
  findStickerByCode,
  findStickersByCodes,
  insertCatalogSticker,
  insertSticker,
  listCatalogStickers,
  listStickers,
  markWhatsappSent,
  savePricingToDb,
  updateStickerDesign,
  updateStickerStatus,
} from './stickers.repo.js';

const VALID_STATUSES = ['saved', 'sent_whatsapp', 'paid', 'printed'];

function resolveImageUrl(imagePath) {
  if (!imagePath) return '';
  return imagePath.startsWith('http://') || imagePath.startsWith('https://')
    ? imagePath
    : `${env.publicBaseUrl}${imagePath}`;
}

export function buildWhatsappShareUrl(sticker) {
  const imageUrl = resolveImageUrl(sticker.image_path);
  const tierLabel = DEFAULT_SIZE_TIERS[sticker.size_tier]?.label || sticker.size_tier;
  const lines = [
    `Hi Ktec Stickers! I created a sticker order (${sticker.short_code}).`,
    `Size: ${tierLabel} (${sticker.width_mm}x${sticker.height_mm} mm)`,
    `Finish: ${sticker.finish}`,
    `Qty: ${sticker.quantity}`,
    `Total: ${formatKes(sticker.total_price)}`,
    ...(sticker.notes ? [`Notes: ${sticker.notes}`] : []),
    `Order Ref: ${imageUrl}`,
  ];
  const text = encodeURIComponent(lines.join('\n'));
  return `https://wa.me/${env.whatsappNumber}?text=${text}`;
}

function serializeSticker(row) {
  if (!row) return null;
  let parsedCanvas = row.canvas_json;
  if (typeof parsedCanvas === 'string') {
    try {
      parsedCanvas = JSON.parse(parsedCanvas);
    } catch {
      parsedCanvas = null;
    }
  }

  return {
    id: row.id,
    shortCode: row.short_code,
    customerName: row.customer_name,
    customerPhone: row.customer_phone,
    sizeTier: row.size_tier,
    widthMm: row.width_mm,
    heightMm: row.height_mm,
    quantity: row.quantity,
    unitPrice: Number(row.unit_price),
    totalPrice: Number(row.total_price),
    finish: row.finish,
    notes: row.notes || '',
    imagePath: row.image_path,
    imageUrl: resolveImageUrl(row.image_path),
    canvasJson: parsedCanvas,
    status: row.status,
    whatsappSentAt: row.whatsapp_sent_at,
    whatsappUrl: buildWhatsappShareUrl(row),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function getPricingCatalog() {
  return {
    currency: 'KES',
    sizeTiers: Object.values(DEFAULT_SIZE_TIERS),
    finishes: Object.values(DEFAULT_FINISH_OPTIONS),
  };
}

export async function getDynamicPricingCatalog() {
  try {
    await ensurePricingTables(
      Object.values(DEFAULT_SIZE_TIERS),
      Object.values(DEFAULT_FINISH_OPTIONS),
    );
    const { tiers, finishes } = await fetchPricingFromDb();
    return {
      currency: 'KES',
      sizeTiers: tiers.map((t) => ({
        id: t.id,
        label: t.label,
        widthMm: Number(t.width_mm),
        heightMm: Number(t.height_mm),
        unitPriceKes: Number(t.unit_price_kes),
        px300Dpi: {
          width: mmTo300DpiPx(t.width_mm),
          height: mmTo300DpiPx(t.height_mm),
        },
      })),
      finishes: finishes.map((f) => ({
        id: f.id,
        label: f.label,
        extraPerUnitKes: Number(f.extra_per_unit_kes),
      })),
    };
  } catch {
    return getPricingCatalog();
  }
}

export async function updatePricingCatalog({ sizeTiers, finishes }) {
  if (!Array.isArray(sizeTiers) || !Array.isArray(finishes)) {
    const err = new Error('sizeTiers and finishes arrays are required');
    err.status = 400;
    throw err;
  }
  for (const t of sizeTiers) {
    if (Number(t.unitPriceKes) < 1 || Number(t.widthMm) < 10 || Number(t.heightMm) < 10) {
      const err = new Error(`Invalid pricing or dimensions for tier ${t.id}`);
      err.status = 400;
      throw err;
    }
  }
  await ensurePricingTables(
    Object.values(DEFAULT_SIZE_TIERS),
    Object.values(DEFAULT_FINISH_OPTIONS),
  );
  await savePricingToDb({ sizeTiers, finishes });
  return getDynamicPricingCatalog();
}

export async function createStickerOrder(payload, file) {
  if (!file) {
    const err = new Error('Sticker PNG image file is required');
    err.status = 400;
    throw err;
  }

  const catalog = await getDynamicPricingCatalog();
  const pricing = calculateStickerPrice(
    {
      sizeTier: payload.sizeTier || 'small',
      quantity: payload.quantity ?? 1,
      finish: payload.finish || 'glossy',
      customWidthMm: payload.customWidthMm,
      customHeightMm: payload.customHeightMm,
    },
    catalog,
  );

  let canvasJson = null;
  if (payload.canvasJson) {
    canvasJson =
      typeof payload.canvasJson === 'string'
        ? JSON.parse(payload.canvasJson)
        : payload.canvasJson;
  }

  const shortCode = generateShortCode('STK', 5);
  const imagePath = await persistUploadedImage(file);

  const created = await insertSticker({
    shortCode,
    customerName: payload.customerName?.trim() || null,
    customerPhone: payload.customerPhone?.trim() || null,
    sizeTier: pricing.tier.id,
    widthMm: pricing.tier.widthMm,
    heightMm: pricing.tier.heightMm,
    quantity: pricing.quantity,
    unitPrice: pricing.unitPrice,
    totalPrice: pricing.totalPrice,
    finish: pricing.finish.id,
    notes: payload.notes?.trim() || null,
    imagePath,
    canvasJson,
    status: 'saved',
  });

  return serializeSticker(created);
}

export async function adminEditSticker(shortCode, payload, file) {
  const existing = await findStickerByCode(shortCode);
  if (!existing) {
    const err = new Error(`Sticker not found: ${shortCode}`);
    err.status = 404;
    throw err;
  }

  let canvasJson = null;
  if (payload.canvasJson) {
    canvasJson =
      typeof payload.canvasJson === 'string'
        ? JSON.parse(payload.canvasJson)
        : payload.canvasJson;
  }

  const imagePath = file ? await persistUploadedImage(file) : null;
  const updated = await updateStickerDesign(shortCode, { imagePath, canvasJson });
  return serializeSticker(updated);
}

export async function getStickerByCode(shortCode) {
  const row = await findStickerByCode(shortCode);
  if (!row) {
    const err = new Error(`Sticker not found: ${shortCode}`);
    err.status = 404;
    throw err;
  }
  return serializeSticker(row);
}

export async function getStickersByCodes(codes) {
  const rows = await findStickersByCodes(codes);
  return rows.map(serializeSticker);
}

export async function recordWhatsappShare(shortCode) {
  const existing = await findStickerByCode(shortCode);
  if (!existing) {
    const err = new Error(`Sticker not found: ${shortCode}`);
    err.status = 404;
    throw err;
  }
  const updated = await markWhatsappSent(shortCode);
  return serializeSticker(updated);
}

export async function getAdminStickers({ status, search, limit }) {
  if (status && !VALID_STATUSES.includes(status)) {
    const err = new Error(`Invalid status filter: ${status}`);
    err.status = 400;
    throw err;
  }
  const rows = await listStickers({ status, search, limit });
  return rows.map(serializeSticker);
}

export async function changeStickerStatus(shortCode, status) {
  if (!VALID_STATUSES.includes(status)) {
    const err = new Error(`Invalid status: ${status}`);
    err.status = 400;
    throw err;
  }
  const existing = await findStickerByCode(shortCode);
  if (!existing) {
    const err = new Error(`Sticker not found: ${shortCode}`);
    err.status = 404;
    throw err;
  }
  const updated = await updateStickerStatus(shortCode, status);
  return serializeSticker(updated);
}

function serializeCatalogItem(row) {
  return {
    id: row.id,
    title: row.title,
    category: row.category,
    imagePath: row.image_path,
    imageUrl: resolveImageUrl(row.image_path),
    defaultSizeTier: row.default_size_tier,
    createdAt: row.created_at,
  };
}

export async function getCatalogStickers() {
  try {
    const rows = await listCatalogStickers();
    return rows.map(serializeCatalogItem);
  } catch {
    return [];
  }
}

export async function addCatalogSticker(payload, file) {
  if (!file) {
    const err = new Error('Sticker image file is required');
    err.status = 400;
    throw err;
  }
  const title = (payload.title || '').trim() || 'Ktec Sticker';
  const category = (payload.category || '').trim() || 'Trending';
  const defaultSizeTier = DEFAULT_SIZE_TIERS[payload.defaultSizeTier]
    ? payload.defaultSizeTier
    : 'small';

  const imagePath = await persistUploadedImage(file);
  const created = await insertCatalogSticker({
    title,
    category,
    imagePath,
    defaultSizeTier,
  });
  return serializeCatalogItem(created);
}

export async function removeCatalogSticker(id) {
  const deleted = await deleteCatalogStickerById(Number(id));
  if (!deleted) {
    const err = new Error(`Catalog sticker not found: ${id}`);
    err.status = 404;
    throw err;
  }
  return { deleted: true };
}

export async function removeCatalogStickersBatch(ids) {
  if (!Array.isArray(ids) || ids.length === 0) {
    const err = new Error('Select at least one sticker to remove');
    err.status = 400;
    throw err;
  }
  const cleanIds = ids.map((id) => Number(id)).filter((id) => Number.isInteger(id) && id > 0);
  if (!cleanIds.length) {
    const err = new Error('No valid sticker IDs provided');
    err.status = 400;
    throw err;
  }
  const deletedCount = await deleteCatalogStickersByIds(cleanIds);
  return { deletedCount };
}
