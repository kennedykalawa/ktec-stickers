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
    whatsappUrl: buildWhatsappShareUrl(row),
    createdAt: row.created_at,
