import { useCallback, useEffect, useState } from 'react';
import { apiRequest } from '../../shared/api-client.js';
import { Icon } from '../../shared/icons.jsx';

export function SystemHealth() {
  const [health, setHealth] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadHealth = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await apiRequest('/api/system/health');
      setHealth(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadHealth();
  }, [loadHealth]);

  return (
    <div className="card health-panel">
      <div className="admin-title-row">
        <h3>System Health &amp; Diagnostics</h3>
        <button type="button" className="btn btn-secondary" onClick={loadHealth}>
          <Icon name="Activity" size={16} />
          <span>Run Health Check</span>
        </button>
      </div>

      {error && <div className="alert-error">{error}</div>}

      {loading || !health ? (
        <p className="mono">Checking system health...</p>
      ) : (
        <div className="health-grid">
          <div className="health-card">
            <span className="control-label">Overall Status</span>
            <strong className="mono health-big">{health.status.toUpperCase()}</strong>
            <span className="mono section-hint">
              DB Ping: {health.database.connected ? `${health.database.latencyMs} ms` : 'Disconnected'}
            </span>
          </div>

          <div className="health-card">
            <span className="control-label">Image Storage ({health.storage.mode})</span>
            <strong className="mono health-big">{health.storage.dbImageMb} MB</strong>
            <span className={`status-pill ${health.storage.alert === 'warning' ? 'status-disabled' : 'status-sent_whatsapp'}`}>
              {health.storage.quotaPercent}% of {health.storage.freeQuotaGb} GB Free Quota
            </span>
          </div>

          <div className="health-card">
            <span className="control-label">Node.js Runtime</span>
