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

