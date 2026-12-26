import { useCallback, useEffect, useState } from 'react';
import { apiRequest } from '../../shared/api-client.js';
import { Icon } from '../../shared/icons.jsx';
import { AdminStickerEditor } from './AdminStickerEditor.jsx';
import { CatalogManager } from './CatalogManager.jsx';
import { PricingSettings } from './PricingSettings.jsx';
import { SheetArranger, autoPackItems } from './SheetArranger.jsx';
import './admin.css';

const STATUS_TABS = [
  { id: '', label: 'All' },
  { id: 'sent_whatsapp', label: 'Sent to WhatsApp' },
  { id: 'saved', label: 'Saved Only' },
  { id: 'paid', label: 'Paid' },
  { id: 'printed', label: 'Printed' },
];

export function AdminDashboard({ onLogout }) {
  const [section, setSection] = useState('orders');
  const [stickers, setStickers] = useState([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [sheetItems, setSheetItems] = useState([]);
  const [editingSticker, setEditingSticker] = useState(null);

  const loadStickers = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (statusFilter) params.set('status', statusFilter);
      if (search.trim()) params.set('search', search.trim());
      const data = await apiRequest(`/api/stickers?${params.toString()}`);
      setStickers(data.stickers || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [statusFilter, search]);

  useEffect(() => {
    loadStickers();
  }, [loadStickers]);

  async function handleStatusChange(shortCode, nextStatus) {
    try {
      await apiRequest(`/api/stickers/${encodeURIComponent(shortCode)}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: nextStatus }),
      });
      loadStickers();
    } catch (err) {
      setError(err.message);
    }
  }

  function handleAddToSheet(sticker) {
    const copies = [];
    for (let i = 0; i < sticker.quantity; i += 1) {
      copies.push({
        uid: `${sticker.shortCode}-${Date.now()}-${i}-${Math.random().toString(36).slice(2, 6)}`,
        shortCode: sticker.shortCode,
        imagePath: sticker.imagePath,
        imageUrl: sticker.imageUrl,
        widthMm: sticker.widthMm,
        heightMm: sticker.heightMm,
        xMm: 5,
        yMm: 5,
        rotationDeg: 0,
      });
    }
    setSheetItems((prev) => autoPackItems([...prev, ...copies]));
  }

  return (
    <div className="admin-layout">
      <div className="card admin-toolbar">
        <div className="admin-title-row">
          <h2>Ktec Stickers — Admin</h2>
          <div className="header-actions">
            <button
              type="button"
              className={`btn ${section === 'orders' ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setSection('orders')}
            >
              <Icon name="Layers" size={16} />
              <span>Orders &amp; A4 Sheet</span>
            </button>
            <button
              type="button"
              className={`btn ${section === 'catalog' ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setSection('catalog')}
            >
              <Icon name="ImagePlus" size={16} />
              <span>Sticker Catalog</span>
            </button>
            <button
              type="button"
              className={`btn ${section === 'pricing' ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setSection('pricing')}
            >
              <Icon name="Sliders" size={16} />
              <span>Pricing Settings</span>
            </button>
            <button type="button" className="btn btn-secondary" onClick={loadStickers}>
              <Icon name="RefreshCw" size={16} />
              <span>Refresh</span>
            </button>
            <button type="button" className="btn btn-secondary" onClick={onLogout}>
              <Icon name="LogOut" size={16} />
              <span>Sign Out</span>
            </button>
          </div>
        </div>

        {section === 'orders' && (
          <div className="filter-row">
            <div className="chip-row">
              {STATUS_TABS.map((tab) => (
                <button
                  key={tab.id || 'all'}
                  type="button"
                  className={`chip ${statusFilter === tab.id ? 'chip-active' : ''}`}
                  onClick={() => setStatusFilter(tab.id)}
                >
                  {tab.label}
                </button>
              ))}
            </div>
            <input
              type="search"
              className="input-field search-input"
              placeholder="Search STK-code, name, phone..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        )}
      </div>

      {error && <div className="alert-error">{error}</div>}

      {section === 'pricing' ? (
        <PricingSettings />
      ) : section === 'catalog' ? (
        <CatalogManager />
      ) : (
        <div className="admin-grid">
          <div className="card orders-list">
            {loading ? (
              <p className="mono">Loading stickers...</p>
            ) : stickers.length === 0 ? (
              <p className="mono">No stickers found for this filter.</p>
            ) : (
              <div className="sticker-cards">
                {stickers.map((s) => (
                  <div key={s.id} className="sticker-row">
                    <img className="sticker-thumb" src={s.imageUrl} alt={s.shortCode} />
                    <div className="sticker-info">
                      <div className="sticker-top">
                        <strong className="mono">{s.shortCode}</strong>
                        <span className={`status-pill status-${s.status}`}>{s.status}</span>
                      </div>
                      <div className="sticker-meta mono">
                        {s.sizeTier} ({s.widthMm}×{s.heightMm}mm) · {s.finish} · Qty {s.quantity} ·
                        KES {s.totalPrice}
                      </div>
                      {(s.customerName || s.customerPhone) && (
                        <div className="sticker-customer">
                          {s.customerName || 'Customer'} {s.customerPhone ? `· ${s.customerPhone}` : ''}
                        </div>
                      )}
                      {s.notes && <div className="sticker-customer mono">Note: {s.notes}</div>}
                      <div className="sticker-actions">
                        <button
                          type="button"
                          className="btn btn-primary"
                          onClick={() => handleAddToSheet(s)}
                        >
                          <Icon name="Plus" size={14} />
                          <span>Add {s.quantity} to A4</span>
                        </button>
                        <button
                          type="button"
                          className="btn btn-secondary"
                          onClick={() => setEditingSticker(s)}
                        >
                          <Icon name="Edit3" size={14} />
                          <span>Edit</span>
                        </button>
                        <select
                          className="input-field status-select"
                          value={s.status}
                          aria-label={`Status for ${s.shortCode}`}
                          onChange={(e) => handleStatusChange(s.shortCode, e.target.value)}
                        >
                          <option value="saved">saved</option>
                          <option value="sent_whatsapp">sent_whatsapp</option>
                          <option value="paid">paid</option>
                          <option value="printed">printed</option>
                        </select>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <SheetArranger
            items={sheetItems}
            onUpdateItems={setSheetItems}
            onPrinted={loadStickers}
          />
        </div>
      )}

      {editingSticker && (
        <AdminStickerEditor
          sticker={editingSticker}
          onClose={() => setEditingSticker(null)}
          onSaved={() => {
            setEditingSticker(null);
            loadStickers();
          }}
        />
      )}
    </div>
  );
}
