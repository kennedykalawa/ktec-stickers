import { useState } from 'react';
import { Icon } from '../../shared/icons.jsx';
import { trackEvent } from '../../shared/tracker.js';
import { markStickerWhatsappShared } from './share.service.js';
import './share.css';

export function ShareModal({ sticker, onClose, onShared }) {
  const [sharing, setSharing] = useState(false);
  const [copied, setCopied] = useState(false);

  async function handleWhatsappClick() {
    setSharing(true);
    trackEvent('share', 'WHATSAPP_SHARE', { shortCode: sticker.shortCode });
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
    navigator.clipboard?.writeText(sticker.shortCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Share Sticker">
      <div className="card modal-card">
        <div className="modal-header">
          <h2>Saved to Ktec Stickers!</h2>
          <button type="button" className="btn btn-secondary" onClick={onClose} aria-label="Close">
            <Icon name="X" size={16} />
          </button>
        </div>

        <div
          className="share-preview"
          onContextMenu={(e) => e.preventDefault()}
          onDragStart={(e) => e.preventDefault()}
        >
          <img
            src={sticker.imageUrl}
            alt={`Sticker ${sticker.shortCode}`}
            draggable={false}
            className="protected-preview-img"
            onContextMenu={(e) => e.preventDefault()}
          />
          <div className="preview-watermark mono" aria-hidden="true">
            KTEC STICKERS
          </div>
          <div className="preview-shield" aria-hidden="true" />
        </div>

        <div className="share-summary">
          <div className="summary-row">
            <span>Order Code</span>
            <button type="button" className="code-pill mono" onClick={handleCopyCode}>
              {sticker.shortCode} · {copied ? 'Copied' : 'Copy'}
            </button>
          </div>
          <div className="summary-row">
            <span>Size &amp; Finish</span>
            <span className="mono">
              {sticker.widthMm}×{sticker.heightMm}mm · {sticker.finish}
            </span>
          </div>
          <div className="summary-row">
            <span>Quantity</span>
            <span className="mono">{sticker.quantity}</span>
          </div>
          <div className="summary-row">
            <span>Total</span>
            <strong className="mono">KES {sticker.totalPrice.toLocaleString('en-KE')}</strong>
          </div>
        </div>

        <div className="share-actions">
          <button
            type="button"
            className="btn btn-whatsapp"
            disabled={sharing}
            onClick={handleWhatsappClick}
          >
            <Icon name="MessageCircle" size={18} />
            <span>{sharing ? 'Opening WhatsApp...' : 'Send Order on WhatsApp'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
