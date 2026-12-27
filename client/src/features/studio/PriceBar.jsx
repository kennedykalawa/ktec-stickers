import { Icon } from '../../shared/icons.jsx';

export function PriceBar({
  catalog,
  sizeTier,
  customWidthMm,
  customHeightMm,
  finish,
  quantity,
  customerName,
  customerPhone,
  notes,
  pricing,
  saving,
  onChangeSize,
  onChangeCustomSize,
  onChangeFinish,
  onChangeQuantity,
  onChangeCustomerName,
  onChangeCustomerPhone,
  onChangeNotes,
  onPreviewPrint,
  onAddToBag,
  onSendToOrder,
  onSave,
}) {
  return (
    <div className="card price-panel">
      <div className="control-group">
        <label className="control-label">1. Sticker Size</label>
        <div className="tier-grid">
          {catalog.sizeTiers.map((tier) => (
            <button
              key={tier.id}
              type="button"
              className={`tier-btn ${sizeTier === tier.id ? 'tier-btn-active' : ''}`}
              onClick={() => onChangeSize(tier.id)}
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
          <label className="control-label" htmlFor="custom-w-mm">
            Adjust Width (mm)
          </label>
          <input
            id="custom-w-mm"
            type="number"
            min="20"
            max="210"
            className="input-field mono"
            value={customWidthMm}
            onChange={(e) => onChangeCustomSize('width', e.target.value)}
          />
        </div>
        <div className="control-group">
          <label className="control-label" htmlFor="custom-h-mm">
            Adjust Height (mm)
          </label>
          <input
            id="custom-h-mm"
            type="number"
            min="20"
            max="297"
            className="input-field mono"
            value={customHeightMm}
            onChange={(e) => onChangeCustomSize('height', e.target.value)}
          />
        </div>
      </div>

      <div className="control-row">
        <div className="control-group">
          <label className="control-label" htmlFor="finish-select">
            2. Material Finish
          </label>
          <select
            id="finish-select"
            className="input-field"
            value={finish}
            onChange={(e) => onChangeFinish(e.target.value)}
          >
            {catalog.finishes.map((f) => (
              <option key={f.id} value={f.id}>
                {f.label} {f.extraPerUnitKes > 0 ? `(+KES ${f.extraPerUnitKes})` : ''}
              </option>
            ))}
          </select>
        </div>

        <div className="control-group">
          <label className="control-label" htmlFor="qty-input">
            3. Quantity (Single Order Min {pricing.minQty || 3})
          </label>
          <div className="qty-stepper">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => onChangeQuantity(Math.max(1, quantity - 1))}
              aria-label="Decrease quantity"
            >
              -
            </button>
            <input
              id="qty-input"
              type="number"
              min="1"
              max="10000"
              className="input-field qty-input mono"
              value={quantity}
              onChange={(e) => onChangeQuantity(Math.max(1, Number(e.target.value) || 1))}
            />
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => onChangeQuantity(quantity + 1)}
              aria-label="Increase quantity"
            >
              +
            </button>
          </div>
        </div>
      </div>

      <div className="control-row">
        <div className="control-group">
          <label className="control-label" htmlFor="cust-name">
            Your Name (optional)
          </label>
          <input
            id="cust-name"
            type="text"
            className="input-field"
            placeholder="e.g. Amina"
            value={customerName}
            onChange={(e) => onChangeCustomerName(e.target.value)}
          />
        </div>
        <div className="control-group">
          <label className="control-label" htmlFor="cust-phone">
            Phone (optional)
          </label>
          <input
            id="cust-phone"
            type="tel"
            className="input-field"
            placeholder="07XX XXX XXX"
            value={customerPhone}
            onChange={(e) => onChangeCustomerPhone(e.target.value)}
          />
        </div>
      </div>

      <div className="control-group">
        <label className="control-label" htmlFor="order-notes">
          Specific Order Instructions (optional)
        </label>
        <textarea
          id="order-notes"
          rows={2}
          className="input-field"
          placeholder="e.g. Cut tight around logo, transparent background, deliver to CBD..."
          value={notes}
          onChange={(e) => onChangeNotes(e.target.value)}
        />
      </div>

      <div className="total-footer">
        <div>
          <span className="total-label">Sticker Total</span>
          <div className="total-amount mono">KES {pricing.totalPrice.toLocaleString('en-KE')}</div>
          <span className="total-breakdown mono">
            {pricing.quantity} × KES {pricing.unitPrice} ({pricing.tier.label})
          </span>
        </div>
        <button type="button" className="btn btn-secondary" onClick={onPreviewPrint}>
          <Icon name="Eye" size={16} />
          <span>Print Preview</span>
        </button>
      </div>

      <div className="price-actions">
        <button type="button" className="btn btn-secondary" disabled={saving} onClick={onAddToBag}>
          <Icon name="ShoppingBag" size={16} />
          <span>Add to Order Bag</span>
        </button>
        {onSendToOrder && (
          <button
            type="button"
            className="btn btn-primary"
            disabled={saving}
            onClick={onSendToOrder}
          >
            <Icon name="PackageCheck" size={16} />
            <span>Send to Order Page →</span>
          </button>
        )}
        <button type="button" className="btn btn-secondary" disabled={saving} onClick={onSave}>
          <Icon name="Send" size={16} />
          <span>{saving ? 'Saving...' : 'Save & Share Now'}</span>
        </button>
      </div>
    </div>
  );
}
