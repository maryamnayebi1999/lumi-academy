import React from 'react';
import ReactDOM from 'react-dom/client';
import '@fontsource/vazirmatn/400.css';
import '@fontsource/vazirmatn/500.css';
import '@fontsource/vazirmatn/700.css';
import '@fontsource/cormorant-garamond/600.css';
import './styles.css';
import App from './App';
import { I18nProvider } from './i18n';
if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
  const hadController = Boolean(navigator.serviceWorker.controller);
  navigator.serviceWorker.getRegistrations().then(async (regs) => {
    if (regs.length > 0) {
      await Promise.all(regs.map((r) => r.unregister()));
      if ('caches' in window) {
        const keys = await caches.keys();
        await Promise.all(keys.filter((k) => /workbox|vite-pwa/i.test(k)).map((k) => caches.delete(k)));
      }
      if (hadController && sessionStorage.getItem('lumi.sw_unpinned') !== '1') {
        sessionStorage.setItem('lumi.sw_unpinned', '1');
        window.location.reload();
      }
    }
  }).catch(() => {});
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode><I18nProvider><App /></I18nProvider></React.StrictMode>,
);
