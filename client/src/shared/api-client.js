const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, '');
let inMemoryAdminToken = null;

export function setAdminToken(token) {
  inMemoryAdminToken = token || null;
}

export async function apiRequest(path, options = {}) {
  const headers = { ...(options.headers || {}) };

  if (!(options.body instanceof FormData) && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }
