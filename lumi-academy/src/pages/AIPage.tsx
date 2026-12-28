import { useEffect, useState } from 'react';
import {
  ArrowUpRight,
  BookmarkPlus,
  Bot,
  CalendarPlus,
  CheckCircle2,
  ExternalLink,
  Globe,
  Layers,
  Search,
  Send,
  Sparkles,
  Zap,
} from 'lucide-react';
import { AIConnector } from '../ai/AIConnector';
import { AIResults } from '../components/AIResults';
import { Markdown } from '../components/Markdown';
import { put, uid } from '../db/db';
import { useI18n } from '../i18n';
import { createCardsFromTextOrImage, executeLumiAiAction } from '../lib/autoExecuteAi';
import { go } from '../lib/hooks';
import { askLumiSmart, LiveSource, runServerOrClientWebSearch } from '../lib/liveWeb';
import { today } from '../lib/util';

interface Msg {
  role: 'user' | 'assistant';
  text: string;
  sources?: LiveSource[];
  error?: boolean;
  mode?: string;
  savedNote?: boolean;
  addedTask?: boolean;
  cardsBuilt?: number;
  executedRoute?: string;
  executedLabel?: string;
  xpEarned?: number;
}

const SMART_COMMANDS = [
  { id: 'ask', fa: 'پاسخ و توضیح علمی', en: 'Smart Answer' },
  { id: 'lesson', fa: 'ساخت و ذخیره درس کامل', en: 'Auto-Create Lesson' },
  { id: 'flashcards', fa: 'ساخت ۸ فلش‌کارت در دک', en: 'Auto-Create 8 Cards' },
  { id: 'quiz', fa: 'ساخت آزمون عملی و تستی', en: 'Auto-Create Quiz' },
  { id: 'mindmap', fa: 'ساخت و ذخیره مایندمپ', en: 'Auto-Create Mind Map' },
  { id: 'studyplan', fa: 'افزودن خودکار به پلنر', en: 'Auto-Schedule Planner' },
] as const;

