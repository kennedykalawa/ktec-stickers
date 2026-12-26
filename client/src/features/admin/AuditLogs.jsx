import { useCallback, useEffect, useState } from 'react';
import { apiRequest, getAdminToken } from '../../shared/api-client.js';
import { Icon } from '../../shared/icons.jsx';

const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, '');

export function AuditLogs() {
  const [logs, setLogs] = useState([]);
  const [actionFilter, setActionFilter] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadLogs = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (actionFilter) params.set('action', actionFilter);
      if (search.trim()) params.set('search', search.trim());
      const data = await apiRequest(`/api/audit?${params.toString()}`);
      setLogs(data.logs || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [actionFilter, search]);

  useEffect(() => {
    loadLogs();
  }, [loadLogs]);

  async function handleExportCsv() {
    try {
      const params = new URLSearchParams();
      if (actionFilter) params.set('action', actionFilter);
      if (search.trim()) params.set('search', search.trim());
      const res = await fetch(`${API_BASE}/api/audit/export?${params.toString()}`, {
        headers: { Authorization: `Bearer ${getAdminToken()}` },
      });
      if (!res.ok) throw new Error('Failed to export audit logs');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'ktec-audit-logs.csv';
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="card audit-panel">
      <div className="admin-title-row">
        <h3>Audit &amp; Activity Logs</h3>
        <div className="header-actions">
          <button type="button" className="btn btn-secondary" onClick={handleExportCsv}>
            <Icon name="Download" size={16} />
            <span>Export CSV</span>
          </button>
          <button type="button" className="btn btn-secondary" onClick={loadLogs}>
            <Icon name="RefreshCw" size={16} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

