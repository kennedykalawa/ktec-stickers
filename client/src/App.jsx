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
      trackEvent('studio', 'PAGE_VIEW');
    } else {
      trackEvent('admin', 'ADMIN_ROUTE_VISIT');
    }
  }, [isAdminRoute]);

