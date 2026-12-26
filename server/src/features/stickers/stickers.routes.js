import { Router } from 'express';
import { authGuard } from '../../shared/middleware/auth-guard.js';
import { stickerUpload } from '../../shared/middleware/upload.js';
import {
  handleAddCatalog,
  handleAdminEditSticker,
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

stickersRouter.get('/pricing', handleGetPricing);
stickersRouter.put('/pricing', authGuard, handleUpdatePricing);
stickersRouter.get('/catalog', handleListCatalog);
stickersRouter.post('/catalog', authGuard, stickerUpload.single('image'), handleAddCatalog);
stickersRouter.delete('/catalog/:id', authGuard, handleDeleteCatalog);
stickersRouter.post('/', stickerUpload.single('image'), handleCreateSticker);
stickersRouter.get('/', authGuard, handleListAdminStickers);
stickersRouter.get('/:code', handleGetSticker);
stickersRouter.put('/:code', authGuard, stickerUpload.single('image'), handleAdminEditSticker);
stickersRouter.patch('/:code/whatsapp', handleWhatsappShare);
stickersRouter.patch('/:code/status', authGuard, handleUpdateStatus);
