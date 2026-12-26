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
    );
  }

  async function handleCreateAdmin(e) {
    e.preventDefault();
    setSaving(true);
    setError('');
    setMessage('');
    try {
      await apiRequest('/api/auth/admins', {
        method: 'POST',
        body: JSON.stringify({ username, password, role, permissions }),
      });
      setUsername('');
      setPassword('');
      setMessage(`Created admin "${username}".`);
      loadAdmins();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleToggleActive(target) {
    setError('');
    setMessage('');
    try {
      await apiRequest(`/api/auth/admins/${target.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ isActive: !target.isActive }),
      });
      setMessage(
        `${target.username} is now ${!target.isActive ? 'active' : 'disabled (revoked)'}.`,
      );
      loadAdmins();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleToggleExistingPerm(target, perm) {
    const next = target.permissions.includes(perm)
      ? target.permissions.filter((p) => p !== perm)
      : [...target.permissions, perm];
    try {
      await apiRequest(`/api/auth/admins/${target.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ permissions: next }),
      });
      loadAdmins();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleResetPassword(e) {
    e.preventDefault();
    if (!resetTarget || newPassword.length < 6) return;
    setError('');
    setMessage('');
    try {
      await apiRequest(`/api/auth/admins/${resetTarget.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ password: newPassword }),
      });
      setMessage(`Password reset for "${resetTarget.username}".`);
      setResetTarget(null);
      setNewPassword('');
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleDelete(target) {
    setError('');
    setMessage('');
    try {
      await apiRequest(`/api/auth/admins/${target.id}`, { method: 'DELETE' });
      setMessage(`Deleted admin "${target.username}".`);
      loadAdmins();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="team-layout">
      <form className="card team-create-card" onSubmit={handleCreateAdmin}>
        <h3>Add Admin User &amp; Assign Capabilities</h3>
        {error && <div className="alert-error">{error}</div>}
        {message && <div className="sheet-notice mono">{message}</div>}

        <div className="control-row">
          <div className="control-group">
            <label className="control-label">Username</label>
            <input
              type="text"
              className="input-field"
              required
              minLength={3}
              placeholder="e.g. designer1"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
            />
          </div>
          <div className="control-group">
            <label className="control-label">Password (min 6 chars)</label>
            <input
              type="password"
              className="input-field"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
          <div className="control-group">
            <label className="control-label">Role</label>
            <select
              className="input-field"
              value={role}
              onChange={(e) => setRole(e.target.value)}
            >
              <option value="admin">Normal Admin (Custom Capabilities)</option>
              <option value="super_admin">Super Admin (Full Access)</option>
            </select>
          </div>
        </div>

        {role === 'admin' && (
          <div className="control-group">
            <label className="control-label">Capability Presets &amp; Permissions</label>
            <div className="chip-row">
              <button
                type="button"
                className="chip"
                onClick={() => setPermissions(ROLE_PRESETS.order_manager)}
              >
                Preset: Order Manager
              </button>
              <button
                type="button"
                className="chip"
                onClick={() => setPermissions(ROLE_PRESETS.catalog_editor)}
              >
                Preset: Catalog Editor
              </button>
              <button
                type="button"
                className="chip"
                onClick={() => setPermissions(ROLE_PRESETS.print_operator)}
              >
                Preset: Print Operator
              </button>
              <button
                type="button"
                className="chip"
                onClick={() => setPermissions(ROLE_PRESETS.full_manager)}
              >
                Preset: All Except Users
              </button>
            </div>
            <div className="perm-grid">
              {availablePerms.map((perm) => (
                <label key={perm} className="perm-check">
                  <input
                    type="checkbox"
                    checked={permissions.includes(perm)}
                    onChange={() => toggleNewPerm(perm)}
                  />
                  <span>{PERMISSION_LABELS[perm] || perm}</span>
                </label>
              ))}
            </div>
          </div>
        )}

        <div className="header-actions">
          <button type="submit" className="btn btn-primary" disabled={saving}>
            <Icon name="UserPlus" size={16} />
            <span>{saving ? 'Creating...' : 'Create Admin'}</span>
          </button>
        </div>
      </form>

      <div className="card">
        <h3>Admin Accounts ({admins.length})</h3>
        {loading ? (
          <p className="mono">Loading team...</p>
        ) : (
          <div className="team-list">
            {admins.map((a) => {
              const isSelf = a.id === currentAdmin?.id;
              return (
                <div key={a.id} className="team-member-card">
                  <div className="team-member-top">
                    <div>
                      <strong className="mono">{a.username}</strong>{' '}
                      <span className={`status-pill ${a.role === 'super_admin' ? 'status-paid' : 'status-saved'}`}>
                        {a.role}
                      </span>{' '}
                      <span className={`status-pill ${a.isActive ? 'status-sent_whatsapp' : 'status-disabled'}`}>
                        {a.isActive ? 'active' : 'disabled'}
                      </span>
                    </div>
                    {!isSelf && (
                      <div className="header-actions">
                        <button
                          type="button"
                          className="btn btn-secondary"
                          onClick={() => handleToggleActive(a)}
                        >
                          {a.isActive ? 'Disable' : 'Enable'}
                        </button>
                        <button
                          type="button"
                          className="btn btn-secondary"
                          onClick={() => {
                            setResetTarget(a);
                            setNewPassword('');
                          }}
                        >
                          Reset Password
                        </button>
                        <button
                          type="button"
                          className="btn btn-danger"
                          onClick={() => handleDelete(a)}
                        >
                          Delete
                        </button>
                      </div>
                    )}
                  </div>

                  {a.role !== 'super_admin' && (
                    <div className="perm-grid">
                      {availablePerms.map((perm) => (
                        <label key={perm} className="perm-check">
                          <input
                            type="checkbox"
                            checked={a.permissions?.includes(perm)}
                            onChange={() => handleToggleExistingPerm(a, perm)}
                          />
                          <span>{PERMISSION_LABELS[perm] || perm}</span>
                        </label>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {resetTarget && (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <form className="card modal-card" onSubmit={handleResetPassword}>
            <div className="modal-header">
              <h3>Reset Password · {resetTarget.username}</h3>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setResetTarget(null)}
              >
                <Icon name="X" size={16} />
              </button>
            </div>
            <div className="control-group">
              <label className="control-label">New Password (min 6 chars)</label>
              <input
                type="password"
                className="input-field"
                required
                minLength={6}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
              />
            </div>
            <button type="submit" className="btn btn-primary">
              Save New Password
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
