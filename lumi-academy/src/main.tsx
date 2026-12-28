import React from 'react';
import ReactDOM from 'react-dom/client';
import '@fontsource/vazirmatn/400.css';
import '@fontsource/vazirmatn/500.css';
import '@fontsource/vazirmatn/700.css';
import '@fontsource/cormorant-garamond/600.css';
import './styles.css';
import App from './App';
import { I18nProvider } from './i18n';
import { initCloudSync } from './db/firebaseClient';
import { registerSW } from 'virtual:pwa-register';

initCloudSync();

registerSW({
  immediate: true,
  onOfflineReady() {
    window.dispatchEvent(new Event('lumi-offline-ready'));
  },
  onNeedRefresh() {
    // autoUpdate handles activation seamlessly; no destructive reload loop
  },
});

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode><I18nProvider><App /></I18nProvider></React.StrictMode>,
);
