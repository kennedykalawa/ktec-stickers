import { useEffect, useState } from 'react';
import { apiRequest } from '../../shared/api-client.js';
import { Icon } from '../../shared/icons.jsx';
import { saveOrderCodes } from '../../shared/order-history.js';
import { trackEvent } from '../../shared/tracker.js';
import { markStickerWhatsappShared } from '../share/share.service.js';
import { DEFAULT_PRICING, computePrice } from '../studio/studio-pricing.js';
import './order.css';

export function OrderPage({ initialStickers = [], onClearInitialStickers }) {
  const [catalog, setCatalog] = useState(DEFAULT_PRICING);
  const [orderType, setOrderType] = useState('normal');
  const [orderItems, setOrderItems] = useState([]);
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [organizationName, setOrganizationName] = useState('');
  const [neededBy, setNeededBy] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [batchResult, setBatchResult] = useState(null);

  useEffect(() => {
    apiRequest('/api/stickers/pricing')
      .then((data) => {
        if (data?.sizeTiers?.length) setCatalog(data);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!initialStickers?.length) return;
    const mapped = initialStickers.map((s) => ({
      uid: `shop-${s.id || Date.now()}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title: s.title || 'Custom Sticker',
      imageUrl: s.imageUrl,
      file: s.file || null,
      sizeTier: s.defaultSizeTier || s.sizeTier || 'small',
      finish: s.finish || 'glossy',
      quantity: Math.max(1, Number(s.quantity) || 1),
    }));
    setOrderItems((prev) => [...prev, ...mapped]);
    onClearInitialStickers?.();
  }, [initialStickers, onClearInitialStickers]);

  const settings = { ...DEFAULT_PRICING.settings, ...(catalog.settings || {}) };
  const activeMoq = orderType === 'bulk' ? settings.bulkMoq : settings.normalMoq;

  function handleAddFiles(e) {
    const files = Array.from(e.target.files || []).filter((f) => f.type.startsWith('image/'));
    if (!files.length) return;
    const added = files.map((file) => ({
      uid: `up-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      title: file.name.replace(/\.[^.]+$/, ''),
      imageUrl: URL.createObjectURL(file),
      file,
      sizeTier: 'small',
      finish: 'glossy',
      quantity: 1,
    }));
    setOrderItems((prev) => [...prev, ...added]);
    setError('');
    e.target.value = '';
  }

  function updateItem(uid, patch) {
    setOrderItems((prev) => prev.map((it) => (it.uid === uid ? { ...it, ...patch } : it)));
  }

  function removeItem(uid) {
    setOrderItems((prev) => prev.filter((it) => it.uid !== uid));
  }

  const totalQty = orderItems.reduce((sum, it) => sum + Math.max(1, Number(it.quantity) || 1), 0);

  let batchDiscountPercent = 0;
  if (orderType === 'bulk' || totalQty >= Number(settings.bulkMoq)) {
    if (totalQty >= 250) batchDiscountPercent = Number(settings.bulkDiscount250);
    else if (totalQty >= 100) batchDiscountPercent = Number(settings.bulkDiscount100);
    else if (totalQty >= Number(settings.bulkMoq)) batchDiscountPercent = Number(settings.bulkDiscount50);
  }

  const itemBreakdowns = orderItems.map((it) => {
    const calc = computePrice(catalog, {
      sizeTier: it.sizeTier,
      finish: it.finish,
      quantity: Math.max(1, Number(it.quantity) || 1),
      orderType: 'normal',
      skipMoq: true,
    });
    const subtotal = calc.unitPrice * calc.quantity;
    const discountAmount = Math.round((subtotal * batchDiscountPercent) / 100);
    return {
      ...it,
      unitPrice: calc.unitPrice,
      lineTotal: Math.max(0, subtotal - discountAmount),
    };
  });

  const grandTotal = itemBreakdowns.reduce((sum, it) => sum + it.lineTotal, 0);

  async function handleSubmit(e) {
    e.preventDefault();
    if (!orderItems.length) {
      setError('Select stickers from the Shop or upload at least one sticker artwork.');
      return;
    }
    if (totalQty < activeMoq) {
      setError(
        `Combined total (${totalQty}) must be at least ${activeMoq} stickers for ${orderType} orders.`,
      );
      return;
    }
    if (orderType === 'bulk' && !organizationName.trim()) {
      setError('Please enter your Organization, Brand, or Event name.');
      return;
    }

    setSaving(true);
    setError('');
    try {
      const formData = new FormData();
      const meta = [];

      for (const it of orderItems) {
        let blob = it.file;
        if (!blob) {
          const resp = await fetch(it.imageUrl);
          blob = await resp.blob();
        }
        formData.append('images', blob, `${it.title || 'sticker'}.png`);
        meta.push({
          sizeTier: it.sizeTier,
          finish: it.finish,
          quantity: Math.max(1, Number(it.quantity) || 1),
        });
      }

      const combinedNotes = [neededBy ? `Needed by: ${neededBy}` : '', notes.trim()]
        .filter(Boolean)
        .join(' · ');

      formData.append('items', JSON.stringify(meta));
      formData.append('orderType', orderType);
      formData.append('organizationName', organizationName.trim());
      formData.append('customerName', customerName.trim());
      formData.append('customerPhone', customerPhone.trim());
      formData.append('notes', combinedNotes);

      const res = await apiRequest('/api/stickers/batch', {
        method: 'POST',
        body: formData,
      });

      await Promise.all(
        (res.stickers || []).map((s) => markStickerWhatsappShared(s.shortCode).catch(() => {})),
      );

      saveOrderCodes((res.stickers || []).map((s) => s.shortCode));
      trackEvent('order', 'SAVE_STICKER', {
        orderType,
        designCount: orderItems.length,
        totalQty,
      });
      setBatchResult(res);
      setOrderItems([]);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="order-page">
      <div className="sticker-hero-strip">
        <div>
          <h1 className="sticker-hero-title">Multi-Sticker &amp; Bulk Order Page</h1>
          <p className="sticker-hero-sub">
            Select stickers from Shop or upload your own, set how many of each to print, and order together.
          </p>
        </div>
        <div className="sticker-pills">
          <span className="sticker-float-pill mono">Normal MOQ: {settings.normalMoq}</span>
          <span className="sticker-float-pill mono">Bulk MOQ: {settings.bulkMoq}+</span>
          <span className="sticker-float-pill mono">Up to {settings.bulkDiscount250}% Off</span>
        </div>
      </div>

      <div className="order-mode-tabs">
        <button
          type="button"
          className={`btn ${orderType === 'normal' ? 'btn-primary' : 'btn-secondary'}`}
          onClick={() => {
            setOrderType('normal');
            setError('');
          }}
        >
          <Icon name="User" size={16} />
          <span>Normal Order (Combined Min {settings.normalMoq})</span>
        </button>
        <button
          type="button"
          className={`btn ${orderType === 'bulk' ? 'btn-primary' : 'btn-secondary'}`}
          onClick={() => {
            setOrderType('bulk');
            setError('');
          }}
        >
          <Icon name="Building2" size={16} />
          <span>Organization / Events Bulk (Combined Min {settings.bulkMoq})</span>
        </button>
      </div>

      <form className="order-grid" onSubmit={handleSubmit}>
        <div className="card order-left">
          <div className="admin-title-row">
            <h3>1. Selected Stickers ({orderItems.length})</h3>
            <label className="btn btn-secondary upload-btn">
              <Icon name="Upload" size={15} />
              <span>Upload Stickers (Multiple)</span>
              <input type="file" accept="image/*" multiple hidden onChange={handleAddFiles} />
            </label>
          </div>

          {itemBreakdowns.length === 0 ? (
            <p className="mono section-hint">
              No stickers selected yet. Upload files above or select multiple stickers from Shop Stickers.
            </p>
          ) : (
            <div className="multi-order-list">
              {itemBreakdowns.map((it) => (
                <div key={it.uid} className="multi-order-item">
                  <img
                    src={it.imageUrl}
                    alt={it.title}
                    draggable={false}
                    className="bag-thumb protected-media"
                    onContextMenu={(e) => e.preventDefault()}
                  />
                  <div className="multi-order-fields">
                    <div className="bag-top">
                      <strong>{it.title}</strong>
                      <span className="mono">KES {it.lineTotal.toLocaleString('en-KE')}</span>
                    </div>
                    <div className="multi-order-controls">
                      <select
                        className="input-field"
                        value={it.sizeTier}
                        onChange={(e) => updateItem(it.uid, { sizeTier: e.target.value })}
                      >
                        {catalog.sizeTiers.map((t) => (
                          <option key={t.id} value={t.id}>
                            {t.label} (KES {t.unitPriceKes})
                          </option>
                        ))}
                      </select>
                      <select
                        className="input-field"
                        value={it.finish}
                        onChange={(e) => updateItem(it.uid, { finish: e.target.value })}
                      >
                        {catalog.finishes.map((f) => (
                          <option key={f.id} value={f.id}>
                            {f.label}
                          </option>
                        ))}
                      </select>
                      <input
                        type="number"
                        min="1"
                        max="10000"
                        className="input-field mono"
                        aria-label={`Quantity for ${it.title}`}
                        value={it.quantity}
                        onChange={(e) =>
                          updateItem(it.uid, {
                            quantity: Math.max(1, Number(e.target.value) || 1),
                          })
                        }
                      />
                      <button
                        type="button"
                        className="btn btn-secondary"
                        onClick={() => removeItem(it.uid)}
                        aria-label="Remove sticker"
                      >
                        <Icon name="Trash2" size={14} />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="card order-right">
          <h3>{orderType === 'bulk' ? '2. Organization / Event Details' : '2. Order Details'}</h3>
          {error && <div className="alert-error">{error}</div>}

          {orderType === 'bulk' && (
            <div className="control-row">
              <div className="control-group">
                <label className="control-label">Organization / Event Name *</label>
                <input
                  type="text"
                  className="input-field"
                  required
                  placeholder="e.g. Ktec Tech Summit / Acme Ltd"
                  value={organizationName}
                  onChange={(e) => setOrganizationName(e.target.value)}
                />
              </div>
              <div className="control-group">
                <label className="control-label">Needed By Date (optional)</label>
                <input
                  type="date"
                  className="input-field"
                  value={neededBy}
                  onChange={(e) => setNeededBy(e.target.value)}
                />
              </div>
            </div>
          )}

          <div className="control-row">
            <div className="control-group">
              <label className="control-label">Contact Name</label>
              <input
                type="text"
                className="input-field"
                placeholder="Your name"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
              />
            </div>
            <div className="control-group">
              <label className="control-label">Phone Number</label>
              <input
                type="tel"
                className="input-field"
                placeholder="07XX XXX XXX"
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
              />
            </div>
          </div>

          <div className="control-group">
            <label className="control-label">Cutting / Delivery Instructions (optional)</label>
            <textarea
              rows={2}
              className="input-field"
              placeholder="e.g. Individual die-cut handouts, deliver to Westlands..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>

          <div className="total-footer">
            <div>
              <span className="total-label">
                Combined: {totalQty} sticker(s) ·{' '}
                {totalQty < activeMoq
                  ? `Add ${activeMoq - totalQty} more (Min ${activeMoq})`
                  : `Min ${activeMoq} met`}
                {batchDiscountPercent > 0 ? ` · ${batchDiscountPercent}% Bulk Discount` : ''}
              </span>
              <div className="total-amount mono">KES {grandTotal.toLocaleString('en-KE')}</div>
            </div>
            <button type="submit" className="btn btn-primary btn-lg" disabled={saving}>
              <Icon name="Send" size={18} />
              <span>{saving ? 'Submitting...' : 'Submit & Share'}</span>
            </button>
          </div>
        </div>
      </form>

      {batchResult && (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <div className="card modal-card">
            <div className="modal-header">
              <h3>Order Saved ({batchResult.stickers.length} designs)</h3>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setBatchResult(null)}
              >
                <Icon name="X" size={16} />
              </button>
            </div>
            <p className="mono section-hint">
              Total: {batchResult.totalQty} sticker(s) · KES{' '}
              {batchResult.grandTotal.toLocaleString('en-KE')}
              {batchResult.discountPercent > 0
                ? ` (${batchResult.discountPercent}% bulk discount)`
                : ''}
            </p>
            <a
              className="btn btn-whatsapp"
              href={batchResult.whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              <Icon name="MessageCircle" size={18} />
              <span>Send Full Order on WhatsApp</span>
            </a>
          </div>
        </div>
      )}
    </div>
  );
}
