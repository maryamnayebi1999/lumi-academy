import React, { useState } from 'react';
import { CheckCircle2, Cloud, CloudOff, Download, HardDrive, RefreshCw, UserCheck } from 'lucide-react';
import { loginWithGoogle, runFullBidirectionalSync, useCloudSyncState } from '../db/firebaseClient';
import { useStore } from '../db/db';
import { useOfflineCacheReady, useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';
import { useI18n } from '../i18n';
import { go } from '../lib/hooks';

export const PWAInstallButton: React.FC = () => {
  const { lang } = useI18n();
  const fa = lang === 'fa';
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className="btn sm"
        title={fa ? 'نصب اپلیکیشن برای استفاده آفلاین' : 'Install App for Offline Use'}
      >
        <Download size={13} />
        <span>{fa ? 'نصب آفلاین' : 'Install App'}</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="btn sm"
          title={fa ? 'راهنمای نصب روی آیفون و آیپد' : 'Install on iOS'}
        >
          <Download size={13} />
          <span>{fa ? 'نصب آفلاین' : 'Install'}</span>
        </button>

        {showIOSGuide && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
            onClick={() => setShowIOSGuide(false)}
          >
            <div
              className="glass max-w-sm w-full rounded-2xl p-5 border border-amber-300/40"
              onClick={(e) => e.stopPropagation()}
              dir={fa ? 'rtl' : 'ltr'}
            >
              <h3 className="text-base font-bold text-amber-200 mb-2">
                {fa ? 'نصب LUMI روی آیفون و آیپد' : 'Install LUMI on iPhone / iPad'}
              </h3>
              <p className="text-xs text-slate-200 leading-6">
                {fa ? (
                  <>
                    ۱. در نوار پایین مرورگر Safari روی دکمه <strong>Share (اشتراک‌گذاری)</strong> بزنید.
                    <br />
                    ۲. گزینه <strong>Add to Home Screen</strong> را انتخاب کنید تا LUMI حتی بدون اینترنت به‌صورت اپلیکیشن باز شود.
                  </>
                ) : (
                  <>
                    1. Tap the <strong>Share</strong> button in Safari toolbar.
                    <br />
                    2. Scroll down and tap <strong>Add to Home Screen</strong> for full offline access.
                  </>
                )}
              </p>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="btn primary sm w-full mt-4"
              >
                {fa ? 'متوجه شدم' : 'Got it'}
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};

export const AccountSyncButton: React.FC = () => {
  const { lang } = useI18n();
  const fa = lang === 'fa';
  const sync = useCloudSyncState();

  const handleClick = async () => {
    if (!sync.user) {
      try {
        await loginWithGoogle();
      } catch {
        go('profile');
      }
      return;
    }
    if (sync.online && sync.status !== 'syncing') {
      await runFullBidirectionalSync(sync.user);
    } else {
      go('profile');
    }
  };

  if (!sync.user) {
    return (
      <button
        type="button"
        className="btn sm"
        onClick={handleClick}
        title={fa ? 'ورود با گوگل برای ذخیره در حساب کاربری' : 'Sign in with Google to save to your account'}
      >
        <Cloud size={13} className="text-amber-300" />
        <span>{fa ? 'ذخیره در حساب' : 'Sign In & Sync'}</span>
      </button>
    );
  }

  const label =
    sync.status === 'syncing'
      ? fa
        ? 'در حال ذخیره...'
        : 'Syncing...'
      : !sync.online
      ? fa
        ? `آفلاین (${sync.pendingCount || 0})`
        : `Offline (${sync.pendingCount || 0})`
      : sync.pendingCount > 0
      ? fa
        ? `همگام‌سازی (${sync.pendingCount})`
        : `Sync (${sync.pendingCount})`
      : userShortLabel(sync.user.displayName, sync.user.email, fa);

  return (
    <button
      type="button"
      className="btn sm"
      onClick={() => go('profile')}
      title={
        fa
          ? `حساب: ${sync.user.email || ''} — کلیک برای مدیریت همگام‌سازی`
          : `Account: ${sync.user.email || ''} — Manage cloud sync`
      }
    >
      {sync.status === 'syncing' ? (
        <RefreshCw size={13} className="animate-spin text-amber-300" />
      ) : !sync.online ? (
        <CloudOff size={13} className="text-amber-400" />
      ) : (
        <UserCheck size={13} className="text-emerald-300" />
      )}
      <span>{label}</span>
    </button>
  );
};

function userShortLabel(displayName: string | null, email: string | null, fa: boolean): string {
  if (displayName && displayName.trim()) {
    return displayName.trim().split(' ')[0];
  }
  if (email) {
    return email.split('@')[0];
  }
  return fa ? 'حساب من' : 'Account';
}

export const OfflineReadyStatus: React.FC = () => {
  const { lang } = useI18n();
  const fa = lang === 'fa';
  const isOnline = useOnlineStatus();
  const swReady = useOfflineCacheReady();
  const lessons = useStore('lessons');
  const cards = useStore('cards');
  const notes = useStore('notes');

  return (
    <div className="glass-in" style={{ marginTop: 14, display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        {swReady || lessons.length > 0 ? (
          <CheckCircle2 size={18} className="text-emerald-300 shrink-0" />
        ) : (
          <HardDrive size={18} className="text-amber-300 shrink-0" />
        )}
        <div>
          <strong style={{ display: 'block', fontSize: 13.5 }}>
            {fa ? 'دسترسی آفلاین کتاب‌ها و داده‌ها فعال است' : 'Offline Books & Data Ready'}
          </strong>
          <small className="muted">
            {fa
              ? `${lessons.length} درس · ${cards.length} فلش‌کارت · ${notes.length} یادداشت و هایلایت روی حافظه دستگاه (${isOnline ? 'آنلاین' : 'حالت آفلاین'})`
              : `${lessons.length} lessons · ${cards.length} cards · ${notes.length} notes stored locally (${isOnline ? 'Online' : 'Offline'})`}
          </small>
        </div>
      </div>
      <PWAInstallButton />
    </div>
  );
};

export const OfflineIndicator: React.FC = () => {
  const { lang } = useI18n();
  const fa = lang === 'fa';
  const isOnline = useOnlineStatus();
  const sync = useCloudSyncState();

  if (isOnline) return null;

  return (
    <div
      className="fixed bottom-28 left-3 z-40 flex items-center gap-2 rounded-xl border border-amber-400/50 bg-slate-950/95 px-3 py-1.5 text-xs font-medium text-amber-200 shadow-lg backdrop-blur-md pointer-events-none max-w-[calc(100vw-24px)]"
      dir={fa ? 'rtl' : 'ltr'}
    >
      <CloudOff size={14} className="text-amber-400 shrink-0" />
      <span>
        {fa
          ? sync.user
            ? 'حالت آفلاین — تمام کتاب‌ها باز می‌شوند و تغییرات پس از اتصال همگام خواهند شد.'
            : 'حالت آفلاین فعال است — تمام کتاب‌ها، هایلایت‌ها و یادداشت‌ها در دسترس هستند.'
          : 'Offline Mode — All books and annotations work offline.'}
      </span>
    </div>
  );
};

