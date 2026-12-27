import { Router } from 'express';
import { authGuard, requirePermission } from '../../shared/middleware/auth-guard.js';
import { createRateLimiter } from '../../shared/middleware/rate-limit.js';
import { getStoredImageById, stickerUpload } from '../../shared/middleware/upload.js';
import {
  handleAddCatalog,
  handleAdminEditSticker,
  handleBatchDeleteCatalog,
  handleCreateBatchOrder,
  handleCreateSticker,
  handleDeleteCatalog,
  handleGetPricing,
  handleGetSticker,
  handleListAdminStickers,
  handleListCatalog,
  handlePurgeSticker,
  handleRestoreSticker,
  handleSoftDeleteSticker,
  handleTrackOrder,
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
);
stickersRouter.delete(
  '/catalog/:id',
  authGuard,
  requirePermission('catalog:manage'),
  handleDeleteCatalog,
);
const publicUploadLimiter = createRateLimiter({
  windowMs: 10 * 60 * 1000,
  max: 100,
  message: 'Upload limit reached. Please wait a few minutes before saving more stickers.',
});

stickersRouter.post('/', publicUploadLimiter, stickerUpload.single('image'), handleCreateSticker);
stickersRouter.post(
  '/batch',
  publicUploadLimiter,
  stickerUpload.array('images', 40),
  handleCreateBatchOrder,
);
stickersRouter.get('/', authGuard, requirePermission('orders:view'), handleListAdminStickers);
stickersRouter.get('/track/:code', handleTrackOrder);
stickersRouter.get('/:code', handleGetSticker);
stickersRouter.put(
  '/:code',
  authGuard,
  requirePermission('orders:edit'),
  stickerUpload.single('image'),
  handleAdminEditSticker,
);
stickersRouter.patch('/:code/whatsapp', handleWhatsappShare);
stickersRouter.patch('/:code/status', authGuard, requirePermission('orders:edit'), handleUpdateStatus);
stickersRouter.delete('/:code', authGuard, requirePermission('orders:edit'), handleSoftDeleteSticker);
stickersRouter.patch('/:code/restore', authGuard, requirePermission('orders:edit'), handleRestoreSticker);
stickersRouter.delete('/:code/purge', authGuard, requirePermission('orders:edit'), handlePurgeSticker);
