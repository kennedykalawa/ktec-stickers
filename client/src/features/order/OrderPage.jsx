import { useEffect, useState } from 'react';
import { apiRequest } from '../../shared/api-client.js';
import { Icon } from '../../shared/icons.jsx';
import { trackEvent } from '../../shared/tracker.js';
import { ShareModal } from '../share/ShareModal.jsx';
import { DEFAULT_PRICING, computePrice } from '../studio/studio-pricing.js';
import './order.css';

export function OrderPage() {
  const [catalog, setCatalog] = useState(DEFAULT_PRICING);
  const [orderType, setOrderType] = useState('normal');
  const [sizeTier, setSizeTier] = useState('small');
  const [customWidthMm, setCustomWidthMm] = useState(50);
  const [customHeightMm, setCustomHeightMm] = useState(50);
  const [finish, setFinish] = useState('glossy');
  const [quantity, setQuantity] = useState(3);
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [organizationName, setOrganizationName] = useState('');
  const [neededBy, setNeededBy] = useState('');
  const [notes, setNotes] = useState('');
  const [file, setFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [savedOrder, setSavedOrder] = useState(null);

  useEffect(() => {
    apiRequest('/api/stickers/pricing')
      .then((data) => {
        if (data?.sizeTiers?.length) {
          setCatalog(data);
          const moq = data.settings?.normalMoq || 3;
          setQuantity((prev) => Math.max(prev, moq));
        }
      })
      .catch(() => {});
  }, []);

  const settings = { ...DEFAULT_PRICING.settings, ...(catalog.settings || {}) };
  const activeMoq = orderType === 'bulk' ? settings.bulkMoq : settings.normalMoq;

  function handleSwitchType(nextType) {
    setOrderType(nextType);
    const nextMoq = nextType === 'bulk' ? settings.bulkMoq : settings.normalMoq;
    setQuantity(nextMoq);
    setError('');
  }

  function handleSelectTier(tierId) {
    setSizeTier(tierId);
    const tier = catalog.sizeTiers.find((t) => t.id === tierId);
    if (tier) {
      setCustomWidthMm(tier.widthMm);
      setCustomHeightMm(tier.heightMm);
    }
  }

  function handleFileChange(e) {
    const picked = e.target.files?.[0];
    if (!picked) return;
    setFile(picked);
    const url = URL.createObjectURL(picked);
    setPreviewUrl(url);
    setError('');
  }

  const pricing = computePrice(catalog, {
    sizeTier,
    finish,
    quantity,
    orderType,
    customWidthMm,
    customHeightMm,
  });

  async function handleSubmit(e) {
    e.preventDefault();
    if (!file) {
      setError('Please upload your sticker artwork or logo first.');
      return;
    }
    if (quantity < activeMoq) {
      setError(`Minimum order quantity for ${orderType} orders is ${activeMoq} stickers.`);
      return;
    }
    if (orderType === 'bulk' && !organizationName.trim()) {
      setError('Please enter your Organization, Brand, or Event name.');
      return;
    }

    setSaving(true);
    setError('');
    try {
      const combinedNotes = [
        neededBy ? `Needed by: ${neededBy}` : '',
        notes.trim(),
      ]
        .filter(Boolean)
        .join(' · ');

      const formData = new FormData();
      formData.append('image', file);
      formData.append('sizeTier', sizeTier);
      formData.append('customWidthMm', String(customWidthMm));
      formData.append('customHeightMm', String(customHeightMm));
      formData.append('finish', finish);
      formData.append('orderType', orderType);
      formData.append('organizationName', organizationName.trim());
      formData.append('quantity', String(quantity));
      formData.append('customerName', customerName.trim());
      formData.append('customerPhone', customerPhone.trim());
      formData.append('notes', combinedNotes);

      const data = await apiRequest('/api/stickers', {
        method: 'POST',
        body: formData,
      });

      trackEvent('order', 'SAVE_STICKER', {
        shortCode: data.sticker.shortCode,
        orderType,
        quantity,
      });
      setSavedOrder(data.sticker);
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
          <h1 className="sticker-hero-title">Place a Direct Sticker Order</h1>
          <p className="sticker-hero-sub">
            Normal personal orders start at {settings.normalMoq} stickers. Organizations &amp; events
            start at {settings.bulkMoq}+ with automatic bulk discounts.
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
          onClick={() => handleSwitchType('normal')}
        >
          <Icon name="User" size={16} />
          <span>Normal Order (Min {settings.normalMoq})</span>
        </button>
        <button
          type="button"
          className={`btn ${orderType === 'bulk' ? 'btn-primary' : 'btn-secondary'}`}
          onClick={() => handleSwitchType('bulk')}
        >
          <Icon name="Building2" size={16} />
          <span>Organization / Events Bulk (Min {settings.bulkMoq})</span>
        </button>
      </div>

      <form className="order-grid" onSubmit={handleSubmit}>
        <div className="card order-left">
          <h3>1. Upload Your Sticker Artwork</h3>
          <label className="btn btn-secondary upload-btn">
            <Icon name="Upload" size={16} />
            <span>{file ? file.name : 'Choose Artwork (PNG, JPG, WEBP)'}</span>
            <input type="file" accept="image/*" hidden onChange={handleFileChange} />
          </label>

          {previewUrl && (
            <div className="order-art-preview" onContextMenu={(e) => e.preventDefault()}>
              <img src={previewUrl} alt="Uploaded artwork preview" draggable={false} />
            </div>
          )}

          <div className="control-group">
            <label className="control-label">2. Sticker Size</label>
            <div className="tier-grid">
              {catalog.sizeTiers.map((tier) => (
                <button
                  key={tier.id}
                  type="button"
                  className={`tier-btn ${sizeTier === tier.id ? 'tier-btn-active' : ''}`}
                  onClick={() => handleSelectTier(tier.id)}
                >
                  <span className="tier-name">{tier.label}</span>
                  <span className="tier-meta mono">
                    {tier.widthMm}×{tier.heightMm}mm
                  </span>
                  <span className="tier-price mono">KES {tier.unitPriceKes}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="control-row">
            <div className="control-group">
              <label className="control-label">Adjust Width (mm)</label>
              <input
                type="number"
                min="20"
                max="210"
                className="input-field mono"
                value={customWidthMm}
                onChange={(e) =>
                  setCustomWidthMm(Math.max(20, Math.min(210, Number(e.target.value) || 20)))
                }
              />
            </div>
            <div className="control-group">
              <label className="control-label">Adjust Height (mm)</label>
              <input
                type="number"
                min="20"
                max="297"
                className="input-field mono"
                value={customHeightMm}
                onChange={(e) =>
                  setCustomHeightMm(Math.max(20, Math.min(297, Number(e.target.value) || 20)))
                }
              />
            </div>
          </div>
        </div>

        <div className="card order-right">
          <h3>{orderType === 'bulk' ? '3. Organization / Event Details' : '3. Order Details'}</h3>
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

          <div className="control-row">
            <div className="control-group">
              <label className="control-label">Material Finish</label>
              <select
                className="input-field"
                value={finish}
                onChange={(e) => setFinish(e.target.value)}
              >
                {catalog.finishes.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.label} {f.extraPerUnitKes > 0 ? `(+KES ${f.extraPerUnitKes})` : ''}
                  </option>
                ))}
              </select>
            </div>
            <div className="control-group">
              <label className="control-label">Quantity (Min {activeMoq})</label>
              <input
                type="number"
                min={activeMoq}
                max="10000"
                className="input-field mono"
                value={quantity}
                onChange={(e) => setQuantity(Math.max(activeMoq, Number(e.target.value) || activeMoq))}
              />
            </div>
          </div>

          {orderType === 'bulk' && (
            <div className="chip-row">
              {[settings.bulkMoq, 100, 250, 500].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  className={`chip ${quantity === preset ? 'chip-active' : ''}`}
                  onClick={() => setQuantity(preset)}
                >
                  {preset} pcs
                </button>
              ))}
            </div>
          )}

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
                {pricing.discountPercent > 0
                  ? `Total (${pricing.discountPercent}% Bulk Discount Applied)`
                  : 'Order Total'}
              </span>
              <div className="total-amount mono">
                KES {pricing.totalPrice.toLocaleString('en-KE')}
              </div>
              <span className="total-breakdown mono">
                {pricing.quantity} × KES {pricing.unitPrice}
                {pricing.discountAmount > 0
                  ? ` (Saved KES ${pricing.discountAmount.toLocaleString('en-KE')})`
                  : ''}
              </span>
            </div>
            <button type="submit" className="btn btn-primary btn-lg" disabled={saving}>
              <Icon name="Send" size={18} />
              <span>{saving ? 'Submitting...' : 'Submit & Share'}</span>
            </button>
          </div>
        </div>
      </form>

      {savedOrder && (
        <ShareModal
          sticker={savedOrder}
          onClose={() => setSavedOrder(null)}
          onShared={(updated) => setSavedOrder(updated)}
        />
      )}
    </div>
  );
}
