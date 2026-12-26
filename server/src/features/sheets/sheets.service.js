import { changeStickerStatus, getStickersByCodes } from '../stickers/stickers.service.js';
import { findSheetById, insertSheet, listSheets, updateSheetStatus } from './sheets.repo.js';

export const A4_MM = { width: 210, height: 297 };

export function validateSheetLayout(items) {
  if (!Array.isArray(items) || items.length === 0) {
    const err = new Error('Sheet layout must include at least one sticker');
    err.status = 400;
    throw err;
  }

  return items.map((item, idx) => {
    if (!item.shortCode) {
      const err = new Error(`Layout item at index ${idx} is missing shortCode`);
      err.status = 400;
      throw err;
    }
