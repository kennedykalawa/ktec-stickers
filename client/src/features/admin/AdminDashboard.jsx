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
import './admin.css';

const STATUS_TABS = [
  { id: '', label: 'All' },
  { id: 'sent_whatsapp', label: 'Sent to WhatsApp' },
  { id: 'saved', label: 'Saved Only' },
  { id: 'paid', label: 'Paid' },
  { id: 'printed', label: 'Printed' },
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
  const [statusFilter, setStatusFilter] = useState('');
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
