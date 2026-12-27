import { useCallback, useEffect, useState } from 'react';
import { apiRequest } from '../../shared/api-client.js';
import { Icon } from '../../shared/icons.jsx';
import { AdminStickerEditor } from './AdminStickerEditor.jsx';
import { AuditLogs } from './AuditLogs.jsx';
import { CatalogManager } from './CatalogManager.jsx';
import { PricingSettings } from './PricingSettings.jsx';
import { SheetArranger, autoPackItems } from './SheetArranger.jsx';
import { SystemHealth } from './SystemHealth.jsx';
import { TeamManager } from './TeamManager.jsx';
import { VisitorMonitor } from './VisitorMonitor.jsx';
import './admin.css';

const STATUS_TABS = [
  { id: 'active', label: 'Active Queue' },
  { id: 'sent_whatsapp', label: 'Sent to WhatsApp' },
  { id: 'saved', label: 'Saved Only' },
  { id: 'paid', label: 'Paid' },
  { id: 'printed', label: 'Printed (Archive)' },
  { id: 'trash', label: 'Trash' },
];

export function AdminDashboard({ admin, onLogout }) {
  const hasPerm = useCallback(
    (perm) => admin?.role === 'super_admin' || admin?.permissions?.includes(perm),
    [admin],
  );

  const defaultSection = hasPerm('orders:view')
    ? 'orders'
    : hasPerm('catalog:manage')
      ? 'catalog'
      : hasPerm('pricing:edit')
        ? 'pricing'
        : hasPerm('audit:view')
          ? 'audit'
          : 'team';

  const [section, setSection] = useState(defaultSection);
  const [stickers, setStickers] = useState([]);
  const [statusFilter, setStatusFilter] = useState('active');
  const [orderTypeFilter, setOrderTypeFilter] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [sheetItems, setSheetItems] = useState([]);
  const [editingSticker, setEditingSticker] = useState(null);

  const loadStickers = useCallback(async () => {
    if (!hasPerm('orders:view')) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (statusFilter) params.set('status', statusFilter);
      if (orderTypeFilter) params.set('orderType', orderTypeFilter);
      if (search.trim()) params.set('search', search.trim());
      const data = await apiRequest(`/api/stickers?${params.toString()}`);
      setStickers(data.stickers || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [statusFilter, orderTypeFilter, search, hasPerm]);

  useEffect(() => {
    loadStickers();
  }, [loadStickers]);

  async function handleStatusChange(shortCode, nextStatus) {
    const prev = stickers;
    setStickers((list) =>
      statusFilter === 'active' && nextStatus === 'printed'
        ? list.filter((s) => s.shortCode !== shortCode)
        : list.map((s) => (s.shortCode === shortCode ? { ...s, status: nextStatus } : s)),
    );
    try {
      await apiRequest(`/api/stickers/${encodeURIComponent(shortCode)}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: nextStatus }),
      });
    } catch (err) {
      setStickers(prev);
      setError(err.message);
    }
  }

  async function handleMoveToTrash(shortCode) {
    const prev = stickers;
    setStickers((list) => list.filter((s) => s.shortCode !== shortCode));
    try {
      await apiRequest(`/api/stickers/${encodeURIComponent(shortCode)}`, { method: 'DELETE' });
    } catch (err) {
      setStickers(prev);
      setError(err.message);
    }
  }

  async function handleRestore(shortCode) {
    const prev = stickers;
    setStickers((list) => list.filter((s) => s.shortCode !== shortCode));
    try {
      await apiRequest(`/api/stickers/${encodeURIComponent(shortCode)}/restore`, {
        method: 'PATCH',
      });
    } catch (err) {
      setStickers(prev);
      setError(err.message);
    }
  }

  async function handlePurge(shortCode) {
    const prev = stickers;
    setStickers((list) => list.filter((s) => s.shortCode !== shortCode));
    try {
      await apiRequest(`/api/stickers/${encodeURIComponent(shortCode)}/purge`, {
        method: 'DELETE',
      });
    } catch (err) {
      setStickers(prev);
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
          <div>
            <h2>Ktec Stickers — Admin</h2>
            <span className="mono section-hint">
              Signed in as {admin?.username} ({admin?.role})
            </span>
          </div>
          <div className="header-actions">
            {hasPerm('orders:view') && (
              <button
                type="button"
                className={`btn ${section === 'orders' ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => setSection('orders')}
              >
                <Icon name="Layers" size={16} />
                <span>Orders &amp; A4</span>
              </button>
            )}
            {hasPerm('catalog:manage') && (
              <button
                type="button"
                className={`btn ${section === 'catalog' ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => setSection('catalog')}
              >
                <Icon name="ImagePlus" size={16} />
                <span>Catalog</span>
              </button>
            )}
            {hasPerm('pricing:edit') && (
              <button
                type="button"
                className={`btn ${section === 'pricing' ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => setSection('pricing')}
              >
                <Icon name="Sliders" size={16} />
                <span>Pricing</span>
              </button>
            )}
            {hasPerm('users:manage') && (
              <button
                type="button"
                className={`btn ${section === 'team' ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => setSection('team')}
              >
                <Icon name="Users" size={16} />
                <span>Team &amp; Access</span>
              </button>
            )}
            {hasPerm('audit:view') && (
              <>
                <button
                  type="button"
                  className={`btn ${section === 'audit' ? 'btn-primary' : 'btn-secondary'}`}
                  onClick={() => setSection('audit')}
                >
                  <Icon name="FileText" size={16} />
                  <span>Audit Logs</span>
                </button>
                <button
                  type="button"
                  className={`btn ${section === 'health' ? 'btn-primary' : 'btn-secondary'}`}
                  onClick={() => setSection('health')}
                >
                  <Icon name="Activity" size={16} />
                  <span>System Health</span>
                </button>
              </>
            )}
            {admin?.role === 'super_admin' && (
              <button
                type="button"
                className={`btn ${section === 'visitors' ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => setSection('visitors')}
              >
                <Icon name="Eye" size={16} />
                <span>Visitors</span>
              </button>
            )}
            <button type="button" className="btn btn-secondary" onClick={onLogout}>
              <Icon name="LogOut" size={16} />
              <span>Sign Out</span>
            </button>
          </div>
        </div>

        {section === 'orders' && hasPerm('orders:view') && (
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
              <button
                type="button"
                className={`chip ${orderTypeFilter === 'bulk' ? 'chip-active' : ''}`}
                onClick={() =>
                  setOrderTypeFilter((prev) => (prev === 'bulk' ? '' : 'bulk'))
                }
              >
                Bulk / Org Only
              </button>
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

      {section === 'pricing' && hasPerm('pricing:edit') ? (
        <PricingSettings />
      ) : section === 'catalog' && hasPerm('catalog:manage') ? (
        <CatalogManager />
      ) : section === 'team' && hasPerm('users:manage') ? (
        <TeamManager currentAdmin={admin} />
      ) : section === 'audit' && hasPerm('audit:view') ? (
        <AuditLogs />
      ) : section === 'health' && hasPerm('audit:view') ? (
        <SystemHealth />
      ) : section === 'visitors' && admin?.role === 'super_admin' ? (
        <VisitorMonitor />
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
                        <div className="chip-row">
                          {s.orderType === 'bulk' && (
                            <span className="status-pill status-paid">
                              BULK{s.organizationName ? ` · ${s.organizationName}` : ''}
                            </span>
                          )}
                          <span className={`status-pill status-${s.status}`}>{s.status}</span>
                        </div>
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
                        {statusFilter === 'trash' ? (
                          hasPerm('orders:edit') && (
                            <>
                              <button
                                type="button"
                                className="btn btn-primary"
                                onClick={() => handleRestore(s.shortCode)}
                              >
                                <Icon name="RotateCcw" size={14} />
                                <span>Restore</span>
                              </button>
                              <button
                                type="button"
                                className="btn btn-danger"
                                onClick={() => handlePurge(s.shortCode)}
                              >
                                <Icon name="Trash2" size={14} />
                                <span>Delete Forever</span>
                              </button>
                            </>
                          )
                        ) : (
                          <>
                            {hasPerm('sheets:manage') && (
                              <button
                                type="button"
                                className="btn btn-primary"
                                onClick={() => handleAddToSheet(s)}
                              >
                                <Icon name="Plus" size={14} />
                                <span>Add {s.quantity} to A4</span>
                              </button>
                            )}
                            {hasPerm('orders:edit') && (
                              <>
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
                                <button
                                  type="button"
                                  className="btn btn-secondary"
                                  title="Move to Trash"
                                  onClick={() => handleMoveToTrash(s.shortCode)}
                                >
                                  <Icon name="Trash2" size={14} />
                                </button>
                              </>
                            )}
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {hasPerm('sheets:manage') && (
            <SheetArranger
              items={sheetItems}
              onUpdateItems={setSheetItems}
              onPrinted={loadStickers}
            />
          )}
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
