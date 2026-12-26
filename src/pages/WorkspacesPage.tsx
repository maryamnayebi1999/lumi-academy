import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  Compass,
  GitBranch,
  Link2,
  Sparkles,
  Stethoscope,
} from 'lucide-react';
import { ALL_SECTIONS, normalizeSystemId, sysById, SYSTEMS } from '../data/galaxy';
import {
  CurriculumTopic,
  READING_STATUS_META,
  STATUS_META,
  TopicStatus,
} from '../data/personalCurriculum';
import { put, uid, useStore } from '../db/db';
import { useI18n } from '../i18n';
import { openAIDock } from '../lib/aiBus';
import {
  auditHistoryIntegrity,
  computeNextRevision,
  REVISION_INTERVALS_DAYS,
} from '../lib/curriculumEngine';
import { go } from '../lib/hooks';
import { newSM2 } from '../lib/sm2';
import { today } from '../lib/util';
import { GameArcade } from '../components/GameArcade';
import { MindMapView } from '../components/MindMapView';

export function CommandHubPage() {
  const { lang } = useI18n();
  const fa = lang === 'fa';
  const curriculum = useStore('curriculum');
  const docs = useStore('docs');
  const mistakes = useStore('mistakes');
  const cards = useStore('cards');
  const [group, setGroup] = useState<string>('all');

  const todayStr = today();
  const audit = auditHistoryIntegrity(curriculum, docs);
  const dueCards = cards.filter((c: any) => c.due <= todayStr).length;
  const openMistakes = mistakes.filter((m: any) => !m.resolved).length;

  const groups = [
    { id: 'all', fa: 'همه ۲۳ بخش', en: 'All 23 Sections' },
    { id: 'core', fa: 'هسته و روزانه', en: 'Profile & Daily' },
    { id: 'academies', fa: '۸ آکادمی تخصصی', en: '8 Academies' },
    { id: 'research', fa: 'پژوهش و منابع', en: 'Research & Sources' },
    { id: 'practice', fa: 'تمرین، کیس و مرور', en: 'Practice & Revision' },
    { id: 'intelligence', fa: 'تحلیل و حافظه', en: 'Analytics & History' },
  ];

  const list = ALL_SECTIONS.filter((s) => group === 'all' || s.group === group);

  return (
    <div>
      <div className="kpis" style={{ marginBottom: 14 }}>
        <div className="kpi glass-in">
          <small>{fa ? 'درخواستی (تکمیل‌نشده)' : 'Requested (Pending)'}</small>
          <b className="tabular">{audit.requestedTopicsCount}</b>
        </div>
        <div className="kpi glass-in">
          <small>{fa ? 'منابع در دسترس' : 'Available Sources'}</small>
          <b className="tabular">{audit.availableSourcesCount}</b>
        </div>
        <div className="kpi glass-in">
          <small>{fa ? 'فلش‌کارت موعد مرور' : 'Due Flashcards'}</small>
          <b className="tabular">{dueCards}</b>
        </div>
        <div className="kpi glass-in">
          <small>{fa ? 'خطاهای حل‌نشده' : 'Open Mistakes'}</small>
          <b className="tabular">{openMistakes}</b>
        </div>
      </div>

      <div className="tabs">
        {groups.map((g) => (
          <button key={g.id} className={'chip' + (group === g.id ? ' on' : '')} onClick={() => setGroup(g.id)}>
            {fa ? g.fa : g.en}
          </button>
        ))}
      </div>

      <div className="lib-grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))' }}>
        {list.map((sec) => (
          <button key={sec.id} className="lib-card" onClick={() => go(sec.route)}>
            <span className="kind">{sec.group.toUpperCase()}</span>
            <b dir="auto">{fa ? sec.fa : sec.en}</b>
            <small className="muted" dir="auto">{fa ? sec.descFa : sec.descEn}</small>
          </button>
        ))}
      </div>
    </div>
  );
}

