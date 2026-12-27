const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, '');

function getSessionId() {
  try {
    let sid = window.sessionStorage.getItem('ktec_visitor_sid');
    if (!sid) {
      sid = `v_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
      window.sessionStorage.setItem('ktec_visitor_sid', sid);
    }
    return sid;
  } catch {
    return null;
  }
}

/**
 * Sends a non-blocking visitor activity event to the backend telemetry endpoint.
 */
export function trackEvent(page, action, details = null) {
  try {
    fetch(`${API_BASE}/api/visitors/track`, {
      method: 'POST',
