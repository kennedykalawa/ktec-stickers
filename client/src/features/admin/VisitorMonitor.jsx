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
              <Icon name="Download" size={16} />
              <span>Export CSV</span>
            </button>
            <button type="button" className="btn btn-secondary" onClick={loadEvents}>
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
            <option value="PAGE_VIEW">PAGE_VIEW</option>
            <option value="TAB_SWITCH">TAB_SWITCH</option>
            <option value="UPLOAD_IMAGE">UPLOAD_IMAGE</option>
            <option value="PRINT_PREVIEW">PRINT_PREVIEW</option>
            <option value="SAVE_STICKER">SAVE_STICKER</option>
            <option value="WHATSAPP_SHARE">WHATSAPP_SHARE</option>
            <option value="CUSTOMIZE_SHOP_STICKER">CUSTOMIZE_SHOP_STICKER</option>
            <option value="ADMIN_ROUTE_VISIT">ADMIN_ROUTE_VISIT</option>
            <option value="SECURITY_BLOCKED">SECURITY_BLOCKED</option>
          </select>
          <input
            type="search"
            className="input-field search-input"
            placeholder="Search IP, page, action, browser..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        {error && <div className="alert-error">{error}</div>}

        {loading ? (
          <p className="mono">Loading visitor activity...</p>
        ) : data.events.length === 0 ? (
          <p className="mono">No visitor events recorded yet.</p>
        ) : (
          <div className="audit-table-wrap">
            <table className="audit-table mono">
              <thead>
                <tr>
                  <th>Time</th>
                  <th>IP Address</th>
                  <th>Page</th>
                  <th>Action</th>
                  <th>Details</th>
                  <th>Browser / Device</th>
                </tr>
              </thead>
              <tbody>
                {data.events.map((ev) => (
                  <tr key={ev.id}>
                    <td>{new Date(ev.createdAt).toLocaleString('en-KE')}</td>
                    <td>{ev.ipAddress || '—'}</td>
                    <td>{ev.page}</td>
                    <td>
                      <span
                        className={`status-pill ${
                          ev.action === 'SECURITY_BLOCKED' ? 'status-disabled' : 'status-paid'
                        }`}
                      >
                        {ev.action}
                      </span>
                    </td>
                    <td>{ev.details ? JSON.stringify(ev.details) : '—'}</td>
                    <td title={ev.userAgent || ''}>{(ev.userAgent || '—').slice(0, 48)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
