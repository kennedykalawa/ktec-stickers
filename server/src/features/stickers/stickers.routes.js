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
