import { Icon } from '../../shared/icons.jsx';

export function PriceBar({
  catalog,
  sizeTier,
  customWidthMm,
  customHeightMm,
  finish,
  quantity,
  pricing,
  saving,
  onChangeSize,
  onChangeCustomSize,
  onChangeFinish,
  onChangeQuantity,
  onPreviewPrint,
  onSendToOrder,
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
            3. Quantity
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

      <div className="total-footer">
        <div>
          <span className="total-label">Estimated Price</span>
          <div className="total-amount mono">KES {pricing.totalPrice.toLocaleString('en-KE')}</div>
          <span className="total-breakdown mono">
            {pricing.quantity} × KES {pricing.unitPrice} ({pricing.tier.widthMm}×
            {pricing.tier.heightMm}mm)
          </span>
        </div>
        <button type="button" className="btn btn-secondary" onClick={onPreviewPrint}>
          <Icon name="Eye" size={16} />
          <span>Print Preview</span>
        </button>
      </div>

      <button
        type="button"
        className="btn btn-primary btn-lg"
        disabled={saving}
        onClick={onSendToOrder}
      >
        <Icon name="PackageCheck" size={18} />
        <span>{saving ? 'Preparing...' : 'Order Now →'}</span>
      </button>
    </div>
  );
}
