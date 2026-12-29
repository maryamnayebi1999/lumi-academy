import { useEffect, useMemo, useState } from 'react';
import {
  BookmarkCheck,
  BookOpen,
  CheckCircle2,
  Clapperboard,
  Clock,
  ExternalLink,
  FileJson,
  GitBranch,
  Globe,
  Play,
  RefreshCw,
  Sparkles,
} from 'lucide-react';
import { BookReader } from '../components/BookReader';
import { LessonAnnotator } from '../components/LessonAnnotator';
import { Markdown } from '../components/Markdown';
import { MindMapView } from '../components/MindMapView';
import { StoryCinemaPlayer } from '../components/StoryCinemaPlayer';
import { getDailyMasterLesson } from '../data/dailyUpdates';
import { sysById } from '../data/galaxy';
import { STATUS_META } from '../data/personalCurriculum';
import { markAccountDirty, put, uid, useStore } from '../db/db';
import { useI18n } from '../i18n';
import { addXP, openAIDock } from '../lib/aiBus';
import {
  buildOfflineDailyPackage,
  computeNextRevision,
  DailyLearningBundle,
} from '../lib/curriculumEngine';
import { go, usePref } from '../lib/hooks';
import { today } from '../lib/util';
import { apiFetchJson } from '../lib/apiClient';

function loadSavedDaily(dateStr: string): DailyLearningBundle | null {
  try {
    const raw = localStorage.getItem('lumi.daily.v1');
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed?.date === dateStr ? parsed : null;
  } catch {
    return null;
  }
}

