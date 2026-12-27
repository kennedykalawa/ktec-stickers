import { Router } from 'express';
import { authGuard, requirePermission } from '../../shared/middleware/auth-guard.js';
import { createRateLimiter } from '../../shared/middleware/rate-limit.js';
import { getStoredImageById, stickerUpload } from '../../shared/middleware/upload.js';
import {
  handleAddCatalog,
  handleAdminEditSticker,
  handleBatchDeleteCatalog,
  handleCreateSticker,
  handleDeleteCatalog,
  handleGetPricing,
  handleGetSticker,
  handleListAdminStickers,
  handleListCatalog,
  handleUpdatePricing,
  handleUpdateStatus,
  handleWhatsappShare,
} from './stickers.controller.js';

export const stickersRouter = Router();

stickersRouter.get('/files/:id', async (req, res, next) => {
  try {
    const img = await getStoredImageById(req.params.id);
    if (!img) {
      return res.status(404).json({ error: 'Image not found' });
    }
    res.setHeader('Content-Type', img.mime_type);
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    return res.send(img.data);
  } catch (err) {
    return next(err);
  }
});

stickersRouter.get('/pricing', handleGetPricing);
stickersRouter.put('/pricing', authGuard, requirePermission('pricing:edit'), handleUpdatePricing);
stickersRouter.get('/catalog', handleListCatalog);
stickersRouter.post(
  '/catalog',
  authGuard,
  requirePermission('catalog:manage'),
  stickerUpload.single('image'),
  handleAddCatalog,
);
stickersRouter.post(
  '/catalog/batch-delete',
  authGuard,
  requirePermission('catalog:manage'),
  handleBatchDeleteCatalog,
