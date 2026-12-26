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
