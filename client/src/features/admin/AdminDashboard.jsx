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
