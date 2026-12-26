const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, '');

// Keep the admin JWT strictly in memory so leaving /admin or refreshing clears the session.
let inMemoryAdminToken = null;

export function setAdminToken(token) {
  inMemoryAdminToken = token || null;
}

export function getAdminToken() {
