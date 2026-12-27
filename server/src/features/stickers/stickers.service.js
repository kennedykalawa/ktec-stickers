import { env } from '../../shared/config/env.js';
import { persistUploadedImage } from '../../shared/middleware/upload.js';
import { generateShortCode } from '../../shared/utils/code-generator.js';
import { formatKes } from '../../shared/utils/currency.js';
import {
  DEFAULT_FINISH_OPTIONS,
  DEFAULT_ORDER_SETTINGS,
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
  purgeStickerByCode,
  restoreStickerByCode,
  savePricingToDb,
  softDeleteStickerByCode,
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
  const header =
    sticker.order_type === 'bulk'
      ? `Hi Ktec Stickers! I placed a BULK/ORG order (${sticker.short_code})${sticker.organization_name ? ` for ${sticker.organization_name}` : ''}.`
      : `Hi Ktec Stickers! I created a sticker order (${sticker.short_code}).`;
  const lines = [
    header,
    `Size: ${tierLabel} (${sticker.width_mm}x${sticker.height_mm} mm)`,
    `Finish: ${sticker.finish}`,
    `Qty: ${sticker.quantity}${sticker.discount_percent > 0 ? ` (${sticker.discount_percent}% bulk discount applied)` : ''}`,
    `Total: ${formatKes(sticker.total_price)}`,
    ...(sticker.notes ? [`Notes: ${sticker.notes}`] : []),
    `Track: ${env.clientOrigin}/?track=${sticker.short_code}`,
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
    orderType: row.order_type || 'normal',
    organizationName: row.organization_name || '',
    discountPercent: Number(row.discount_percent || 0),
    notes: row.notes || '',
    imagePath: row.image_path,
    imageUrl: resolveImageUrl(row.image_path),
    canvasJson: parsedCanvas,
    status: row.status,
    whatsappSentAt: row.whatsapp_sent_at,
    deletedAt: row.deleted_at || null,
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
    settings: DEFAULT_ORDER_SETTINGS,
  };
}

export async function getDynamicPricingCatalog() {
  try {
    await ensurePricingTables(
      Object.values(DEFAULT_SIZE_TIERS),
      Object.values(DEFAULT_FINISH_OPTIONS),
    );
    const { tiers, finishes, settings } = await fetchPricingFromDb();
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
      settings: settings
        ? {
            normalMoq: Number(settings.normal_moq),
            bulkMoq: Number(settings.bulk_moq),
            bulkDiscount50: Number(settings.bulk_discount_50),
            bulkDiscount100: Number(settings.bulk_discount_100),
            bulkDiscount250: Number(settings.bulk_discount_250),
          }
        : DEFAULT_ORDER_SETTINGS,
    };
  } catch {
    return getPricingCatalog();
  }
}

export async function updatePricingCatalog({ sizeTiers, finishes, settings }) {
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
  if (settings) {
    if (Number(settings.normalMoq) < 1 || Number(settings.bulkMoq) < Number(settings.normalMoq)) {
      const err = new Error('Bulk MOQ must be greater than or equal to Normal MOQ (>= 1)');
      err.status = 400;
      throw err;
    }
  }
  await ensurePricingTables(
    Object.values(DEFAULT_SIZE_TIERS),
    Object.values(DEFAULT_FINISH_OPTIONS),
  );
  await savePricingToDb({ sizeTiers, finishes, settings });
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
      quantity: payload.quantity ?? 3,
      finish: payload.finish || 'glossy',
      orderType: payload.orderType || 'normal',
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
    orderType: pricing.orderType,
    organizationName: payload.organizationName?.trim() || null,
    discountPercent: pricing.discountPercent,
    notes: payload.notes?.trim() || null,
    imagePath,
    canvasJson,
    status: 'saved',
  });

  return serializeSticker(created);
}

