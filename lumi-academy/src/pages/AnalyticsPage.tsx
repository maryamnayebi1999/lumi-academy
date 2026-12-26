import { Stats } from '../lib/stats';
import { useI18n } from '../i18n';
import { ACHIEVEMENT_IDS } from '../lib/stats';
import { SYSTEMS } from '../data/galaxy';

export default function AnalyticsPage({ stats }: { stats: Stats }) {
  const { t, lang } = useI18n(); const nf = new Intl.NumberFormat(lang === 'fa' ? 'fa-IR' : 'en-US'); const max = Math.max(1, ...stats.weekly.map((w) => w.minutes)); const mt = Math.max(1, ...stats.mistakeTrend.map((w) => w.count));
  const K = ({ l, v }: { l: string; v: string }) => <div className="kpi glass-in"><small>{l}</small><b>{v}</b></div>;
  return (
    <div>
      <div className="kpis">
        <K l={t('totalTime')} v={`${nf.format(Math.round(stats.totalMinutes / 6) / 10)} h`} />
        <K l={t('lessonsDone')} v={`${nf.format(stats.lessonsDone)}/${nf.format(stats.lessonsTotal)}`} />
        <K l={t('quizScore')} v={stats.quizAvg === null ? '—' : nf.format(stats.quizAvg) + '%'} />
        <K l={t('retention')} v={stats.retention === null ? '—' : nf.format(stats.retention) + '%'} />
        <K l={t('streak')} v={'🔥 ' + nf.format(stats.streak)} />
      </div>
      <h3>{t('weekly')}</h3>
      <div className="chart">{stats.weekly.map((w) => <div key={w.date} className="col"><i style={{ height: (w.minutes / max) * 100 + '%' }} title={w.minutes + ''} /><small>{new Date(w.date + 'T12:00:00').toLocaleDateString(lang === 'fa' ? 'fa-IR' : 'en-US', { weekday: 'narrow' })}</small></div>)}</div>
      <h3>{t('nav.library')} / {t('subject')}</h3>
      {SYSTEMS.map((s) => { const p = stats.perSystem[s.id]; return <div key={s.id} className="prow"><span>{s[lang]}</span><div className="bar"><i style={{ width: p.progress * 100 + '%', background: s.glow }} /></div><small>{p.done}/{p.total}</small></div>; })}
      <h3>{t('weak')}</h3>{stats.weakTopics.length === 0 ? <p className="muted">{t('empty')}</p> : <ul className="list">{stats.weakTopics.map((w) => <li key={w.key}><span>{w.key}</span><b>{w.count}</b></li>)}</ul>}
      <h3>{t('trend')}</h3>
      <div className="chart small">{stats.mistakeTrend.map((w) => <div key={w.week} className="col"><i style={{ height: (w.count / mt) * 100 + '%' }} /><small>{w.week}</small></div>)}</div>
      <h3>{t('achievements')}</h3>
      <div className="row">{ACHIEVEMENT_IDS.map((a) => <span key={a} className={'chip' + (stats.achievements.includes(a) ? ' on' : ' off')}>{stats.achievements.includes(a) ? '★' : '☆'} {t('ach.' + a)}</span>)}</div>
    </div>
  );
}