export default function AIPage() {
  const { lang, t } = useI18n();
  const fa = lang === 'fa';
  const [tab, setTab] = useState<'live' | 'external' | 'web' | 'results'>('live');
  const [actionMode, setActionMode] = useState<string>('ask');
  const [prompt, setPrompt] = useState('');
  const [useWeb, setUseWeb] = useState(true);
  const [busy, setBusy] = useState(false);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [health, setHealth] = useState<{ aiConfigured: boolean } | null>(null);

  // Direct Live Literature Search state
  const [webQuery, setWebQuery] = useState('');
  const [webBusy, setWebBusy] = useState(false);
  const [webSources, setWebSources] = useState<LiveSource[]>([]);

  useEffect(() => {
    fetch('/api/health')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => setHealth(d || { aiConfigured: false }))
      .catch(() => setHealth({ aiConfigured: false }));
  }, []);

  const ask = async (override?: string, forceAction?: string) => {
    const q = (override ?? prompt).trim();
    if (!q || busy) return;
    const chosenAction = forceAction || actionMode;
    const hist = msgs.slice(-6).map((m) => ({ role: m.role, text: m.text }));
    setMsgs((prev) => [...prev, { role: 'user', text: q }]);
    if (!override) setPrompt('');
    setBusy(true);

    // If user chose an executable action (lesson/flashcards/quiz/mindmap/studyplan), execute end-to-end autonomously!
    if (chosenAction !== 'ask') {
      const exec = await executeLumiAiAction({
        actionId: chosenAction,
        request: q,
        useWebSearch: useWeb,
        lang,
        history: hist,
      });
      setMsgs((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: exec.ok
            ? `### ✓ ${fa ? exec.destinationLabelFa : exec.destinationLabelEn}\n\n${exec.markdownPreview}`
            : exec.error || (fa ? 'خطا در اجرای خودکار' : 'Execution failed'),
          sources: exec.sources,
          error: !exec.ok,
          executedRoute: exec.ok ? exec.destinationRoute : undefined,
          executedLabel: exec.ok ? (fa ? exec.destinationLabelFa : exec.destinationLabelEn) : undefined,
          xpEarned: exec.xpEarned,
        },
      ]);
      setBusy(false);
      return;
    }

    const reply = await askLumiSmart({
      prompt: q,
      history: hist,
      useWebSearch: useWeb,
      lang,
    });
    setMsgs((prev) => [
      ...prev,
      {
        role: 'assistant',
        text: reply.text,
        sources: reply.sources,
        error: reply.mode === 'error',
        mode: reply.mode,
      },
    ]);
    setBusy(false);
  };

  const runDirectWebSearch = async (overrideQ?: string) => {
    const q = (overrideQ ?? webQuery).trim();
    if (!q || webBusy) return;
    setWebBusy(true);
    const res = await runServerOrClientWebSearch(q);
    setWebSources(res.sources);
    setWebBusy(false);
  };

  const saveAnswerAsNote = async (idx: number, m: Msg) => {
    const q = [...msgs].slice(0, idx).reverse().find((x) => x.role === 'user')?.text || 'LUMI AI Insight';
    const srcBlock = m.sources?.length
      ? `\n\n### منابع علمی\n${m.sources.map((s) => `- [${s.title}](${s.url})`).join('\n')}`
      : '';
    await put('notes', {
      id: uid(),
      kind: 'note',
      system: 'medicine',
      sub: 'ai-tutor',
      title: q.slice(0, 75),
      body: `${m.text}${srcBlock}`,
      date: today(),
    });
    setMsgs((prev) => prev.map((x, i) => (i === idx ? { ...x, savedNote: true } : x)));
  };

  const addAnswerToPlanner = async (idx: number, _m: Msg) => {
    const q = [...msgs].slice(0, idx).reverse().find((x) => x.role === 'user')?.text || 'مرور مبحث AI';
    await put('tasks', {
      id: uid(),
      date: today(),
      title: `${fa ? 'مرور:' : 'Review:'} ${q.slice(0, 56)}`,
      minutes: 25,
      system: 'medicine',
      priority: 'high',
      done: false,
    });
    setMsgs((prev) => prev.map((x, i) => (i === idx ? { ...x, addedTask: true } : x)));
  };

  const convertAnswerToFlashcards = async (idx: number, m: Msg) => {
    const q = [...msgs].slice(0, idx).reverse().find((x) => x.role === 'user')?.text || 'LUMI Study Topic';
    const res = await createCardsFromTextOrImage({
      topic: q.slice(0, 80),
      notes: m.text.slice(0, 4000),
      system: 'medicine',
      lang,
      fallbackCards: [{ front: q.slice(0, 120), back: m.text.slice(0, 320) }],
    });
    if (res.ok) {
      setMsgs((prev) => prev.map((x, i) => (i === idx ? { ...x, cardsBuilt: res.count } : x)));
    }
  };

  const starters = fa
    ? [
        'جدول مقایسه مدیریت سرپایی در برابر اورژانس دیابت بر اساس ADA 2025/2026 بساز',
        'پروتکل مدیریت انسداد عروقی ناشی از فیلر هیالورونیک اسید (ACE) را مرحله‌به‌مرحله بگو',
        'برای مقاله Scoping Review خطاهای مضر AI در توصیه پزشکی، استراتژی جستجوی PRISMA-ScR پیشنهاد بده',
        'نقشه راه گام‌به‌گام یادگیری پایتون و Pandas برای تحلیل داده‌های پزشکی از صفر',
      ]
    : [
        'Build a comparison table of outpatient vs emergency diabetes care (ADA 2025/2026)',
        'Step-by-step ACE protocol for hyaluronic acid filler vascular occlusion',
        'Suggest a PRISMA-ScR search strategy for harmful errors in AI medical advice',
        'Step-by-step Python & Pandas roadmap for medical data analysis from zero',
      ];

  return (
    <div>
      <div className="row between" style={{ marginTop: 0 }}>
        <div>
          <h2 className="serif" style={{ margin: 0 }}>
            LUMI AI — {fa ? 'دستیار اجراگر هوشمند و متصل به اینترنت' : 'Autonomous AI & Live Internet Hub'}
          </h2>
          <div className="muted sm" style={{ marginTop: 4 }}>
            {health?.aiConfigured
              ? fa
                ? 'اجرای مستقیم بدون کپی‌پست · تولید خودکار درس، فلش‌کارت، آزمون و مایندمپ + جستجوی زنده علمی'
                : 'Direct zero-copy execution · Auto-creates lessons, cards, quizzes & mind maps + live PubMed/Crossref'
              : fa
              ? 'جستجوی زنده علمی اینترنت فعال + تولید خودکار ابزارهای یادگیری'
              : 'Live Scientific Web + Automated Learning Tools Active'}
          </div>
        </div>
        <div className="row" style={{ margin: 0 }}>
          <button className="btn sm" onClick={() => go('daily')}>{fa ? 'درس امروز' : 'Daily'}</button>
          <button className="btn sm" onClick={() => go('images')}>{fa ? 'تصاویر آموزشی' : 'Visual Atlas'}</button>
          <button className="btn sm" onClick={() => go('planner')}>{fa ? 'پلنر' : 'Planner'}</button>
        </div>
      </div>

      {/* PROMINENT DUAL-MODE ARCHITECTURE SWITCHER */}
      <div className="ai-mode-grid">
        <button
          type="button"
          className={'ai-mode-btn' + (tab === 'live' ? ' on' : '')}
          onClick={() => setTab('live')}
        >
          <div className="row between" style={{ margin: 0, width: '100%' }}>
            <b style={{ fontSize: 15, display: 'flex', alignItems: 'center', gap: 7 }}>
              <Bot size={17} color="#67d8f0" />
              {fa ? 'حالت ۱: اجرای خودکار LUMI AI + اینترنت زنده' : 'Mode 1: Autonomous LUMI AI + Live Web'}
            </b>
            <span className="sm" style={{ color: '#5ce2c8' }}>{fa ? 'اجرای مستقیم' : 'Auto'}</span>
          </div>
          <span className="muted sm">
            {fa
              ? 'پاسخ یا دستور شما را می‌گیرد، در اینترنت جستجو می‌کند و مستقیماً درس، فلش‌کارت، آزمون، مایندمپ یا تسک پلنر می‌سازد'
              : 'Runs directly, fetches live PubMed/Crossref sources, and saves lessons, cards, quizzes & tasks automatically'}
          </span>
        </button>

        <button
          type="button"
          className={'ai-mode-btn' + (tab === 'external' ? ' on' : '')}
          onClick={() => setTab('external')}
        >
          <div className="row between" style={{ margin: 0, width: '100%' }}>
            <b style={{ fontSize: 15, display: 'flex', alignItems: 'center', gap: 7 }}>
              <Zap size={17} color="#ebaed8" />
              {fa ? 'حالت ۲: فرمان‌ساز تخصصی + پل هوش مصنوعی خارجی' : 'Mode 2: Command Builder + External AI Bridge'}
            </b>
            <span className="sm" style={{ color: '#ebaed8' }}>Auto / Bridge</span>
          </div>
          <span className="muted sm">
            {fa
              ? 'اجرای خودکار با انتخاب آکادمی و فایل‌های پیوست کتابخانه + خواندن خودکار کلیپ‌بورد در صورت استفاده از ChatGPT/Claude'
              : 'Subject-scoped autonomous execution + optional clipboard auto-import from ChatGPT/Claude/Perplexity'}
          </span>
        </button>
      </div>

      <div className="row" style={{ marginBottom: 10 }}>
        <button className={'chip' + (tab === 'web' ? ' on' : '')} onClick={() => setTab('web')}>
          <Search size={13} style={{ display: 'inline', verticalAlign: 'middle', marginInlineEnd: 4 }} />
          {fa ? 'جستجوی مستقیم مقالات علمی وب' : 'Direct Literature Search'}
        </button>
        <button className={'chip' + (tab === 'results' ? ' on' : '')} onClick={() => setTab('results')}>
          {t('savedResults')}
        </button>
      </div>

      {tab === 'live' && (
        <div className="ai-studio">
          <div className="row between">
            <label className="chk">
              <input type="checkbox" checked={useWeb} onChange={(e) => setUseWeb(e.target.checked)} />
              <Globe size={15} />
              <span>{fa ? 'جستجوی زنده مقالات و منابع وب (Europe PMC · Crossref · Wikipedia)' : 'Live Scientific Web Grounding'}</span>
            </label>
          </div>

          {/* 1-Click Executable Target Selector */}
          <div className="ai-command-bar glass-in">
            <div className="sm muted" style={{ marginBottom: 6 }}>
              {fa ? 'نتیجه درخواست به صورت خودکار چه کاری اجرا کند؟' : 'Choose what LUMI automatically executes & saves:'}
            </div>
            <div className="row" style={{ margin: 0 }}>
              {SMART_COMMANDS.map((cmd) => (
                <button
                  key={cmd.id}
                  type="button"
                  className={'chip' + (actionMode === cmd.id ? ' on' : '')}
                  onClick={() => setActionMode(cmd.id)}
                >
                  {fa ? cmd.fa : cmd.en}
                </button>
              ))}
            </div>
          </div>

          <div className="ai-studio-feed glass-in">
            {msgs.length === 0 && (
              <div>
                <p className="muted">
                  {fa
                    ? 'بر اساس پروفایل پزشک عمومی، سطح انگلیسی B1–B2 و هدف دکترای ۲۰۲۸ تنظیم شده است. یکی از عملیات بالا را انتخاب کن و موضوع را بفرست تا LUMI AI خودکار آن را بسازد و ذخیره کند.'
                    : 'Calibrated to your MD profile and 2028 PhD track. Pick a target mode above and submit—LUMI executes and saves it automatically.'}
                </p>
                <div className="ai-quick-list">
                  {starters.map((s) => (
                    <button key={s} className="ai-quick-btn" onClick={() => ask(s)}>{s}</button>
                  ))}
                </div>
              </div>
            )}
            {msgs.map((m, idx) => (
              <div key={idx} className={`ai-msg ${m.role}${m.error ? ' err' : ''}`} dir="auto">
                {m.role === 'assistant' ? <Markdown text={m.text} /> : <div>{m.text}</div>}

                {m.executedRoute && (
                  <div className="okbox row between" style={{ marginTop: 10, marginBottom: 4 }}>
                    <span className="sm">
                      <CheckCircle2 size={14} style={{ display: 'inline', verticalAlign: 'middle', marginInlineEnd: 5 }} />
                      {m.executedLabel} {m.xpEarned ? `(+${m.xpEarned} XP)` : ''}
                    </span>
                    <button type="button" className="btn sm primary" onClick={() => go(m.executedRoute!)}>
                      <ArrowUpRight size={13} /> {fa ? 'مشاهده و استفاده' : 'Open Now'}
                    </button>
                  </div>
                )}

                {m.sources && m.sources.length > 0 && (
                  <div className="ai-sources">
                    <small>{fa ? 'منابع واقعی استخراج‌شده از اینترنت:' : 'Verified Web Sources:'}</small>
                    {m.sources.map((s) => (
                      <a key={s.url} href={s.url} target="_blank" rel="noopener noreferrer">
                        <ExternalLink size={12} /> {s.title || s.url} {s.meta ? `(${s.meta})` : ''}
                      </a>
                    ))}
                  </div>
                )}

                {m.role === 'assistant' && !m.error && !m.executedRoute && (
                  <div className="row" style={{ marginTop: 8, marginBottom: 0 }}>
                    <button className="chip" onClick={() => saveAnswerAsNote(idx, m)} disabled={m.savedNote}>
                      <BookmarkPlus size={12} style={{ display: 'inline', verticalAlign: 'middle', marginInlineEnd: 4 }} />
                      {m.savedNote ? (fa ? 'ذخیره در یادداشت‌ها ✓' : 'Saved ✓') : fa ? 'ذخیره در یادداشت‌ها' : 'Save Note'}
                    </button>
                    <button className="chip" onClick={() => convertAnswerToFlashcards(idx, m)} disabled={!!m.cardsBuilt}>
                      <Layers size={12} style={{ display: 'inline', verticalAlign: 'middle', marginInlineEnd: 4 }} />
                      {m.cardsBuilt ? (fa ? `${m.cardsBuilt} فلش‌کارت ساخته شد ✓` : `${m.cardsBuilt} Cards Created ✓`) : fa ? 'ساخت فلش‌کارت خودکار ⚡' : 'Auto-Make Cards'}
                    </button>
                    <button className="chip" onClick={() => addAnswerToPlanner(idx, m)} disabled={m.addedTask}>
                      <CalendarPlus size={12} style={{ display: 'inline', verticalAlign: 'middle', marginInlineEnd: 4 }} />
                      {m.addedTask ? (fa ? 'به پلنر اضافه شد ✓' : 'Added to Planner ✓') : fa ? 'افزودن به پلنر امروز' : 'Add to Planner'}
                    </button>
                  </div>
                )}
              </div>
            ))}
            {busy && (
              <div className="ai-msg assistant muted">
                {actionMode === 'ask'
                  ? (fa ? 'در حال جستجوی زنده علمی و نگارش پاسخ...' : 'Searching live databases & composing reply...')
                  : (fa ? 'در حال اجرا، تولید محتوا و ذخیره خودکار در LUMI...' : 'Executing & saving directly into LUMI...')}
              </div>
            )}
          </div>

          <form
            className="row"
            onSubmit={(e) => {
              e.preventDefault();
              ask();
            }}
          >
            <input
              dir="auto"
              style={{ flex: 1 }}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder={
                actionMode === 'ask'
                  ? (fa ? 'سؤال بالینی، زیبایی، پژوهشی، پایتون یا زبان را بنویس...' : 'Ask anything...')
                  : (fa ? 'موضوع را بنویس تا خودکار ساخته و ذخیره شود...' : 'Enter topic to auto-create and save...')
              }
            />
            <button type="submit" className="btn primary" disabled={busy || !prompt.trim()}>
              {actionMode === 'ask' ? <Send size={15} /> : <Zap size={15} />}
              {actionMode === 'ask' ? (fa ? 'ارسال' : 'Send') : (fa ? 'اجرا و ذخیره' : 'Execute')}
            </button>
          </form>
        </div>
      )}

      {tab === 'external' && <AIConnector onResults={() => setTab('results')} />}

      {tab === 'web' && (
        <div className="lumi-viz-card">
          <h3 style={{ marginTop: 0 }}>{fa ? 'جستجوی زنده در پایگاه‌های علمی (Europe PMC · Crossref · Wikipedia)' : 'Live Scientific Literature Search'}</h3>
          <form
            className="row"
            onSubmit={(e) => {
              e.preventDefault();
              runDirectWebSearch();
            }}
          >
            <input
              dir="auto"
              style={{ flex: 1 }}
              value={webQuery}
              onChange={(e) => setWebQuery(e.target.value)}
              placeholder={fa ? 'مثلاً: mesenchymal stem cells skin regeneration OR LLM medical errors scoping review' : 'Search PubMed / Crossref / Wikipedia...'}
            />
            <button type="submit" className="btn primary" disabled={webBusy || !webQuery.trim()}>
              <Search size={15} /> {webBusy ? (fa ? 'در حال جستجو...' : 'Searching...') : fa ? 'جستجو' : 'Search'}
            </button>
          </form>
          <div className="row">
            {[
              'ADA diabetes standards care 2025',
              'hyaluronidase vascular occlusion filler',
              'AI medical advice errors scoping review',
              'mesenchymal stem cells wound healing collagen',
            ].map((q) => (
              <button key={q} className="chip" onClick={() => { setWebQuery(q); runDirectWebSearch(q); }}>
                {q}
              </button>
            ))}
          </div>
          {webSources.length === 0 && !webBusy && (
            <p className="muted sm">{fa ? 'عبارت علمی مورد نظر را جستجو کنید تا مقالات واقعی با لینک DOI و Europe PMC نمایش داده شوند.' : 'Search a scientific topic to fetch live papers and citations.'}</p>
          )}
          {webSources.map((s) => (
            <div key={s.url} className="daily-track-row">
              <div style={{ flex: 1 }}>
                <b dir="auto">{s.title}</b>
                {s.meta && <div className="muted sm" style={{ marginTop: 4 }}>{s.meta}</div>}
                {s.snippet && <p dir="auto" className="sm" style={{ marginBottom: 0 }}>{s.snippet}...</p>}
              </div>
              <a className="btn sm" href={s.url} target="_blank" rel="noopener noreferrer">
                <ExternalLink size={13} /> {fa ? 'مشاهده منبع' : 'Open'}
              </a>
            </div>
          ))}
        </div>
      )}

      {tab === 'results' && <AIResults />}
    </div>
  );
}
