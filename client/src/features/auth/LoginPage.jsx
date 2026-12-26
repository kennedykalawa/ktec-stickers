import { useState } from 'react';
import { apiRequest, setAdminToken } from '../../shared/api-client.js';
import { Icon } from '../../shared/icons.jsx';
import './auth.css';

export function LoginPage({ onSuccess }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const data = await apiRequest('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ username, password }),
      });
      setAdminToken(data.token);
      onSuccess(data.admin);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-wrapper">
      <form className="card auth-card" onSubmit={handleSubmit}>
        <div className="auth-header">
          <Icon name="ShieldCheck" size={24} />
          <h2>Ktec Stickers · Admin Sign In</h2>
        </div>

        {error && <div className="alert-error">{error}</div>}

        <div className="control-group">
          <label className="control-label" htmlFor="admin-user">
            Username
          </label>
          <input
            id="admin-user"
            type="text"
            className="input-field"
            autoComplete="username"
            placeholder="Enter admin username"
            required
            value={username}
            onChange={(e) => setUsername(e.target.value)}
          />
        </div>

        <div className="control-group">
          <label className="control-label" htmlFor="admin-pass">
            Password
          </label>
          <div className="password-row">
            <input
              id="admin-pass"
              type={showPassword ? 'text' : 'password'}
              className="input-field"
              autoComplete="current-password"