export default function DailyLearningPage() {
  const { lang } = useI18n();
  const fa = lang === 'fa';
  const todayStr = today();

  const curriculum = useStore('curriculum');
  const mistakes = useStore('mistakes');
  const cards = useStore('cards');
  const sessions = useStore('sessions');

  const [budgetPref, setBudgetPref] = usePref('goal', '90');
  const budgetMin = Math.max(20, Math.min(360, Number(budgetPref) || 90));

  const [bundle, setBundle] = useState<DailyLearningBundle | null>(() => loadSavedDaily(todayStr));
  const [aiSources, setAiSources] = useState<Array<{ url: string; title?: string }>>([]);
  const [useWeb, setUseWeb] = useState(true);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [manualJson, setManualJson] = useState('');
  const [feedbackBlockId, setFeedbackBlockId] = useState<string | null>(null);
  const [confidence, setConfidence] = useState<1 | 2 | 3 | 4 | 5>(4);
  const [hadMistake, setHadMistake] = useState(false);

  // Featured Daily Master Lesson state
  const dailyMaster = useMemo(() => getDailyMasterLesson(todayStr), [todayStr]);
  const [masterMode, setMasterMode] = useState<'lesson' | 'mindmap' | 'cinema'>('lesson');
  const [openAsBook, setOpenAsBook] = useState(false);
  const [lessonSaved, setLessonSaved] = useState(false);
  const [liveMasterBusy, setLiveMasterBusy] = useState(false);
  const [liveMasterOverride, setLiveMasterOverride] = useState<{
    title: string;
    content: string;
    references: string[];
  } | null>(null);

  const localFallback = useMemo(
    () =>
      buildOfflineDailyPackage({
        curriculum,
        mistakes,
        cards,
        todayStr,
        budgetMin,
      }),
    [curriculum, mistakes, cards, todayStr, budgetMin]
  );

  const activeBundle = bundle || localFallback;

  useEffect(() => {
    if (bundle) {
      try {
        localStorage.setItem('lumi.daily.v1', JSON.stringify(bundle));
        markAccountDirty();
      } catch {
        /* ignore */
      }
    }
  }, [bundle]);

  const regenerateLocal = () => {
    const fresh = buildOfflineDailyPackage({
      curriculum,
      mistakes,
      cards,
      todayStr,
      budgetMin,
    });
    setBundle(fresh);
    setAiSources([]);
    setMsg(fa ? 'بسته تطبیقی امروز بر اساس سرفصل‌های باز و خطاها به‌روزرسانی شد.' : 'Adaptive offline plan updated.');
  };

  const generateWithAI = async () => {
    if (busy) return;
    setBusy(true);
    setMsg('');
    try {
      const pendingTopics = curriculum
        .filter((c: any) => c.status !== 'completed' && c.status !== 'mastered')
        .slice(0, 18)
        .map((c: any) => ({ system: c.system, title: fa ? c.titleFa : c.titleEn, status: c.status }));

      const weakAreas = mistakes
        .filter((m: any) => !m.resolved)
        .slice(0, 8)
        .map((m: any) => `${m.system}: ${m.question?.slice(0, 80)}`);

      const res = await apiFetchJson<any>(
        '/api/ai/daily-package',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ budgetMin, pendingTopics, weakAreas, useWebSearch: useWeb, lang }),
        },
        lang
      );
      if (!res.ok || !res.data) throw new Error(res.error || 'AI unavailable');
      const data = res.data;

      const blocks = (data.blocks || []).map((b: any, idx: number) => ({
        trackId: `ai-${idx}`,
        system: b.system || 'medicine',
        titleFa: b.titleFa || b.titleEn || 'مبحث پیشنهادی',
        titleEn: b.titleEn || b.titleFa || 'Suggested Topic',
        allocatedMin: Math.max(5, Number(b.allocatedMin) || 15),
        reasonFa: b.reasonFa || '',
        reasonEn: b.reasonEn || '',
        status: 'scheduled' as const,
        priorityScore: 90 - idx,
      }));

      setBundle({
        date: todayStr,
        budgetMin,
        sourceMode: 'ai-live',
        blocks: blocks.length ? blocks : localFallback.blocks,
        dueCardsCount: localFallback.dueCardsCount,
        unresolvedMistakesCount: localFallback.unresolvedMistakesCount,
        dueRevisionsCount: localFallback.dueRevisionsCount,
        scientificDiscoveryNote: data.scientificDiscoveryNote || '',
        completedBlockIds: [],
      });
      setAiSources(Array.isArray(data.sources) ? data.sources : []);
      setMsg(fa ? 'بسته هوشمند امروز با موفقیت ساخته شد ✓' : 'AI Daily Bundle ready ✓');
    } catch (err: any) {
      setBundle(localFallback);
      setMsg(
        (err?.message || 'AI unavailable') +
          (fa ? ' — بسته تطبیقی آفلاین فعال شد.' : ' — Offline adaptive engine used instead.')
      );
    } finally {
      setBusy(false);
    }
  };

  const refreshLiveDailyLesson = async () => {
    if (liveMasterBusy) return;
    setLiveMasterBusy(true);
    setMsg('');
    try {
      const res = await apiFetchJson<any>(
        '/api/ai/generate-lesson',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            topic: dailyMaster.titleEn,
            system: dailyMaster.system,
            level: 'intermediate',
            lang,
            useWebSearch: true,
          }),
        },
        lang
      );
      if (!res.ok || !res.data) throw new Error(res.error || (fa ? 'به‌روزرسانی زنده ناموفق بود.' : 'Live refresh failed.'));
      const data = res.data;
      const gen = data.lesson;
      const refs = Array.isArray(gen.references) ? gen.references : [];
      if (Array.isArray(data.sources)) {
        data.sources.slice(0, 4).forEach((s: any) => refs.push(`${s.title || s.url} — ${s.url}`));
      }
      setLiveMasterOverride({
        title: gen.title || dailyMaster.titleFa,
        content: gen.content || dailyMaster.contentFa,
        references: refs,
      });
      setMsg(fa ? 'درس امروز با جدیدترین شواهد زنده اینترنت به‌روزرسانی شد ✓' : 'Daily lesson refreshed from live web ✓');
    } catch (err: any) {
      setMsg(err?.message || (fa ? 'به‌روزرسانی زنده ناموفق بود.' : 'Live refresh failed.'));
    } finally {
      setLiveMasterBusy(false);
    }
  };

  const saveDailyMasterToLibrary = async () => {
    await put('lessons', {
      id: `${dailyMaster.id}-${todayStr}`,
      system: dailyMaster.system,
      sub: dailyMaster.sub,
      title: liveMasterOverride?.title || (fa ? dailyMaster.titleFa : dailyMaster.titleEn),
      description: fa ? dailyMaster.descriptionFa : dailyMaster.descriptionEn,
      difficulty: 'intermediate',
      durationMin: dailyMaster.durationMin,
      objectives: dailyMaster.objectivesFa,
      content: liveMasterOverride?.content || dailyMaster.contentFa,
      keyPoints: dailyMaster.keyPointsFa,
      references: liveMasterOverride?.references || dailyMaster.references,
      mindMap: dailyMaster.mindMap,
      slides: dailyMaster.slides,
      imageUrl: dailyMaster.imageUrl,
      done: false,
      created: todayStr,
      source: 'daily-engine',
    });
    addXP(20);
    setLessonSaved(true);
    setMsg(fa ? 'درس امروز در آکادمی و کتابخانه درس‌های شما ذخیره شد ✓' : 'Saved to your Lessons library ✓');
  };

  const importJsonPlan = () => {
    try {
      const cleaned = manualJson.trim().replace(/^```json\s*/i, '').replace(/^```\s*/i, '').replace(/\s*```$/, '');
      const parsed = JSON.parse(cleaned);
      const srcBlocks = parsed?.blocks || parsed?.data?.blocks;
      if (!Array.isArray(srcBlocks) || !srcBlocks.length) {
        setMsg(fa ? 'آرایه blocks در JSON یافت نشد.' : 'Missing blocks array in JSON.');
        return;
      }
      setBundle({
        date: todayStr,
        budgetMin,
        sourceMode: 'manual-json',
        blocks: srcBlocks.map((b: any, i: number) => ({
          trackId: `manual-${i}`,
          system: String(b.system || 'medicine'),
          titleFa: String(b.titleFa || b.title || 'مبحث'),
          titleEn: String(b.titleEn || b.title || 'Topic'),
          allocatedMin: Math.max(5, Number(b.allocatedMin || b.minutes) || 15),
          reasonFa: String(b.reasonFa || b.reason || 'ورود دستی JSON'),
          reasonEn: String(b.reasonEn || b.reason || 'Manual JSON import'),
          status: 'scheduled',
          priorityScore: 80,
        })),
        dueCardsCount: localFallback.dueCardsCount,
        unresolvedMistakesCount: localFallback.unresolvedMistakesCount,
        dueRevisionsCount: localFallback.dueRevisionsCount,
        scientificDiscoveryNote: parsed.scientificDiscoveryNote || '',
        completedBlockIds: [],
      });
      setManualJson('');
      setMsg(fa ? 'برنامه روزانه از JSON با موفقیت بارگذاری شد ✓' : 'Daily JSON imported ✓');
    } catch {
      setMsg(fa ? 'ساختار JSON معتبر نیست.' : 'Invalid JSON.');
    }
  };

  const completeBlock = async (block: DailyLearningBundle['blocks'][number]) => {
    await put('sessions', {
      id: uid(),
      date: todayStr,
      minutes: block.allocatedMin,
      system: block.system,
      kind: 'daily-engine',
      title: fa ? block.titleFa : block.titleEn,
    });
    if (block.topicId) {
      const existing = curriculum.find((c: any) => c.id === block.topicId);
      if (existing) {
        const rev = computeNextRevision({
          currentStep: existing.revisionStep ?? 0,
          confidence,
          hadRepeatedMistake: hadMistake,
          baseDate: todayStr,
        });
        await put('curriculum', {
          ...existing,
          status: rev.recommendedStatus,
          lastStudied: todayStr,
          nextReviewDate: rev.nextReviewDate,
          revisionStep: rev.nextStep,
          confidence,
        });
      }
    }
    addXP(25);
    setBundle({
      ...activeBundle,
      completedBlockIds: Array.from(new Set([...(activeBundle.completedBlockIds || []), block.trackId])),
    });
    setFeedbackBlockId(null);
    setHadMistake(false);
    setMsg(fa ? `جلسه «${block.titleFa}» با برنامه مرور هوشمند ثبت شد ✓` : 'Session & smart revision logged ✓');
  };

  const todayStudiedMin = sessions
    .filter((s: any) => s.date === todayStr)
    .reduce((acc: number, s: any) => acc + (Number(s.minutes) || 0), 0);

  const displayedTitle = liveMasterOverride?.title || (fa ? dailyMaster.titleFa : dailyMaster.titleEn);
  const displayedContent = liveMasterOverride?.content || dailyMaster.contentFa;
  const displayedRefs = liveMasterOverride?.references || dailyMaster.references;

  return (
    <div>
      {/* Clean Header Controls */}
      <div className="row between" style={{ marginTop: 0 }}>
        <div>
          <strong style={{ fontSize: 17, color: '#fff' }}>
            <Sparkles size={16} style={{ display: 'inline', verticalAlign: 'middle', marginInlineEnd: 6, color: 'var(--lav)' }} />
            {fa ? 'درس جامع شخصی‌سازی‌شده و برنامه روزانه امروز' : 'Today’s Complete Personalized Lesson & 7-Track Engine'}
          </strong>
          <div className="muted sm" style={{ marginTop: 2 }}>
            {todayStr} · {fa ? `بودجه ${budgetMin} دقیقه` : `${budgetMin} min budget`} · {fa ? `مطالعه ثبت‌شده: ${todayStudiedMin} دقیقه` : `${todayStudiedMin}m logged`}
          </div>
        </div>
        <div className="row" style={{ margin: 0 }}>
          <label style={{ margin: 0, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Clock size={14} />
            <select
              value={String(budgetMin)}
              onChange={(e) => setBudgetPref(e.target.value)}
              style={{ width: 'auto', padding: '5px 10px', fontSize: 13 }}
            >
              {[30, 45, 60, 90, 120, 150, 180].map((m) => (
                <option key={m} value={m}>{m} {fa ? 'دقیقه' : 'min'}</option>
              ))}
            </select>
          </label>
          <label className="chk" style={{ fontSize: 13 }}>
            <input type="checkbox" checked={useWeb} onChange={(e) => setUseWeb(e.target.checked)} />
            <Globe size={14} />
            <span>{fa ? 'وب زنده' : 'Live Web'}</span>
          </label>
          <button className="btn primary sm" disabled={busy} onClick={generateWithAI}>
            <Sparkles size={14} /> {busy ? (fa ? 'در حال طراحی...' : 'Building...') : (fa ? 'برنامه هوشمند AI' : 'AI Plan')}
          </button>
          <button className="btn sm" onClick={regenerateLocal}>
            <RefreshCw size={14} />
          </button>
        </div>
      </div>

      {/* KPI Strip — Clean Single-Surface Grid */}
      <div className="flash-stats" style={{ marginTop: 10 }}>
        <div>
          <small>{fa ? 'مطالعه امروز' : 'Logged Today'}</small>
          <b dir="ltr" style={{ display: 'inline-block' }}>{todayStudiedMin} / {budgetMin}m</b>
        </div>
        <div>
          <small>{fa ? 'کارت موعد مرور' : 'Due Cards'}</small>
          <b>{activeBundle.dueCardsCount}</b>
        </div>
        <div>
          <small>{fa ? 'مرور هوشمند باز' : 'Due Revisions'}</small>
          <b>{activeBundle.dueRevisionsCount}</b>
        </div>
        <div>
          <small>{fa ? 'خطاهای نیازمند اصلاح' : 'Open Mistakes'}</small>
          <b>{activeBundle.unresolvedMistakesCount}</b>
        </div>
      </div>

      {msg && <div className="note-box">{msg}</div>}

      {/* TODAY'S COMPLETE GLOBAL MASTER LESSON SHOWCASE */}
      <article className="daily-hero-card">
        <div className="daily-hero-media">
          <img src={dailyMaster.imageUrl} alt={displayedTitle} />
          <div className="cinema-scrim" />
          <div className="daily-hero-overlay">
            <span className="lesson-kicker">
              {fa ? dailyMaster.badgeFa : dailyMaster.badgeEn} · {dailyMaster.durationMin} {fa ? 'دقیقه' : 'min'}
            </span>
            <h2 dir="auto">{displayedTitle}</h2>
            <p className="sm" style={{ margin: 0, color: '#dfd7f7' }} dir="auto">
              {fa ? dailyMaster.descriptionFa : dailyMaster.descriptionEn}
            </p>
          </div>
        </div>

        <div className="daily-hero-body">
          <div className="row between" style={{ marginTop: 0 }}>
            <div className="row" style={{ margin: 0 }}>
              <button
                type="button"
                className={'chip' + (masterMode === 'lesson' ? ' on' : '')}
                onClick={() => setMasterMode('lesson')}
              >
                <BookOpen size={13} style={{ display: 'inline', verticalAlign: 'middle', marginInlineEnd: 4 }} />
                {fa ? 'درس کامل + نمودار و جدول' : 'Full Lesson & Charts'}
              </button>
              <button
                type="button"
                className={'chip' + (masterMode === 'mindmap' ? ' on' : '')}
                onClick={() => setMasterMode('mindmap')}
              >
                <GitBranch size={13} style={{ display: 'inline', verticalAlign: 'middle', marginInlineEnd: 4 }} />
                {fa ? 'مایندمپ گرافیکی' : 'Mind Map'}
              </button>
              <button
                type="button"
                className={'chip' + (masterMode === 'cinema' ? ' on' : '')}
                onClick={() => setMasterMode('cinema')}
              >
                <Clapperboard size={13} style={{ display: 'inline', verticalAlign: 'middle', marginInlineEnd: 4 }} />
                {fa ? 'حالت فیلم و داستان' : 'Story Cinema'}
              </button>
            </div>

            <div className="row" style={{ margin: 0 }}>
              <button
                type="button"
                className="btn sm"
                onClick={() => setOpenAsBook(true)}
              >
                <BookOpen size={13} /> {fa ? 'باز کردن کتاب تمام‌صفحه' : 'Open Full Book'}
              </button>
              <button
                type="button"
                className="btn sm"
                disabled={liveMasterBusy}
                onClick={refreshLiveDailyLesson}
              >
                <Globe size={13} /> {liveMasterBusy ? (fa ? 'در حال دریافت...' : 'Refreshing...') : (fa ? 'بروزرسانی زنده با AI + وب' : 'Live AI Refresh')}
              </button>
              <button
                type="button"
                className={'btn sm' + (lessonSaved ? ' primary' : '')}
                onClick={saveDailyMasterToLibrary}
              >
                <BookmarkCheck size={13} /> {lessonSaved ? (fa ? 'ذخیره شد ✓' : 'Saved ✓') : (fa ? 'ذخیره در درس‌ها' : 'Save Lesson')}
              </button>
              <button
                type="button"
                className="btn sm primary"
                onClick={() =>
                  openAIDock({
                    contextTitle: displayedTitle,
                    context: displayedContent.slice(0, 3000),
                    prompt: fa ? `بر اساس درس امروز («${displayedTitle}»)، ۳ سؤال بالینی چالشی و نکته کلیدی بساز.` : `Create 3 high-yield clinical questions from today's lesson.`,
                    system: dailyMaster.system,
                  })
                }
              >
                <Sparkles size={13} /> {fa ? 'پرسش از LUMI AI' : 'Ask AI'}
              </button>
            </div>
          </div>

          {openAsBook && (
            <BookReader
              lesson={{
                id: `${dailyMaster.id}-${todayStr}`,
                system: dailyMaster.system,
                sub: dailyMaster.sub,
                title: displayedTitle,
                description: fa ? dailyMaster.descriptionFa : dailyMaster.descriptionEn,
                difficulty: 'intermediate',
                durationMin: dailyMaster.durationMin,
                objectives: dailyMaster.objectivesFa,
                content: displayedContent,
                keyPoints: dailyMaster.keyPointsFa,
                references: displayedRefs,
                mindMap: dailyMaster.mindMap,
                slides: dailyMaster.slides,
                imageUrl: dailyMaster.imageUrl,
                done: false,
              }}
              onClose={() => setOpenAsBook(false)}
              onEdit={() => setOpenAsBook(false)}
              onOpenQuiz={() => {
                setOpenAsBook(false);
                go('quizzes');
              }}
              onRegenerateMindMap={async () => {}}
            />
          )}

          {masterMode === 'lesson' && (
            <div style={{ marginTop: 12 }}>
              <LessonAnnotator
                targetType="lesson"
                targetId={`${dailyMaster.id}-${todayStr}`}
                targetTitle={displayedTitle}
                system={dailyMaster.system}
              >
                {(highlights) => <Markdown text={displayedContent} highlights={highlights} />}
              </LessonAnnotator>

              {/* Interdisciplinary Micro-Bridge */}
              <div className="bilingual-split" style={{ marginTop: 14 }}>
                <div className="bilingual-pane">
                  <h4><span>English (B1–B2 Medical)</span></h4>
                  <p className="sm" dir="ltr" style={{ margin: 0 }}>{dailyMaster.englishB2Term}</p>
                </div>
                <div className="bilingual-pane">
                  <h4><span>Español Médico & Python Micro-Lab</span></h4>
                  <p className="sm" dir="auto" style={{ margin: '0 0 6px' }}>{dailyMaster.spanishMicroTip}</p>
                  <code className="mono sm" dir="ltr">{dailyMaster.pythonSnippet}</code>
                </div>
              </div>

              {displayedRefs.length > 0 && (
                <div className="muted sm" style={{ marginTop: 10 }}>
                  <b>{fa ? 'منابع علمی معتبر: ' : 'References: '}</b>
                  {displayedRefs.join(' · ')}
                </div>
              )}
            </div>
          )}

          {masterMode === 'mindmap' && (
            <div style={{ marginTop: 12 }}>
              <MindMapView data={dailyMaster.mindMap} system={dailyMaster.system} />
            </div>
          )}

          {masterMode === 'cinema' && (
            <div style={{ marginTop: 12 }}>
              <StoryCinemaPlayer
                title={displayedTitle}
                slides={dailyMaster.slides}
                fallbackImage={dailyMaster.imageUrl}
              />
            </div>
          )}
        </div>
      </article>

      {/* Scientific Web Note */}
      {(activeBundle.scientificDiscoveryNote || aiSources.length > 0) && (
        <div className="lumi-viz-card" style={{ marginTop: 0 }}>
          <div className="row between" style={{ marginTop: 0 }}>
            <b>{fa ? 'کشف علمی زنده امروز' : 'Live Scientific Discovery Note'}</b>
            <button className="btn sm" onClick={() => go('articles')}>
              {fa ? 'رفتن به مقاله دو‌زبانه امروز' : 'Open Bilingual Briefing'}
            </button>
          </div>
          {activeBundle.scientificDiscoveryNote && (
            <p dir="auto" className="sm" style={{ marginBottom: 6 }}>{activeBundle.scientificDiscoveryNote}</p>
          )}
          {aiSources.length > 0 && (
            <div className="ai-sources">
              {aiSources.map((s) => (
                <a key={s.url} href={s.url} target="_blank" rel="noopener noreferrer">
                  <ExternalLink size={12} /> {s.title || s.url}
                </a>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Clean Hairline 7-Track Adaptive Queue */}
      <h3 style={{ marginBottom: 4 }}>{fa ? 'صف یادگیری ۷‌مسیره امروز' : 'Today’s 7-Track Adaptive Queue'}</h3>
      <div className="daily-track-list">
        {activeBundle.blocks.map((b) => {
          const sys = sysById(b.system);
          const done = (activeBundle.completedBlockIds || []).includes(b.trackId);
          const stMeta = STATUS_META[b.status];
          return (
            <div key={b.trackId} className="daily-track-row">
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10, flex: '1 1 320px' }}>
                <span className="daily-track-dot" style={{ background: sys?.glow || 'var(--lav)' }} />
                <div>
                  <small style={{ color: sys?.glow || 'var(--lav)' }} className="tabular">
                    {sys ? sys[lang] : b.system} · {b.allocatedMin} {fa ? 'دقیقه' : 'min'} · {fa ? stMeta.fa : stMeta.en}
                  </small>
                  <div style={{ fontSize: 15.5, fontWeight: 600, color: '#fff' }} dir="auto">
                    {fa ? b.titleFa : b.titleEn}
                  </div>
                  <div className="muted sm" dir="auto">{fa ? b.reasonFa : b.reasonEn}</div>

                  {feedbackBlockId === b.trackId && (
                    <div className="row" style={{ marginTop: 10, paddingTop: 8, borderTop: '1px solid var(--line-soft)' }}>
                      <select
                        value={confidence}
                        onChange={(e) => setConfidence(Number(e.target.value) as 1 | 2 | 3 | 4 | 5)}
                        style={{ width: 'auto', fontSize: 13 }}
                      >
                        <option value={1}>1 — {fa ? 'نیازمند مرور فوری' : 'Needs urgent review'}</option>
                        <option value={2}>2 — {fa ? 'مرور فردا' : 'Review tomorrow'}</option>
                        <option value={3}>3 — {fa ? 'متوسط' : 'Moderate'}</option>
                        <option value={4}>4 — {fa ? 'خوب (بازه بعدی)' : 'Good'}</option>
                        <option value={5}>5 — {fa ? 'تسلط کامل' : 'Mastered'}</option>
                      </select>
                      <label className="chk sm">
                        <input
                          type="checkbox"
                          checked={hadMistake}
                          onChange={(e) => setHadMistake(e.target.checked)}
                        />
                        <span>{fa ? 'خطای تکراری داشتم' : 'Had mistake'}</span>
                      </label>
                      <button className="btn primary sm" onClick={() => completeBlock(b)}>
                        {fa ? 'تأیید ثبت' : 'Confirm'}
                      </button>
                    </div>
                  )}
                </div>
              </div>

              <div className="row" style={{ margin: 0 }}>
                <button
                  className="btn sm"
                  onClick={() => go(b.sub ? `subject/${b.system}/${b.sub}` : `planet/${b.system}`)}
                >
                  <Play size={13} /> {fa ? 'ورود به آکادمی' : 'Open'}
                </button>
                <button
                  className={'btn sm' + (done ? ' primary' : '')}
                  onClick={() => setFeedbackBlockId(feedbackBlockId === b.trackId ? null : b.trackId)}
                >
                  <CheckCircle2 size={13} /> {done ? (fa ? 'ثبت شد ✓' : 'Logged ✓') : (fa ? 'اتمام و زمان‌بندی' : 'Complete')}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      <details className="glass-in" style={{ marginTop: 18 }}>
        <summary>
          <FileJson size={14} style={{ display: 'inline', verticalAlign: 'middle', marginInlineEnd: 6 }} />
          {fa ? 'ورود دستی JSON برنامه روزانه (حالت پل ارتباطی خارجی)' : 'Manual JSON Import (External AI Bridge)'}
        </summary>
        <p className="muted sm">
          {fa
            ? 'فرمت: {"blocks":[{"system":"medicine","titleFa":"...","titleEn":"...","allocatedMin":20,"reasonFa":"..."}]}'
            : 'Shape: {"blocks":[{"system":"medicine","titleFa":"...","titleEn":"...","allocatedMin":20,"reasonFa":"..."}]}'}
        </p>
        <textarea
          dir="ltr"
          className="mono"
          rows={4}
          value={manualJson}
          onChange={(e) => setManualJson(e.target.value)}
          placeholder='{"scientificDiscoveryNote":"...","blocks":[{"system":"medicine","titleFa":"...","allocatedMin":25,"reasonFa":"..."}]}'
        />
        <div className="row">
          <button className="btn primary sm" onClick={importJsonPlan} disabled={!manualJson.trim()}>
            {fa ? 'بارگذاری بسته JSON' : 'Import JSON Plan'}
          </button>
        </div>
      </details>
    </div>
  );
}