export function HistoryPage() {
  const { lang } = useI18n();
  const fa = lang === 'fa';
  const curriculum = useStore('curriculum') as CurriculumTopic[];
  const docs = useStore('docs');
  const [sysFilter, setSysFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  const audit = useMemo(() => auditHistoryIntegrity(curriculum, docs), [curriculum, docs]);

  const filtered = useMemo(
    () =>
      curriculum.filter(
        (c) => (!sysFilter || c.system === sysFilter) && (!statusFilter || c.status === statusFilter)
      ),
    [curriculum, sysFilter, statusFilter]
  );

  const byId = useMemo(() => {
    const m = new Map<string, CurriculumTopic>();
    curriculum.forEach((c) => m.set(c.id, c));
    return m;
  }, [curriculum]);

  const updateStatus = async (item: CurriculumTopic, nextStatus: TopicStatus) => {
    const rev =
      nextStatus === 'completed' || nextStatus === 'mastered'
        ? computeNextRevision({ currentStep: item.revisionStep ?? 0, confidence: 4, baseDate: today() })
        : null;
    await put('curriculum', {
      ...item,
      status: nextStatus,
      lastStudied: nextStatus === 'requested' || nextStatus === 'interested' ? item.lastStudied : today(),
      nextReviewDate: rev ? rev.nextReviewDate : item.nextReviewDate,
      revisionStep: rev ? rev.nextStep : item.revisionStep,
    });
  };

  return (
    <div>
      <div className="glass-in">
        <h3 style={{ marginTop: 0 }}>
          <Compass size={16} style={{ display: 'inline', verticalAlign: 'middle', marginInlineEnd: 6 }} />
          {fa ? 'ممیزی صادقانه حافظه و تاریخچه یادگیری' : 'Honest Learning Memory & Integrity Audit'}
        </h3>
        <div className="kpis">
          <div className="kpi glass-in">
            <small>{fa ? 'درخواستی‌های تاریخی' : 'Historical Requests'}</small>
            <b className="tabular">{audit.requestedTopicsCount}</b>
          </div>
          <div className="kpi glass-in">
            <small>{fa ? 'درخواستی تکمیل‌فرض‌شده (جعلی)' : 'Falsely Auto-Completed'}</small>
            <b className="tabular ok">{audit.falselyCompletedRequests}</b>
          </div>
          <div className="kpi glass-in">
            <small>{fa ? 'منابع در دسترس' : 'Available Sources'}</small>
            <b className="tabular">{audit.availableSourcesCount}</b>
          </div>
          <div className="kpi glass-in">
            <small>{fa ? 'منابع خوانده‌شده‌فرض‌شده' : 'Falsely Marked Read'}</small>
            <b className="tabular ok">{audit.falselyFinishedSources}</b>
          </div>
        </div>
        <p className="muted sm" style={{ marginBottom: 0 }}>
          {fa
            ? 'تمام مباحث بالینی درخواستی با وضعیت «درخواستی / در لیست یادگیری» و آموزش‌های زیبایی قبلی با وضعیت «در حال یادگیری» ثبت شده‌اند تا هیچ پیشرفت ساختگی گزارش نشود.'
            : 'All requested clinical topics start as Requested and prior aesthetic trainings as In Progress — zero fabricated completion.'}
        </p>
      </div>

      <div className="row">
        <button className={'chip' + (!sysFilter ? ' on' : '')} onClick={() => setSysFilter('')}>{fa ? 'همه آکادمی‌ها' : 'All Academies'}</button>
        {SYSTEMS.map((s) => (
          <button key={s.id} className={'chip' + (sysFilter === s.id ? ' on' : '')} onClick={() => setSysFilter(s.id)}>
            {s[lang]}
          </button>
        ))}
      </div>

      <div className="row">
        <button className={'chip' + (!statusFilter ? ' on' : '')} onClick={() => setStatusFilter('')}>{fa ? 'همه وضعیت‌ها' : 'All Statuses'}</button>
        {(Object.keys(STATUS_META) as TopicStatus[]).map((st) => (
          <button key={st} className={'chip' + (statusFilter === st ? ' on' : '')} onClick={() => setStatusFilter(st)}>
            {fa ? STATUS_META[st].fa : STATUS_META[st].en}
          </button>
        ))}
      </div>

      {filtered.map((c) => {
        const sys = sysById(c.system);
        const stMeta = STATUS_META[c.status];
        return (
          <div key={c.id} className="card-in">
            <div className="row between" style={{ marginTop: 0 }}>
              <div>
                <small style={{ color: stMeta.color }}>
                  {sys ? sys[lang] : c.system} · {fa ? stMeta.fa : stMeta.en}
                  {c.isHistoricalRequest ? (fa ? ' · درخواست قبلی' : ' · Historical request') : ''}
                </small>
                <div style={{ fontWeight: 600 }} dir="auto">{fa ? c.titleFa : c.titleEn}</div>
                <div className="muted sm" dir="auto">{c.notes}</div>
              </div>
              <div className="row" style={{ margin: 0 }}>
                <select
                  aria-label={`Status for ${c.titleEn}`}
                  value={c.status}
                  onChange={(e) => updateStatus(c, e.target.value as TopicStatus)}
                  style={{ width: 'auto', fontSize: 13, padding: '6px 8px' }}
                >
                  {(Object.keys(STATUS_META) as TopicStatus[]).map((st) => (
                    <option key={st} value={st}>{fa ? STATUS_META[st].fa : STATUS_META[st].en}</option>
                  ))}
                </select>
                <button className="btn sm" onClick={() => go(`subject/${c.system}/${c.sub}`)}>
                  {fa ? 'باز کردن' : 'Open'}
                </button>
              </div>
            </div>

            {c.connections?.length > 0 && (
              <div className="row" style={{ marginBottom: 0 }}>
                <small className="muted"><Link2 size={12} style={{ display: 'inline', verticalAlign: 'middle' }} /> {fa ? 'اتصالات بین‌رشته‌ای:' : 'Linked:'}</small>
                {c.connections.map((cid) => {
                  const target = byId.get(cid);
                  if (!target) return null;
                  return (
                    <button key={cid} className="chip" onClick={() => go(`subject/${target.system}/${target.sub}`)}>
                      {fa ? target.titleFa.slice(0, 34) : target.titleEn.slice(0, 34)}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        );
      })}

      <h3>{fa ? 'وضعیت منابع و کتاب‌های کتابخانه' : 'Sources Reading Status'}</h3>
      <ul className="list">
        {docs.map((d: any) => {
          const st = READING_STATUS_META[(d.readingStatus || 'available') as keyof typeof READING_STATUS_META];
          return (
            <li key={d.id}>
              <span dir="auto">{d.title}</span>
              <small style={{ color: st?.color }}>{fa ? st?.fa : st?.en}</small>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export function MistakesPage() {
  const { lang } = useI18n();
  const fa = lang === 'fa';
  const mistakes = useStore('mistakes');
  const [filterSys, setFilterSys] = useState('');
  const [showResolved, setShowResolved] = useState(false);

  const list = mistakes.filter(
    (m: any) =>
      (showResolved ? m.resolved : !m.resolved) &&
      (!filterSys || normalizeSystemId(m.system) === filterSys)
  );

  const convertToCard = async (m: any) => {
    await put('cards', {
      id: uid(),
      system: normalizeSystemId(m.system),
      sub: m.sub || '',
      front: m.question,
      back: m.rootCause || m.explanation || (fa ? 'مرور نکته خطای آزمون' : 'Review missed exam concept'),
      tag: 'Mistake Notebook',
      ...newSM2(),
      created: today(),
    });
    await put('mistakes', { ...m, cardCreated: true });
  };

  return (
    <div>
      <div className="glass-in row between" style={{ marginTop: 0 }}>
        <div>
          <strong>
            <AlertTriangle size={16} style={{ display: 'inline', verticalAlign: 'middle', marginInlineEnd: 6, color: '#ff9db1' }} />
            {fa ? 'دفتر خطاها و تحلیل نقاط ضعف' : 'Mistake Notebook & Root-Cause Remediation'}
          </strong>
          <div className="muted sm">
            {fa
              ? 'اشتباهات آزمون‌ها اینجا ذخیره می‌شوند تا با تحلیل ریشه‌ای و فلش‌کارت برطرف شوند.'
              : 'Track missed questions, diagnose root causes, and convert gaps into targeted flashcards.'}
          </div>
        </div>
        <button
          className="btn primary sm"
          disabled={!list.length}
          onClick={() =>
            openAIDock({
              contextTitle: fa ? 'تحلیل ریشه‌ای دفتر خطاها' : 'Mistake Root-Cause Analysis',
              context: list.slice(0, 15).map((m: any, i: number) => `${i + 1}. [${m.system}] ${m.question}`).join('\n'),
              prompt: fa
                ? 'برای این خطاها علت ریشه‌ای سوءتفاهم مفهومی، جدول خلاصه مقایسه و ۳ نکته طلایی مرور بنویس.'
                : 'Diagnose root conceptual gaps behind these mistakes and provide a targeted comparison table.',
              autoSend: true,
            })
          }
        >
          <Sparkles size={14} /> {fa ? 'تحلیل ریشه‌ای با AI' : 'Root-Cause AI'}
        </button>
      </div>

      <div className="row">
        <button className={'chip' + (!showResolved ? ' on' : '')} onClick={() => setShowResolved(false)}>
          {fa ? 'خطاهای باز' : 'Open'} ({mistakes.filter((m: any) => !m.resolved).length})
        </button>
        <button className={'chip' + (showResolved ? ' on' : '')} onClick={() => setShowResolved(true)}>
          {fa ? 'برطرف‌شده' : 'Resolved'} ({mistakes.filter((m: any) => m.resolved).length})
        </button>
        {SYSTEMS.map((s) => (
          <button key={s.id} className={'chip' + (filterSys === s.id ? ' on' : '')} onClick={() => setFilterSys(filterSys === s.id ? '' : s.id)}>
            {s[lang]}
          </button>
        ))}
      </div>

      {list.length === 0 ? (
        <p className="muted">{fa ? 'موردی در این بخش ثبت نشده است.' : 'No mistakes in this view.'}</p>
      ) : (
        list.map((m: any) => (
          <div key={m.id} className="card-in">
            <div className="row between" style={{ marginTop: 0 }}>
              <small className="muted">{sysById(normalizeSystemId(m.system))?.[lang]} · {m.date}</small>
              <div className="row" style={{ margin: 0 }}>
                <button className="btn sm" onClick={() => convertToCard(m)} disabled={m.cardCreated}>
                  {m.cardCreated ? (fa ? 'کارت ساخته شد ✓' : 'Card Created ✓') : (fa ? 'تبدیل به فلش‌کارت' : 'Make Card')}
                </button>
                <button className="btn sm primary" onClick={() => put('mistakes', { ...m, resolved: !m.resolved })}>
                  <CheckCircle2 size={13} /> {m.resolved ? (fa ? 'بازگشایی' : 'Reopen') : (fa ? 'رفع شد' : 'Resolve')}
                </button>
              </div>
            </div>
            <div style={{ fontWeight: 600, marginTop: 4 }} dir="auto">{m.question}</div>
            <label style={{ marginTop: 8 }}>
              <span className="sm muted">{fa ? 'یادداشت علت خطا / نکته تصحیح:' : 'Root cause / correction note:'}</span>
              <input
                dir="auto"
                defaultValue={m.rootCause || ''}
                onBlur={(e) => put('mistakes', { ...m, rootCause: e.target.value })}
                placeholder={fa ? 'مثلاً: اشتباه گرفتن دوز اولیه یا تداخل دارو...' : 'Why did this mistake happen?'}
              />
            </label>
          </div>
        ))
      )}
    </div>
  );
}

export function RevisionPage() {
  const { lang } = useI18n();
  const fa = lang === 'fa';
  const curriculum = useStore('curriculum') as CurriculumTopic[];
  const cards = useStore('cards');
  const todayStr = today();

  const dueTopics = curriculum.filter(
    (c) =>
      c.status === 'needs_review' ||
      (c.nextReviewDate && c.nextReviewDate <= todayStr) ||
      c.status === 'in_progress'
  );
  const dueCardsCount = cards.filter((c: any) => c.due <= todayStr).length;

  const rateTopic = async (item: CurriculumTopic, confidence: 1 | 2 | 3 | 4 | 5, repeatedMistake = false) => {
    const res = computeNextRevision({
      currentStep: item.revisionStep ?? 0,
      confidence,
      hadRepeatedMistake: repeatedMistake,
      baseDate: todayStr,
    });
    await put('curriculum', {
      ...item,
      status: res.recommendedStatus,
      lastStudied: todayStr,
      nextReviewDate: res.nextReviewDate,
      revisionStep: res.nextStep,
      confidence,
    });
  };

  return (
    <div>
      <div className="glass-in">
        <h3 style={{ marginTop: 0 }}>
          <CalendarClock size={16} style={{ display: 'inline', verticalAlign: 'middle', marginInlineEnd: 6 }} />
          {fa ? 'مرور هوشمند تطبیقی (روز ۱، ۳، ۷، ۱۴، ۳۰، ۶۰)' : 'Smart Revision Schedule (Days 1, 3, 7, 14, 30, 60)'}
        </h3>
        <div className="row">
          {REVISION_INTERVALS_DAYS.map((d, idx) => (
            <span key={d} className="chip on">
              {fa ? `گام ${idx + 1}: روز ${d}` : `Step ${idx + 1}: Day ${d}`}
            </span>
          ))}
        </div>
        <div className="row between" style={{ marginBottom: 0 }}>
          <span className="muted sm">
            {fa
              ? `${dueCardsCount} فلش‌کارت SM-2 و ${dueTopics.length} سرفصل آماده مرور هستند.`
              : `${dueCardsCount} SM-2 flashcards and ${dueTopics.length} topics ready for revision.`}
          </span>
          <button className="btn sm primary" onClick={() => go('flashcards')}>
            {fa ? 'مرور فلش‌کارت‌های امروز' : 'Review Due Flashcards'}
          </button>
        </div>
      </div>

      <h3>{fa ? 'سرفصل‌های آماده مرور و تثبیت' : 'Topics Ready for Smart Revision'}</h3>
      {dueTopics.map((item) => {
        const sys = sysById(item.system);
        const step = item.revisionStep ?? 0;
        const interval = REVISION_INTERVALS_DAYS[Math.min(step, REVISION_INTERVALS_DAYS.length - 1)];
        return (
          <div key={item.id} className="card-in">
            <div className="row between" style={{ marginTop: 0 }}>
              <div>
                <small style={{ color: sys?.glow }}>
                  {sys?.[lang]} · {fa ? `گام مرور: روز ${interval}` : `Interval: Day ${interval}`}
                  {item.nextReviewDate ? ` · ${fa ? 'موعد:' : 'Due:'} ${item.nextReviewDate}` : ''}
                </small>
                <div style={{ fontWeight: 600 }} dir="auto">{fa ? item.titleFa : item.titleEn}</div>
              </div>
              <div className="row" style={{ margin: 0 }}>
                <button className="btn sm" onClick={() => rateTopic(item, 2, true)}>
                  {fa ? 'سخت / تکرار روز ۱' : 'Hard (Day 1)'}
                </button>
                <button className="btn sm" onClick={() => rateTopic(item, 3)}>
                  {fa ? 'متوسط' : 'Hold'}
                </button>
                <button className="btn sm primary" onClick={() => rateTopic(item, 5)}>
                  {fa ? 'تسلط · بازه بعد' : 'Mastered · Advance'}
                </button>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function CaseSimulatorPage() {
  const { lang } = useI18n();
  const fa = lang === 'fa';
  const cards = useStore('cards');
  const [sys, setSys] = useState<'medicine' | 'aesthetic'>('medicine');

  return (
    <div>
      <div className="glass-in row between" style={{ marginTop: 0 }}>
        <div>
          <strong>
            <Stethoscope size={16} style={{ display: 'inline', verticalAlign: 'middle', marginInlineEnd: 6 }} />
            {fa ? 'شبیه‌ساز کیس‌های بالینی و زیبایی' : 'Clinical & Aesthetic Case Simulator'}
          </strong>
          <div className="muted sm">
            {fa
              ? 'سناریوهای تعاملی تصمیم‌گیری اورژانس، سرپایی و مدیریت عوارض زیبایی.'
              : 'Interactive stepwise clinical & aesthetic emergency decision quests.'}
          </div>
        </div>
        <div className="row" style={{ margin: 0 }}>
          <button className={'chip' + (sys === 'medicine' ? ' on' : '')} onClick={() => setSys('medicine')}>
            {fa ? 'کیس‌های پزشکی' : 'Medical Cases'}
          </button>
          <button className={'chip' + (sys === 'aesthetic' ? ' on' : '')} onClick={() => setSys('aesthetic')}>
            {fa ? 'عوارض زیبایی' : 'Aesthetic Emergencies'}
          </button>
          <button className="btn sm" onClick={() => go('quizzes')}>
            {fa ? 'آزمون عملی OSCE' : 'OSCE Exams'}
          </button>
        </div>
      </div>

      <GameArcade cards={cards} system={sys} />
    </div>
  );
}

export function MindMapsAtlasPage() {
  const { lang } = useI18n();
  const fa = lang === 'fa';
  const lessons = useStore('lessons');
  const maps = lessons.filter((l: any) => l.mindMap);
  const [selectedId, setSelectedId] = useState<string>(maps[0]?.id || '');
  const active = maps.find((m: any) => m.id === selectedId) || maps[0];

  return (
    <div>
      <div className="glass-in row between" style={{ marginTop: 0 }}>
        <strong>
          <GitBranch size={16} style={{ display: 'inline', verticalAlign: 'middle', marginInlineEnd: 6 }} />
          {fa ? 'اطلس مایندمپ‌های گرافیکی سراسر آکادمی' : 'Academy Graphical Mind Maps Atlas'}
        </strong>
        <span className="muted sm">{maps.length} {fa ? 'مایندمپ فعال' : 'active mind maps'}</span>
      </div>

      <div className="row">
        {maps.map((m: any) => (
          <button key={m.id} className={'chip' + (active?.id === m.id ? ' on' : '')} onClick={() => setSelectedId(m.id)}>
            {m.title.slice(0, 36)}
          </button>
        ))}
      </div>

      {active ? (
        <MindMapView
          data={active.mindMap}
          system={active.system}
          onChange={(nextTree) => put('lessons', { ...active, mindMap: nextTree })}
        />
      ) : (
        <p className="muted">{fa ? 'مایندمپی یافت نشد.' : 'No mind maps available.'}</p>
      )}
    </div>
  );
}
