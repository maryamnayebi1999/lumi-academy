import { Stats } from '../lib/stats';
import { useI18n } from '../i18n';
import { go, usePref } from '../lib/hooks';

export function Hud({ stats }: { stats: Stats }) {
  const { t, lang } = useI18n(); const [name] = usePref('name', ''); const [goal] = usePref('goal', '60');
  const [mode, setMode] = usePref('hud', typeof window !== 'undefined' && window.innerWidth < 820 ? 'mini' : 'full');
  const g = Math.max(1, Number(goal) || 60); const pct = Math.min(100, Math.round((stats.todayMinutes / g) * 100));
  const overall = stats.lessonsTotal ? Math.round((stats.lessonsDone / stats.lessonsTotal) * 100) : 0;
  const nf = new Intl.NumberFormat(lang === 'fa' ? 'fa-IR' : 'en-US');
  const date = new Date().toLocaleDateString(lang === 'fa' ? 'fa-IR' : 'en-GB', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
  if (mode === 'mini') return (
    <button className="hud-mini glass" onClick={() => setMode('full')} aria-label="Expand">
      <span>🔥 {nf.format(stats.streak)}</span><span>⏱ {nf.format(stats.todayMinutes)}/{nf.format(g)}</span><span className="hm-bar"><i style={{ width: pct + '%' }} /></span><span>⌄</span>
    </button>
  );
  return (
    <header className="hud glass">
      <div className="hud-top">
        <div><div className="brand">LUMI</div><div className="tag">{t('tagline')}</div></div>
        <span className="row"><button className="btn primary sm" onClick={() => go('ai')}>✺ {t('askAI')}</button><button className="btn sm" onClick={() => setMode('mini')} aria-label="Minimize">⌃</button></span>
      </div>
      <div className="hud-greet">{t('greeting')}{name ? `، ${name}` : ''} · <span className="muted">{date}</span></div>
      <div className="hud-stats">
        <div><small>{t('goal')}</small><b>{nf.format(stats.todayMinutes)}/{nf.format(g)}</b><div className="bar"><i style={{ width: pct + '%' }} /></div></div>
        <div><small>{t('progress')}</small><b>{nf.format(overall)}%</b><div className="bar"><i style={{ width: overall + '%' }} /></div></div>
        <div><small>{t('streak')}</small><b>🔥 {nf.format(stats.streak)}</b></div>
        <div><small>{t('todayStudy')}</small><b>{nf.format(stats.todayMinutes)} {t('min')}</b></div>
      </div>
    </header>
  );
}
