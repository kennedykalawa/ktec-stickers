import { useEffect, useState } from 'react';
import { apiRequest } from '../../shared/api-client.js';
import { Icon } from '../../shared/icons.jsx';

const PERMISSION_LABELS = {
  'orders:view': 'View Orders',
  'orders:edit': 'Edit Stickers & Status',
  'sheets:manage': 'A4 Sheet & Print',
  'catalog:manage': 'Manage Shop Catalog',
  'pricing:edit': 'Edit Pricing',
  'audit:view': 'Audit Logs & Health',
  'users:manage': 'Manage Admins',
};

const ROLE_PRESETS = {
  order_manager: ['orders:view', 'orders:edit', 'sheets:manage'],
  catalog_editor: ['catalog:manage', 'orders:view'],
  print_operator: ['orders:view', 'sheets:manage'],
  full_manager: ['orders:view', 'orders:edit', 'sheets:manage', 'catalog:manage', 'pricing:edit', 'audit:view'],
};

export function TeamManager({ currentAdmin }) {
  const [admins, setAdmins] = useState([]);
  const [availablePerms, setAvailablePerms] = useState(Object.keys(PERMISSION_LABELS));
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('admin');
  const [permissions, setPermissions] = useState(ROLE_PRESETS.order_manager);
  const [resetTarget, setResetTarget] = useState(null);
  const [newPassword, setNewPassword] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  async function loadAdmins() {
    setLoading(true);
    try {
      const data = await apiRequest('/api/auth/admins');
      setAdmins(data.admins || []);
      if (data.availablePermissions?.length) {
        setAvailablePerms(data.availablePermissions);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAdmins();
  }, []);

  function toggleNewPerm(perm) {
    setPermissions((prev) =>
      prev.includes(perm) ? prev.filter((p) => p !== perm) : [...prev, perm],
