import { apiRequest } from '../../shared/api-client.js';

export async function markStickerWhatsappShared(shortCode) {
  const data = await apiRequest(`/api/stickers/${encodeURIComponent(shortCode)}/whatsapp`, {
    method: 'PATCH',
  });
  return data.sticker;
}
