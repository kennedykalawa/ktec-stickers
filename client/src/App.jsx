import { useEffect, useState } from 'react';
import { AdminDashboard } from './features/admin/AdminDashboard.jsx';
import { LoginPage } from './features/auth/LoginPage.jsx';
import { ShopPage } from './features/shop/ShopPage.jsx';
import { StudioPage } from './features/studio/StudioPage.jsx';
import { setAdminToken } from './shared/api-client.js';
import { Icon } from './shared/icons.jsx';
import { KtecLogo } from './shared/KtecLogo.jsx';
import { storage } from './shared/storage.js';
import { toggleTheme } from './shared/theme.js';

const PORTFOLIO_URL = 'https://myportfolio-omega-mocha-61.vercel.app/';

export function App() {
  const [theme, setTheme] = useState(
    () => document.documentElement.getAttribute('data-theme') || 'light',
  );
  const isAdminRoute = window.location.pathname.startsWith('/admin');
  const [admin, setAdmin] = useState(null);
  const [publicTab, setPublicTab] = useState('studio');
  const [selectedShopSticker, setSelectedShopSticker] = useState(null);

  useEffect(() => {
    storage.remove('sticker_shop_admin_token');
    storage.removeSession('sticker_shop_admin_token');
    if (!isAdminRoute) {
      setAdminToken(null);
      setAdmin(null);
    }
  }, [isAdminRoute]);

  function handleThemeToggle() {
    setTheme(toggleTheme());
  }

  function handleLogout() {
    setAdminToken(null);
    setAdmin(null);
  }

  function handleCustomizeFromShop(item) {
    setSelectedShopSticker(item);
    setPublicTab('studio');
  }

  return (
    <div className="app-shell">
      <header className="app-header">
