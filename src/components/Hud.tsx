import { useEffect, useState } from 'react';
import { go, usePref } from '../lib/hooks';
import { useI18n } from '../i18n';
import { Stats } from '../lib/stats';
import { getXP, onXPChange } from '../lib/aiBus';
import { computeLevelFromXP } from '../lib/learning';
import { AccountSyncButton, PWAInstallButton } from './PWAAndSyncUI';

export function Hud({ stats, compact = false }: { stats: Stats; compact?: boolean }) {
  const { t, lang } = useI18n();
  const fa = lang === 'fa';
  const [name] = usePref('name', '');
  const [goal] = usePref('goal', '90');
  const [xp, setXp] = useState<number>(getXP);
  useEffect(() => onXPChange(setXp), []);
  const lv = computeLevelFromXP(xp);
  const [mode, setMode] = usePref('hud', typeof window !== 'undefined' && window.innerWidth < 820 ? 'mini' : 'full');
  const g = Math.max(1, Number(goal) || 90);
  const pct = Math.min(100, Math.round((stats.todayMinutes / g) * 100));
  const overall = stats.lessonsTotal ? Math.round((stats.lessonsDone / stats.lessonsTotal) * 100) : 0;
  const nf = new Intl.NumberFormat(fa ? 'fa-IR' : 'en-US');
  const date = new Date().toLocaleDateString(fa ? 'fa-IR' : 'en-GB', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  if (mode === 'mini') {
    return (
      <button className="hud-mini glass" onClick={() => setMode('full')} aria-label="Expand">
        <span>{fa ? `سطح ${nf.format(lv.level)}` : `Lv ${lv.level}`}</span>
        <span dir="ltr">{nf.format(stats.todayMinutes)}/{nf.format(g)} {t('min')}</span>
        <span className="hm-bar"><i style={{ width: pct + '%' }} /></span>
        <span>⌄</span>
      </button>
    );
  }

  if (compact) {
    return (
      <header className="hud hud-compact glass">
        <div className="hud-top">
          <button type="button" className="hud-brand-btn" onClick={() => go('')}>
            <span className="brand">LUMI</span>
          </button>
          <div className="row" style={{ margin: 0, gap: 6 }}>
            <button className="btn sm" onClick={() => go('')}>{fa ? 'کهکشان' : 'Galaxy'}</button>
            <button className="btn sm" onClick={() => go('hub')}>{fa ? '۲۳ بخش' : 'Hub'}</button>
            <button className="btn sm" onClick={() => go('images')}>{fa ? 'تصاویر' : 'Atlas'}</button>
            <button className="btn sm" onClick={() => go('library')}>{fa ? 'کتابخانه' : 'Books'}</button>
            <button className="btn sm" onClick={() => go('planner')}>{fa ? 'پلنر' : 'Plan'}</button>
            <AccountSyncButton />
            <button className="btn primary sm" onClick={() => go('ai')}>{t('askAI')}</button>
          </div>
        </div>
      </header>
    );
  }

  return (
    <header className="hud glass">
      <div className="hud-top">
        <div>
          <div className="brand">LUMI</div>
          <div className="tag">{t('tagline')}</div>
        </div>
        <div className="row" style={{ margin: 0 }}>
          <button className="btn sm" onClick={() => go('hub')}>
            {fa ? '۲۳ بخش آکادمی' : 'All 23 Sections'}
          </button>
          <button className="btn sm" onClick={() => go('daily')}>
            {fa ? 'برنامه امروز' : "Today's Plan"}
          </button>
          <button className="btn sm" onClick={() => go('images')}>
            {fa ? 'تصاویر آموزشی' : 'Visuals'}
          </button>
          <button className="btn sm" onClick={() => go('library')}>
            {fa ? 'کتابخانه و آپلود' : 'Books & Upload'}
          </button>
          <button className="btn sm" onClick={() => go('planner')}>
            {fa ? 'پلنر' : 'Planner'}
          </button>
          <AccountSyncButton />
          <PWAInstallButton />
          <button className="btn primary sm" onClick={() => go('ai')}>
            {t('askAI')}
          </button>
          <button className="btn sm" onClick={() => setMode('mini')} aria-label="Minimize">⌃</button>
        </div>
      </div>
      <div className="hud-greet">
        {t('greeting')}
        {name ? `، ${name}` : ''} · <span className="muted">{date}</span>
      </div>
      <div className="hud-stats">
        <div>
          <small>{t('goal')}</small>
          <b className="tabular" dir="ltr" style={{ display: 'inline-block' }}>
            {nf.format(stats.todayMinutes)} / {nf.format(g)}
          </b>
          <div className="bar"><i style={{ width: pct + '%' }} /></div>
        </div>
        <div>
          <small>{t('progress')}</small>
          <b className="tabular">{nf.format(overall)}%</b>
          <div className="bar"><i style={{ width: overall + '%' }} /></div>
        </div>
        <div>
          <small>{fa ? 'سطح / XP' : 'Level / XP'}</small>
          <b className="tabular">
            {fa ? `سطح ${nf.format(lv.level)} · ${nf.format(xp)} XP` : `Lv ${lv.level} · ${xp} XP`}
          </b>
        </div>
        <div>
          <small>{t('streak')}</small>
          <b className="tabular">{nf.format(stats.streak)} {fa ? 'روز' : 'd'}</b>
        </div>
      </div>
    </header>
  );
}
