import { useCallback, useEffect, useState } from 'react';
import { apiRequest } from '../../shared/api-client.js';
import { Icon } from '../../shared/icons.jsx';
import { getSavedOrderCodes, saveOrderCodes } from '../../shared/order-history.js';
import { trackEvent } from '../../shared/tracker.js';
import './track.css';

const STEPS = [
  { id: 'saved', label: 'Order Saved' },
  { id: 'sent_whatsapp', label: 'Sent to Ktec' },
  { id: 'paid', label: 'Payment Confirmed' },
  { id: 'printed', label: 'Printed & Ready' },
];

function OrderProgressCard({ order }) {
  const currentIdx = STEPS.findIndex((s) => s.id === order.status);
  return (
    <div className="track-result">
      <div className="track-steps">
        {STEPS.map((step, idx) => {
          const done = idx <= currentIdx;
          return (
            <div key={step.id} className={`track-step ${done ? 'track-step-done' : ''}`}>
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
  );
}

export function TrackOrderPage({ initialCode = '' }) {
  const [code, setCode] = useState(initialCode);
  const [recentOrders, setRecentOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState('');

  const loadRecentOrders = useCallback(async () => {
    setLoading(true);
    if (initialCode) saveOrderCodes(initialCode);
    const codes = getSavedOrderCodes();
    if (!codes.length) {
      setRecentOrders([]);
      setLoading(false);
      return;
    }

    const results = await Promise.all(
      codes.map((c) =>
        apiRequest(`/api/stickers/track/${encodeURIComponent(c)}`)
          .then((res) => res.order)
          .catch(() => null),
      ),
    );
    setRecentOrders(results.filter(Boolean));
    setLoading(false);
  }, [initialCode]);

  useEffect(() => {
    loadRecentOrders();
  }, [loadRecentOrders]);

  async function handleLookup(e) {
    e.preventDefault();
    const clean = code.trim().toUpperCase();
    if (!clean) return;
    setSearching(true);
    setError('');
    try {
      const data = await apiRequest(`/api/stickers/track/${encodeURIComponent(clean)}`);
      saveOrderCodes(data.order.shortCode);
      setRecentOrders((prev) => [
        data.order,
        ...prev.filter((o) => o.shortCode !== data.order.shortCode),
      ]);
      setCode('');
      trackEvent('track', 'TRACK_ORDER', { shortCode: clean });
    } catch (err) {
      setError(err.message);
    } finally {
      setSearching(false);
    }
  }

  return (
    <div className="track-page">
      <div className="card track-card">
        <div className="track-header">
          <Icon name="SearchCheck" size={24} />
          <div>
            <h1>Your Sticker Orders</h1>
            <p className="section-hint">
              Your recent orders on this device load automatically. Need to check another device&apos;s order? Enter its <span className="mono">STK-XXXXX</span> code below.
            </p>
          </div>
        </div>

        <form className="track-form" onSubmit={handleLookup}>
          <input
            type="text"
            className="input-field mono"
            placeholder="Lookup another code (e.g. STK-AB123)"
            required
            value={code}
            onChange={(e) => setCode(e.target.value)}
          />
          <button type="submit" className="btn btn-primary" disabled={searching}>
            <Icon name="Search" size={16} />
            <span>{searching ? 'Checking...' : 'Track Code'}</span>
          </button>
          <button type="button" className="btn btn-secondary" onClick={loadRecentOrders}>
            <Icon name="RefreshCw" size={16} />
          </button>
        </form>

        {error && <div className="alert-error">{error}</div>}

        {loading ? (
          <p className="mono section-hint">Loading your orders...</p>
        ) : recentOrders.length === 0 ? (
          <p className="mono section-hint">
            No orders found on this device yet. Place an order or enter your STK-XXXXX code above.
          </p>
        ) : (
          <div className="track-list">
            {recentOrders.map((order) => (
              <OrderProgressCard key={order.shortCode} order={order} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
