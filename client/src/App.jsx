import { Suspense, lazy, useEffect, useState } from 'react';
import { StudioPage } from './features/studio/StudioPage.jsx';
import { setAdminToken } from './shared/api-client.js';
import { Icon } from './shared/icons.jsx';
import { KtecLogo } from './shared/KtecLogo.jsx';
import { storage } from './shared/storage.js';
import { toggleTheme } from './shared/theme.js';
import { trackEvent } from './shared/tracker.js';

const AdminDashboard = lazy(() =>
  import('./features/admin/AdminDashboard.jsx').then((m) => ({ default: m.AdminDashboard })),
);
const LoginPage = lazy(() =>
  import('./features/auth/LoginPage.jsx').then((m) => ({ default: m.LoginPage })),
);
const ShopPage = lazy(() =>
  import('./features/shop/ShopPage.jsx').then((m) => ({ default: m.ShopPage })),
);
const OrderPage = lazy(() =>
  import('./features/order/OrderPage.jsx').then((m) => ({ default: m.OrderPage })),
);
const TrackOrderPage = lazy(() =>
  import('./features/track/TrackOrderPage.jsx').then((m) => ({ default: m.TrackOrderPage })),
);

const PORTFOLIO_URL = 'https://myportfolio-omega-mocha-61.vercel.app/';

export function App() {
  const [theme, setTheme] = useState(
    () => document.documentElement.getAttribute('data-theme') || 'light',
  );
  const isAdminRoute = window.location.pathname.startsWith('/admin');
  const initialTrackCode = new URLSearchParams(window.location.search).get('track') || '';
  const [admin, setAdmin] = useState(null);
  const [publicTab, setPublicTab] = useState(() => (initialTrackCode ? 'track' : 'studio'));
  const [selectedShopSticker, setSelectedShopSticker] = useState(null);
  const [orderQueueStickers, setOrderQueueStickers] = useState([]);

  useEffect(() => {
    storage.remove('sticker_shop_admin_token');
    storage.removeSession('sticker_shop_admin_token');
    if (!isAdminRoute) {
      setAdminToken(null);
      setAdmin(null);
      trackEvent('studio', 'PAGE_VIEW');
    } else {
      trackEvent('admin', 'ADMIN_ROUTE_VISIT');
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
    trackEvent('shop', 'CUSTOMIZE_SHOP_STICKER', { title: item.title });
    setSelectedShopSticker(item);
    setPublicTab('studio');
  }

  function handleSendShopStickersToOrder(items) {
    trackEvent('shop', 'SEND_MULTI_TO_ORDER', { count: items.length });
    setOrderQueueStickers(items);
    setPublicTab('order');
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
                onClick={() => {
                  setPublicTab('studio');
                  trackEvent('studio', 'TAB_SWITCH');
                }}
              >
                <Icon name="Palette" size={16} />
                <span>Sticker Studio</span>
              </button>
              <button
                type="button"
                className={`btn ${publicTab === 'shop' ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => {
                  setPublicTab('shop');
                  trackEvent('shop', 'TAB_SWITCH');
                }}
              >
                <Icon name="Store" size={16} />
                <span>Shop Stickers</span>
              </button>
              <button
                type="button"
                className={`btn ${publicTab === 'order' ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => {
                  setPublicTab('order');
                  trackEvent('order', 'TAB_SWITCH');
                }}
              >
                <Icon name="PackageCheck" size={16} />
                <span>Order / Bulk</span>
              </button>
              <button
                type="button"
                className={`btn ${publicTab === 'track' ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => {
                  setPublicTab('track');
                  trackEvent('track', 'TAB_SWITCH');
                }}
              >
                <Icon name="SearchCheck" size={16} />
                <span>Track Order</span>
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
        <Suspense fallback={<div className="card mono">Loading...</div>}>
          {isAdminRoute ? (
            admin ? (
              <AdminDashboard admin={admin} onLogout={handleLogout} />
            ) : (
              <LoginPage onSuccess={(loggedAdmin) => setAdmin(loggedAdmin)} />
            )
          ) : publicTab === 'shop' ? (
            <ShopPage
              onCustomizeSticker={handleCustomizeFromShop}
              onGoToStudio={() => setPublicTab('studio')}
              onSendToOrder={handleSendShopStickersToOrder}
            />
          ) : publicTab === 'order' ? (
            <OrderPage
              initialStickers={orderQueueStickers}
              onClearInitialStickers={() => setOrderQueueStickers([])}
            />
          ) : publicTab === 'track' ? (
            <TrackOrderPage initialCode={initialTrackCode} />
          ) : (
            <StudioPage
              initialShopSticker={selectedShopSticker}
              onClearInitialShopSticker={() => setSelectedShopSticker(null)}
              onGoToShop={() => setPublicTab('shop')}
              onSendToOrder={handleSendShopStickersToOrder}
            />
          )}
        </Suspense>
      </main>

      <footer className="app-footer">
        <div className="footer-inner">
          <span className="footer-brand">
            <KtecLogo size={22} />
            <span>Ktec Stickers</span>
          </span>
          <span className="footer-powered mono">
            Powered by{' '}
            <a href={PORTFOLIO_URL} target="_blank" rel="noopener noreferrer">
              Ktec
            </a>
          </span>
        </div>
      </footer>
    </div>
  );
}

export default App;
