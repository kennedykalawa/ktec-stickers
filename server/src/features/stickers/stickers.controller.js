import { recordAudit } from '../audit/audit.service.js';
import {
  addCatalogSticker,
  adminEditSticker,
  changeStickerStatus,
  createBatchStickerOrder,
  createStickerOrder,
  getAdminStickers,
  getCatalogStickers,
  getDynamicPricingCatalog,
  getStickerByCode,
  permanentlyDeleteSticker,
  recordWhatsappShare,
  removeCatalogSticker,
  removeCatalogStickersBatch,
  restoreDeletedSticker,
  softRemoveSticker,
  trackStickerOrder,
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

export async function handleUpdatePricing(req, res, next) {
  try {
    const catalog = await updatePricingCatalog(req.body || {});
    await recordAudit({ req, action: 'PRICING_UPDATED', target: 'pricing_tiers' });
    res.json(catalog);
  } catch (err) {
    next(err);
  }
}

export async function handleAdminEditSticker(req, res, next) {
  try {
    const sticker = await adminEditSticker(req.params.code, req.body || {}, req.file);
    await recordAudit({ req, action: 'STICKER_EDITED', target: req.params.code });
    res.json({ sticker });
  } catch (err) {
    next(err);
  }
}

export async function handleCreateSticker(req, res, next) {
  try {
    const sticker = await createStickerOrder(req.body || {}, req.file);
    res.status(201).json({ sticker });
  } catch (err) {
    next(err);
  }
}

export async function handleCreateBatchOrder(req, res, next) {
  try {
    const result = await createBatchStickerOrder(req.body || {}, req.files || []);
    res.status(201).json(result);
  } catch (err) {
    next(err);
  }
}

export async function handleTrackOrder(req, res, next) {
  try {
    const order = await trackStickerOrder(req.params.code);
    res.json({ order });
  } catch (err) {
    next(err);
  }
}

export async function handleGetSticker(req, res, next) {
  try {
    const sticker = await getStickerByCode(req.params.code);
    res.json({ sticker });
  } catch (err) {
    next(err);
  }
}

export async function handleWhatsappShare(req, res, next) {
  try {
    const sticker = await recordWhatsappShare(req.params.code);
    res.json({ sticker });
  } catch (err) {
    next(err);
  }
}

export async function handleListAdminStickers(req, res, next) {
  try {
    const stickers = await getAdminStickers({
      status: req.query.status,
      orderType: req.query.orderType,
      search: req.query.search,
      limit: req.query.limit,
    });
    res.json({ stickers });
  } catch (err) {
    next(err);
  }
}

export async function handleUpdateStatus(req, res, next) {
  try {
    const sticker = await changeStickerStatus(req.params.code, req.body?.status);
    await recordAudit({
      req,
      action: 'STICKER_STATUS_CHANGED',
      target: req.params.code,
      details: { status: req.body?.status },
    });
    res.json({ sticker });
  } catch (err) {
    next(err);
  }
}

export async function handleSoftDeleteSticker(req, res, next) {
  try {
    const result = await softRemoveSticker(req.params.code);
    await recordAudit({ req, action: 'STICKER_TRASHED', target: req.params.code });
    res.json(result);
  } catch (err) {
    next(err);
  }
}

export async function handleRestoreSticker(req, res, next) {
  try {
    const sticker = await restoreDeletedSticker(req.params.code);
    await recordAudit({ req, action: 'STICKER_RESTORED', target: req.params.code });
    res.json({ sticker });
  } catch (err) {
    next(err);
  }
}

export async function handlePurgeSticker(req, res, next) {
  try {
    const result = await permanentlyDeleteSticker(req.params.code);
    await recordAudit({ req, action: 'STICKER_PURGED', target: req.params.code });
    res.json(result);
  } catch (err) {
    next(err);
  }
}
