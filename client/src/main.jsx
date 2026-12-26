import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles/reset.css';
import './styles/base.css';
import './styles/themes.css';
import { initTheme } from './shared/theme.js';
import { App } from './App.jsx';

initTheme();

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
