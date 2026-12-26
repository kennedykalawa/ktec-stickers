import { useState } from 'react';
import { Icon } from '../../shared/icons.jsx';
import { markStickerWhatsappShared } from './share.service.js';
import './share.css';

export function ShareModal({ sticker, onClose, onShared }) {
  const [sharing, setSharing] = useState(false);
  const [copied, setCopied] = useState(false);

  async function handleWhatsappClick() {
    setSharing(true);
    try {
      const updated = await markStickerWhatsappShared(sticker.shortCode);
      onShared(updated);
      window.open(updated.whatsappUrl, '_blank', 'noopener,noreferrer');
    } catch {
      window.open(sticker.whatsappUrl, '_blank', 'noopener,noreferrer');
    } finally {
      setSharing(false);
    }
  }

  function handleCopyCode() {
