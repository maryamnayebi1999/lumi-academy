import { useState } from 'react';
import { FileDown, Save } from 'lucide-react';
import { SYSTEMS } from '../data/galaxy';
import { READING_STATUS_META, STATUS_META } from '../data/personalCurriculum';
import { put, uid, useStore } from '../db/db';
import { useI18n } from '../i18n';
import { computeActivityReport } from '../lib/curriculumEngine';
import { ACHIEVEMENT_IDS, Stats } from '../lib/stats';
import { download, today } from '../lib/util';

export default function AnalyticsPage({ stats }: { stats: Stats }) {
  const { t, lang } = useI18n();
  const fa = lang === 'fa';
  const nf = new Intl.NumberFormat(fa ? 'fa-IR' : 'en-US');

  const sessions = useStore('sessions');
  const lessons = useStore('lessons');
  const results = useStore('results');
  const mistakes = useStore('mistakes');
  const curriculum = useStore('curriculum');
  const docs = useStore('docs');
  const reports = useStore('reports');

  const [windowDays, setWindowDays] = useState<1 | 7 | 30>(7);
  const [savedMsg, setSavedMsg] = useState('');

  const report = computeActivityReport({
    sessions,
    lessons,
    results,
    mistakes,
    curriculum,
    docs,
    days: windowDays,
    referenceDate: today(),
  });

  const max = Math.max(1, ...stats.weekly.map((w) => w.minutes));
  const mt = Math.max(1, ...stats.mistakeTrend.map((w) => w.count));

  const K = ({ l, v }: { l: string; v: string }) => (
    <div className="kpi glass-in">
      <small>{l}</small>
      <b className="tabular">{v}</b>
    </div>
  );

  const saveReportSnapshot = async () => {
    await put('reports', {
      id: uid(),
      date: today(),
      windowDays,
      report,
    });
    setSavedMsg(fa ? 'گزارش واقعی ذخیره شد ✓' : 'Real-activity report saved ✓');
  };

  const exportReportMd = () => {
    const md = `# LUMI Academy Report (${report.fromDate} → ${report.toDate})
- Study Minutes: ${report.totalMinutes} min (${report.sessionsCount} sessions)
- Lessons Completed: ${report.lessonsCompletedCount}
- Quizzes Taken: ${report.quizzesCount} (Avg: ${report.quizAveragePct ?? 'N/A'}%)
- Flashcard Reviews: ${report.reviewsCount} (Retention: ${report.retentionPct ?? 'N/A'}%)
- Unresolved Mistakes: ${report.unresolvedMistakesCount}
- Requested Pending Topics: ${report.curriculumBreakdown.requested}
- Available Unread Sources: ${report.sourcesBreakdown.available}
`;
    download(`lumi-report-${today()}.md`, md, 'text/markdown');
  };

  return (
    <div>
      <div className="kpis">
        <K l={t('totalTime')} v={`${nf.format(Math.round(stats.totalMinutes / 6) / 10)} h`} />
        <K l={t('lessonsDone')} v={`${nf.format(stats.lessonsDone)}/${nf.format(stats.lessonsTotal)}`} />
        <K l={t('quizScore')} v={stats.quizAvg === null ? '—' : nf.format(stats.quizAvg) + '%'} />
        <K l={t('retention')} v={stats.retention === null ? '—' : nf.format(stats.retention) + '%'} />
        <K l={t('streak')} v={'🔥 ' + nf.format(stats.streak)} />
      </div>

      <h3>{fa ? 'گزارش واقعی فعالیت (روزانه / هفتگی / ماهانه)' : 'Real-Activity Report (Session / Weekly / Monthly)'}</h3>
      <div className="glass-in">
        <div className="row between" style={{ marginTop: 0 }}>
          <div className="row" style={{ margin: 0 }}>
            <button className={'chip' + (windowDays === 1 ? ' on' : '')} onClick={() => setWindowDays(1)}>
              {fa ? 'گزارش جلسه / امروز (۱ روز)' : 'Session / Today (1d)'}
            </button>
            <button className={'chip' + (windowDays === 7 ? ' on' : '')} onClick={() => setWindowDays(7)}>
              {fa ? 'گزارش هفتگی (۷ روز)' : 'Weekly (7d)'}
            </button>
            <button className={'chip' + (windowDays === 30 ? ' on' : '')} onClick={() => setWindowDays(30)}>
              {fa ? 'گزارش ماهانه (۳۰ روز)' : 'Monthly (30d)'}
            </button>
          </div>
          <div className="row" style={{ margin: 0 }}>
            <button className="btn sm primary" onClick={saveReportSnapshot}>
              <Save size={13} /> {fa ? 'ثبت گزارش' : 'Save Snapshot'}
            </button>
            <button className="btn sm" onClick={exportReportMd}>
              <FileDown size={13} /> Markdown
            </button>
          </div>
        </div>
        {savedMsg && <div className="note-box">{savedMsg}</div>}
        <div className="grid2" style={{ marginTop: 10 }}>
          <ul className="list" style={{ margin: 0 }}>
            <li><span>{fa ? 'دقایق مطالعه واقعی' : 'Actual Study Minutes'}</span><b className="tabular">{report.totalMinutes} {t('min')}</b></li>
            <li><span>{fa ? 'تعداد جلسات ثبت‌شده' : 'Sessions Logged'}</span><b className="tabular">{report.sessionsCount}</b></li>
            <li><span>{fa ? 'درس‌های تکمیل‌شده در بازه' : 'Lessons Completed'}</span><b className="tabular">{report.lessonsCompletedCount}</b></li>
            <li><span>{fa ? 'آزمون‌ها و میانگین واقعی' : 'Quizzes & Avg'}</span><b className="tabular">{report.quizzesCount} ({report.quizAveragePct ?? '—'}%)</b></li>
          </ul>
          <ul className="list" style={{ margin: 0 }}>
            <li><span>{fa ? 'مرور فلش‌کارت' : 'Card Reviews'}</span><b className="tabular">{report.reviewsCount} ({report.retentionPct ?? '—'}%)</b></li>
            <li><span>{fa ? 'مباحث درخواستی باقی‌مانده' : 'Requested Pending Topics'}</span><b className="tabular">{report.curriculumBreakdown.requested}</b></li>
            <li><span>{fa ? 'مباحث در حال یادگیری' : 'In-Progress Topics'}</span><b className="tabular">{report.curriculumBreakdown.in_progress + report.curriculumBreakdown.started}</b></li>
            <li><span>{fa ? 'منابع خوانده‌شده واقعی' : 'Sources Finished'}</span><b className="tabular">{report.sourcesBreakdown.finished + report.sourcesBreakdown.reviewed}</b></li>
          </ul>
        </div>
        <div className="muted sm" style={{ marginTop: 8 }}>
          {fa
            ? `تمام اعداد این گزارش مستقیماً از جلسات، نتایج آزمون و وضعیت واقعی ثبت‌شده بین ${report.fromDate} تا ${report.toDate} محاسبه شده‌اند (${reports.length} گزارش ذخیره‌شده).`
            : `Computed strictly from real logged records between ${report.fromDate} and ${report.toDate} (${reports.length} saved snapshots).`}
          {' · '}
          {STATUS_META.requested[lang]} / {READING_STATUS_META.available[lang]}
        </div>
      </div>

      <h3>{t('weekly')}</h3>
      <div className="chart">
        {stats.weekly.map((w) => (
          <div key={w.date} className="col">
            <i style={{ height: (w.minutes / max) * 100 + '%' }} title={w.minutes + ''} />
            <small>{new Date(w.date + 'T12:00:00').toLocaleDateString(fa ? 'fa-IR' : 'en-US', { weekday: 'narrow' })}</small>
          </div>
        ))}
      </div>

      <h3>{t('nav.library')} / {t('subject')}</h3>
      {SYSTEMS.map((s) => {
        const p = stats.perSystem[s.id] || { done: 0, total: 0, progress: 0 };
        return (
          <div key={s.id} className="prow">
            <span>{s[lang]}</span>
            <div className="bar"><i style={{ width: p.progress * 100 + '%', background: s.glow }} /></div>
            <small className="tabular">{p.done}/{p.total}</small>
          </div>
        );
      })}

      <h3>{t('weak')}</h3>
      {stats.weakTopics.length === 0 ? (
        <p className="muted">{t('empty')}</p>
      ) : (
        <ul className="list">
          {stats.weakTopics.map((w) => (
            <li key={w.key}><span>{w.key}</span><b>{w.count}</b></li>
          ))}
        </ul>
      )}

      <h3>{t('trend')}</h3>
      <div className="chart small">
        {stats.mistakeTrend.map((w) => (
          <div key={w.week} className="col">
            <i style={{ height: (w.count / mt) * 100 + '%' }} />
            <small>{w.week}</small>
          </div>
        ))}
      </div>

      <h3>{t('achievements')}</h3>
      <div className="row">
        {ACHIEVEMENT_IDS.map((a) => (
          <span key={a} className={'chip' + (stats.achievements.includes(a) ? ' on' : ' off')}>
            {stats.achievements.includes(a) ? '★' : '☆'} {t('ach.' + a)}
          </span>
        ))}
      </div>
    </div>
  );
}
