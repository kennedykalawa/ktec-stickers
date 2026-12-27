import { useState } from 'react';
import { apiRequest } from '../../shared/api-client.js';
import { Icon } from '../../shared/icons.jsx';
import { trackEvent } from '../../shared/tracker.js';
import './track.css';

const STEPS = [
  { id: 'saved', label: 'Order Saved' },
  { id: 'sent_whatsapp', label: 'Sent to Ktec' },
  { id: 'paid', label: 'Payment Confirmed' },
  { id: 'printed', label: 'Printed & Ready' },
];

export function TrackOrderPage() {
  const [code, setCode] = useState('');
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleLookup(e) {
    e.preventDefault();
    const clean = code.trim().toUpperCase();
    if (!clean) return;
    setLoading(true);
    setError('');
    setOrder(null);
    try {
      const data = await apiRequest(`/api/stickers/track/${encodeURIComponent(clean)}`);
      setOrder(data.order);
      trackEvent('track', 'TRACK_ORDER', { shortCode: clean });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  const currentIdx = order ? STEPS.findIndex((s) => s.id === order.status) : -1;

  return (
    <div className="track-page">
      <div className="card track-card">
        <div className="track-header">
          <Icon name="SearchCheck" size={24} />
          <div>
            <h1>Track Your Sticker Order</h1>
            <p className="section-hint">
              Enter your order code (e.g. <span className="mono">STK-AB123</span>) from WhatsApp to check live print progress.
            </p>
          </div>
        </div>

        <form className="track-form" onSubmit={handleLookup}>
          <input
            type="text"
            className="input-field mono"
            placeholder="STK-XXXXX"
            required
            value={code}
            onChange={(e) => setCode(e.target.value)}
          />
          <button type="submit" className="btn btn-primary" disabled={loading}>
            <Icon name="Search" size={16} />
            <span>{loading ? 'Checking...' : 'Track Order'}</span>
          </button>
        </form>

        {error && <div className="alert-error">{error}</div>}

        {order && (
          <div className="track-result">
            <div className="track-steps">
              {STEPS.map((step, idx) => {
                const done = idx <= currentIdx;
                return (
                  <div
                    key={step.id}
                    className={`track-step ${done ? 'track-step-done' : ''}`}
                  >
                    <span className="track-dot mono">{done ? '✓' : idx + 1}</span>
                    <span className="track-step-label">{step.label}</span>
                  </div>
                );
              })}
            </div>

            <div className="track-details mono">
              <div>
                <span>Order Code:</span> <strong>{order.shortCode}</strong>
              </div>
              <div>
                <span>Size &amp; Finish:</span>{' '}
                <strong>
                  {order.widthMm}×{order.heightMm}mm · {order.finish}
                </strong>
              </div>
              <div>
                <span>Quantity:</span> <strong>{order.quantity}</strong>
              </div>
              <div>
                <span>Total:</span> <strong>KES {order.totalPrice.toLocaleString('en-KE')}</strong>
              </div>
              <div>
                <span>Last Updated:</span>{' '}
                <strong>{new Date(order.updatedAt).toLocaleString('en-KE')}</strong>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
