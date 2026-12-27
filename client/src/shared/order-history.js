const ORDER_HISTORY_KEY = 'ktec_my_orders';
const MAX_STORED_ORDERS = 20;

export function getSavedOrderCodes() {
  try {
    const raw = window.localStorage.getItem(ORDER_HISTORY_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveOrderCodes(codes) {
  try {
    const incoming = (Array.isArray(codes) ? codes : [codes])
      .map((c) => String(c || '').trim().toUpperCase())
      .filter(Boolean);
    if (!incoming.length) return;
    const existing = getSavedOrderCodes();
    const merged = [...new Set([...incoming, ...existing])].slice(0, MAX_STORED_ORDERS);
    window.localStorage.setItem(ORDER_HISTORY_KEY, JSON.stringify(merged));
  } catch {
    // Ignore storage quota errors
  }
}
