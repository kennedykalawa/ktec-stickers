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

      <div className="filter-row">
        <select
          className="input-field status-select"
          value={actionFilter}
          onChange={(e) => setActionFilter(e.target.value)}
        >
          <option value="">All Actions</option>
          <option value="LOGIN_SUCCESS">LOGIN_SUCCESS</option>
          <option value="LOGIN_FAILED">LOGIN_FAILED</option>
          <option value="ADMIN_CREATED">ADMIN_CREATED</option>
          <option value="ADMIN_UPDATED">ADMIN_UPDATED</option>
          <option value="ADMIN_DELETED">ADMIN_DELETED</option>
          <option value="STICKER_STATUS_CHANGED">STICKER_STATUS_CHANGED</option>
          <option value="STICKER_EDITED">STICKER_EDITED</option>
          <option value="CATALOG_UPLOADED">CATALOG_UPLOADED</option>
          <option value="CATALOG_BATCH_DELETED">CATALOG_BATCH_DELETED</option>
          <option value="PRICING_UPDATED">PRICING_UPDATED</option>
          <option value="SHEET_SAVED">SHEET_SAVED</option>
          <option value="SHEET_PRINTED">SHEET_PRINTED</option>
        </select>
        <input
          type="search"
          className="input-field search-input"
          placeholder="Search admin, action, or target..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {error && <div className="alert-error">{error}</div>}

      {loading ? (
        <p className="mono">Loading audit logs...</p>
      ) : logs.length === 0 ? (
        <p className="mono">No audit events recorded yet.</p>
      ) : (
        <div className="audit-table-wrap">
          <table className="audit-table mono">
            <thead>
              <tr>
                <th>Time</th>
                <th>Actor</th>
                <th>Action</th>
                <th>Target</th>
                <th>IP</th>
                <th>Details</th>
              </tr>
            </thead>
            <tbody>
              {logs.map((log) => (
                <tr key={log.id}>
                  <td>{new Date(log.createdAt).toLocaleString('en-KE')}</td>
                  <td>{log.actorUsername}</td>
                  <td>
                    <span className={`status-pill ${log.action === 'LOGIN_FAILED' ? 'status-disabled' : 'status-paid'}`}>
                      {log.action}
                    </span>
                  </td>
                  <td>{log.target || '—'}</td>
                  <td>{log.ipAddress || '—'}</td>
                  <td>{log.details ? JSON.stringify(log.details) : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
