import { storage } from './storage.js';

const THEME_KEY = 'sticker_shop_theme';

export function initTheme() {
  const saved = storage.get(THEME_KEY, 'light');
  document.documentElement.setAttribute('data-theme', saved);
  return saved;
}

export function toggleTheme() {
  const current = document.documentElement.getAttribute('data-theme') || 'light';
  const next = current === 'dark' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', next);
  storage.set(THEME_KEY, next);
  return next;
}
