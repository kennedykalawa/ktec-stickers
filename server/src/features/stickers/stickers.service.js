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
