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
