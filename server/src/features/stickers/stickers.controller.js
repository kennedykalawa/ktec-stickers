import { recordAudit } from '../audit/audit.service.js';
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
  removeCatalogStickersBatch,
  updatePricingCatalog,
} from './stickers.service.js';

export async function handleListCatalog(_req, res, next) {
  try {
    const items = await getCatalogStickers();
    res.json({ items });
  } catch (err) {
    next(err);
  }
}

export async function handleAddCatalog(req, res, next) {
  try {
    const item = await addCatalogSticker(req.body || {}, req.file);
    await recordAudit({
      req,
      action: 'CATALOG_UPLOADED',
      target: item.title,
      details: { id: item.id, category: item.category },
    });
    res.status(201).json({ item });
  } catch (err) {
    next(err);
  }
}

export async function handleDeleteCatalog(req, res, next) {
  try {
    const result = await removeCatalogSticker(req.params.id);
    await recordAudit({ req, action: 'CATALOG_DELETED', target: `id:${req.params.id}` });
    res.json(result);
  } catch (err) {
    next(err);
  }
}

export async function handleBatchDeleteCatalog(req, res, next) {
  try {
    const result = await removeCatalogStickersBatch(req.body?.ids);
    await recordAudit({
      req,
      action: 'CATALOG_BATCH_DELETED',
      target: `${result.deletedCount} items`,
      details: { count: result.deletedCount },
    });
    res.json(result);
  } catch (err) {
    next(err);
  }
}

export async function handleGetPricing(_req, res, next) {
  try {
    const catalog = await getDynamicPricingCatalog();
    res.json(catalog);
  } catch (err) {
    next(err);
  }
}

