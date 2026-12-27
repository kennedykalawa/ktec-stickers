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

  async function handleMoveToTrash(shortCode) {
    try {
      await apiRequest(`/api/stickers/${encodeURIComponent(shortCode)}`, { method: 'DELETE' });
      loadStickers();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleRestore(shortCode) {
    try {
      await apiRequest(`/api/stickers/${encodeURIComponent(shortCode)}/restore`, {
        method: 'PATCH',
      });
      loadStickers();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handlePurge(shortCode) {
    try {
      await apiRequest(`/api/stickers/${encodeURIComponent(shortCode)}/purge`, {
        method: 'DELETE',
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
