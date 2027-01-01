import { useRef, useState } from 'react';
import { exportAll, importAll, resetAll } from '../db/db';
import { useI18n } from '../i18n';
import { usePref } from '../lib/hooks';
import { download, today } from '../lib/util';
import { OfflineReadyStatus } from '../components/PWAAndSyncUI';

export default function SettingsPage() {
  const { t, lang, setLang } = useI18n(); const [motion, setMotion] = usePref('motion', 'auto'); const [quality, setQuality] = usePref('quality', 'auto'); const [cal, setCal] = usePref('calendar', 'jalali');
  const file = useRef<HTMLInputElement>(null); const [msg, setMsg] = useState('');
  const doExport = async () => { try { download(`lumi-backup-${today()}.json`, await exportAll()); setMsg('✓'); } catch (e: any) { setMsg('✗ ' + e.message); } };
  const doImport = async (f?: File) => { if (!f) return; try { await importAll(await f.text()); setMsg('✓'); } catch (e: any) { setMsg('✗ ' + e.message); } };
  const clearAppCache = async () => {
    try {
      if ('serviceWorker' in navigator) {
        const regs = await navigator.serviceWorker.getRegistrations();
        await Promise.all(regs.map((r) => r.unregister()));
      }
      if ('caches' in window) {
        const keys = await caches.keys();
        await Promise.all(keys.map((k) => caches.delete(k)));
      }
      setMsg(lang === 'fa' ? 'کش پاک شد ✓ در حال بارگذاری مجدد...' : 'Cache cleared ✓ Reloading...');
      window.setTimeout(() => window.location.reload(), 400);
    } catch (e: any) {
      setMsg('✗ ' + (e?.message || 'Error'));
    }
  };
  return (
    <div>
      <OfflineReadyStatus />
      <label>{t('language')}<select value={lang} onChange={(e) => setLang(e.target.value as any)}><option value="fa">فارسی</option><option value="en">English</option></select></label>
      <label>{t('reducedMotion')}<select value={motion} onChange={(e) => setMotion(e.target.value)}><option value="auto">Auto</option><option value="on">On</option><option value="off">Off</option></select></label>
      <label>{t('quality')}<select value={quality} onChange={(e) => { setQuality(e.target.value); location.reload(); }}><option value="auto">Auto</option><option value="low">Low (battery)</option><option value="high">High</option></select></label>
      {lang === 'fa' && <label>تقویم<select value={cal} onChange={(e) => setCal(e.target.value)}><option value="jalali">شمسی (جلالی)</option><option value="gregorian">میلادی</option></select></label>}
      <h3>{t('backup')}</h3>
      <div className="row">
        <button className="btn primary" onClick={doExport}>{t('export')}</button>
        <button className="btn" onClick={() => file.current?.click()}>{t('import')}</button>
        <button className="btn" onClick={clearAppCache}>{lang === 'fa' ? 'پاک کردن کش نسخه قبلی' : 'Clear App Cache'}</button>
        <button className="btn danger" onClick={async () => { if (confirm(t('resetAll') + '?')) { await resetAll(); setMsg('✓'); } }}>{t('resetAll')}</button>
        {msg && <span>{msg}</span>}
      </div>
      <input ref={file} type="file" accept="application/json" hidden onChange={(e) => { doImport(e.target.files?.[0]); e.target.value = ''; }} />
    </div>
  );
}
