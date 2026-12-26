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
        <a
          className="brand"
          href="/"
          onClick={() => {
            setAdminToken(null);
            setAdmin(null);
          }}
        >
          <KtecLogo size={36} />
          <div className="brand-text">
            <span>Ktec Stickers</span>
            <span className="brand-tag mono">BUILD · PRINT · STICK</span>
          </div>
        </a>
        <div className="header-actions">
          {!isAdminRoute ? (
            <>
              <button
                type="button"
                className={`btn ${publicTab === 'studio' ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => setPublicTab('studio')}
              >
                <Icon name="Palette" size={16} />
                <span>Sticker Studio</span>
              </button>
              <button
                type="button"
                className={`btn ${publicTab === 'shop' ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => setPublicTab('shop')}
              >
                <Icon name="Store" size={16} />
                <span>Shop Stickers</span>
              </button>
            </>
          ) : (
            <a
              className="btn btn-secondary"
              href="/"
              onClick={() => {
                setAdminToken(null);
                setAdmin(null);
              }}
            >
              <Icon name="Palette" size={16} />
              <span>Customer Studio</span>
            </a>
          )}
          <button
            type="button"
            className="btn btn-secondary"
            onClick={handleThemeToggle}
            aria-label="Toggle dark mode"
          >
            <Icon name={theme === 'dark' ? 'Sun' : 'Moon'} size={16} />
            <span>{theme === 'dark' ? 'Light' : 'Dark'}</span>
          </button>
        </div>
      </header>

      <main id="main-content" className="main-container">
        {isAdminRoute ? (
          admin ? (
            <AdminDashboard onLogout={handleLogout} />
          ) : (
            <LoginPage onSuccess={(loggedAdmin) => setAdmin(loggedAdmin)} />
          )
        ) : publicTab === 'shop' ? (
          <ShopPage
            onCustomizeSticker={handleCustomizeFromShop}
            onGoToStudio={() => setPublicTab('studio')}
          />
        ) : (
