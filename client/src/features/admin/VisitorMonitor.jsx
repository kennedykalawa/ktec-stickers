import { useCallback, useEffect, useState } from 'react';
import { apiRequest, getAdminToken } from '../../shared/api-client.js';
import { Icon } from '../../shared/icons.jsx';

const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, '');

export function VisitorMonitor() {
  const [data, setData] = useState({ summary: {}, events: [] });
  const [actionFilter, setActionFilter] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadEvents = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (actionFilter) params.set('action', actionFilter);
      if (search.trim()) params.set('search', search.trim());
      const res = await apiRequest(`/api/visitors?${params.toString()}`);
      setData(res);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [actionFilter, search]);

  useEffect(() => {
    loadEvents();
  }, [loadEvents]);

  async function handleExportCsv() {
    try {
      const params = new URLSearchParams();
      if (actionFilter) params.set('action', actionFilter);
      if (search.trim()) params.set('search', search.trim());
      const res = await fetch(`${API_BASE}/api/visitors/export?${params.toString()}`, {
        headers: { Authorization: `Bearer ${getAdminToken()}` },
      });
      if (!res.ok) throw new Error('Failed to export visitor logs');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'ktec-visitor-logs.csv';
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="audit-panel">
      <div className="health-grid">
        <div className="card health-card">
          <span className="control-label">Visitor Events (24h)</span>
          <strong className="mono health-big">{data.summary?.totalEvents24h ?? 0}</strong>
        </div>
        <div className="card health-card">
          <span className="control-label">Unique IPs (24h)</span>
          <strong className="mono health-big">{data.summary?.uniqueIps24h ?? 0}</strong>
        </div>
        <div className="card health-card">
          <span className="control-label">Orders &amp; Shares (24h)</span>
          <strong className="mono health-big">{data.summary?.orderEvents24h ?? 0}</strong>
        </div>
        <div className="card health-card">
          <span className="control-label">Blocked Probes (24h)</span>
          <strong className="mono health-big">{data.summary?.blockedEvents24h ?? 0}</strong>
        </div>
      </div>

      <div className="card audit-panel">
        <div className="admin-title-row">
          <h3>Live Visitor &amp; Security Monitor (Super Admin Only)</h3>
          <div className="header-actions">
            <button type="button" className="btn btn-secondary" onClick={handleExportCsv}>