export async function createBatchStickerOrder(payload, files) {
  if (!Array.isArray(files) || files.length === 0) {
    const err = new Error('At least one sticker image is required');
    err.status = 400;
    throw err;
  }

  let itemsMeta = [];
  try {
    itemsMeta =
      typeof payload.items === 'string' ? JSON.parse(payload.items) : payload.items || [];
  } catch {
    itemsMeta = [];
  }

  if (!Array.isArray(itemsMeta) || itemsMeta.length !== files.length) {
    const err = new Error('Order items metadata must match uploaded files');
    err.status = 400;
    throw err;
  }

  const catalog = await getDynamicPricingCatalog();
  const settings = { ...DEFAULT_ORDER_SETTINGS, ...(catalog.settings || {}) };
  const cleanType = payload.orderType === 'bulk' ? 'bulk' : 'normal';
  const minMoq = cleanType === 'bulk' ? Number(settings.bulkMoq) : Number(settings.normalMoq);

  const totalQty = itemsMeta.reduce((sum, item) => sum + Math.max(0, Number(item.quantity) || 0), 0);
  if (totalQty < minMoq) {
    const err = new Error(
      `Combined quantity (${totalQty}) is below the ${cleanType} minimum of ${minMoq} stickers`,
    );
    err.status = 400;
    throw err;
  }

  let batchDiscountPercent = 0;
  if (cleanType === 'bulk' || totalQty >= Number(settings.bulkMoq)) {
    if (totalQty >= 250) batchDiscountPercent = Number(settings.bulkDiscount250);
    else if (totalQty >= 100) batchDiscountPercent = Number(settings.bulkDiscount100);
    else if (totalQty >= Number(settings.bulkMoq)) batchDiscountPercent = Number(settings.bulkDiscount50);
  }

  const createdStickers = [];
  for (let i = 0; i < files.length; i += 1) {
    const file = files[i];
    const meta = itemsMeta[i] || {};
    const pricing = calculateStickerPrice(
      {
        sizeTier: meta.sizeTier || 'small',
        quantity: meta.quantity ?? 1,
        finish: meta.finish || 'glossy',
        orderType: cleanType,
        customWidthMm: meta.customWidthMm,
        customHeightMm: meta.customHeightMm,
        skipMoq: true,
        discountOverridePercent: batchDiscountPercent,
      },
      catalog,
    );

    const shortCode = generateShortCode('STK', 5);
    const imagePath = await persistUploadedImage(file);

    const row = await insertSticker({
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
      orderType: cleanType,
      organizationName: payload.organizationName?.trim() || null,
      discountPercent: batchDiscountPercent,
      notes: payload.notes?.trim() || null,
      imagePath,
      canvasJson: null,
      status: 'saved',
    });
    createdStickers.push(serializeSticker(row));
  }

  const grandTotal = createdStickers.reduce((sum, s) => sum + s.totalPrice, 0);
  const header =
    cleanType === 'bulk'
      ? `Hi Ktec Stickers! I placed a BULK/ORG multi-sticker order${payload.organizationName ? ` for ${payload.organizationName.trim()}` : ''} (${totalQty} total stickers):`
      : `Hi Ktec Stickers! I placed a multi-sticker order (${totalQty} total stickers):`;

  const lines = [
    header,
    ...createdStickers.map(
      (s, idx) =>
        `${idx + 1}. ${s.shortCode} — ${s.widthMm}x${s.heightMm}mm (${s.finish}) × ${s.quantity} = ${formatKes(s.totalPrice)}`,
    ),
    ...(batchDiscountPercent > 0 ? [`Bulk Discount: ${batchDiscountPercent}% applied`] : []),
    `Grand Total: ${formatKes(grandTotal)}`,
    ...(createdStickers[0]
      ? [`Track: ${env.clientOrigin}/?track=${createdStickers[0].shortCode}`]
      : []),
    ...(payload.notes?.trim() ? [`Notes: ${payload.notes.trim()}`] : []),
  ];

  const whatsappUrl = `https://wa.me/${env.whatsappNumber}?text=${encodeURIComponent(lines.join('\n'))}`;
  return { stickers: createdStickers, totalQty, grandTotal, discountPercent: batchDiscountPercent, whatsappUrl };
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
  if (!row || row.deleted_at) {
    const err = new Error(`Sticker not found: ${shortCode}`);
    err.status = 404;
    throw err;
  }
  return serializeSticker(row);
}

/**
 * Public privacy-safe order status lookup by shortCode.
 * Omits customer phone numbers and private notes.
 */
export async function trackStickerOrder(shortCode) {
  const clean = String(shortCode || '').trim().toUpperCase();
  const row = await findStickerByCode(clean);
  if (!row || row.deleted_at) {
    const err = new Error(`No active order found with code "${clean}"`);
    err.status = 404;
    throw err;
  }
  return {
    shortCode: row.short_code,
    sizeTier: row.size_tier,
    widthMm: row.width_mm,
    heightMm: row.height_mm,
    finish: row.finish,
    quantity: row.quantity,
    totalPrice: Number(row.total_price),
    orderType: row.order_type || 'normal',
    status: row.status,
    whatsappSentAt: row.whatsapp_sent_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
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

export async function getAdminStickers({ status, orderType, search, limit }) {
  const onlyDeleted = status === 'trash';
  const activeOnly = status === 'active';
  const cleanStatus = status === 'trash' || status === 'active' ? '' : status;

  if (cleanStatus && !VALID_STATUSES.includes(cleanStatus)) {
    const err = new Error(`Invalid status filter: ${status}`);
    err.status = 400;
    throw err;
  }
  const rows = await listStickers({
    status: cleanStatus,
    orderType,
    search,
    activeOnly,
    onlyDeleted,
    limit,
  });
  return rows.map(serializeSticker);
}

export async function softRemoveSticker(shortCode) {
  const deleted = await softDeleteStickerByCode(shortCode);
  if (!deleted) {
    const err = new Error(`Sticker not found or already in trash: ${shortCode}`);
    err.status = 404;
    throw err;
  }
  return { trashed: true };
}

export async function restoreDeletedSticker(shortCode) {
  const existing = await findStickerByCode(shortCode);
  if (!existing) {
    const err = new Error(`Sticker not found: ${shortCode}`);
    err.status = 404;
    throw err;
  }
  const restored = await restoreStickerByCode(shortCode);
  return serializeSticker(restored);
}

export async function permanentlyDeleteSticker(shortCode) {
  const purged = await purgeStickerByCode(shortCode);
  if (!purged) {
    const err = new Error(`Sticker must be in Trash before permanent deletion: ${shortCode}`);
    err.status = 404;
    throw err;
  }
  return { purged: true };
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
