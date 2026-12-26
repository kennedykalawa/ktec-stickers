import {
  addCatalogSticker,
  adminEditSticker,
  changeStickerStatus,
  createStickerOrder,
  getAdminStickers,
  getCatalogStickers,
  getDynamicPricingCatalog,
  getStickerByCode,
  recordWhatsappShare,
  removeCatalogSticker,
  updatePricingCatalog,
} from './stickers.service.js';

export async function handleListCatalog(_req, res, next) {
  try {
    const items = await getCatalogStickers();
    res.json({ items });
  } catch (err) {
