import { useState } from 'react';
import { ExternalLink, Globe, Send, Sparkles } from 'lucide-react';
import { AIConnector } from '../ai/AIConnector';
import { AIResults } from '../components/AIResults';
import { Markdown } from '../components/Markdown';
import { useI18n } from '../i18n';
import { go } from '../lib/hooks';

interface Msg {
  role: 'user' | 'assistant';
  text: string;
  sources?: Array<{ url: string; title?: string }>;
  error?: boolean;
}

export default function AIPage() {
  const { lang, t } = useI18n();
  const fa = lang === 'fa';
  const [tab, setTab] = useState<'live' | 'manual' | 'results'>('live');
  const [prompt, setPrompt] = useState('');
  const [useWeb, setUseWeb] = useState(true);
  const [busy, setBusy] = useState(false);
  const [msgs, setMsgs] = useState<Msg[]>([]);

  const ask = async (override?: string) => {
    const q = (override ?? prompt).trim();
    if (!q || busy) return;
    setMsgs((prev) => [...prev, { role: 'user', text: q }]);
    if (!override) setPrompt('');
    setBusy(true);
    try {
      const resp = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: q,
          history: msgs.slice(-6).map((m) => ({ role: m.role, text: m.text })),
          useWebSearch: useWeb,
          lang,
        }),
      });
      const data = await resp.json().catch(() => ({}));
      if (!resp.ok) throw new Error(data?.error || `HTTP ${resp.status}`);
      setMsgs((prev) => [
        ...prev,
        { role: 'assistant', text: data.text || '', sources: data.sources || [] },
      ]);
    } catch (err: any) {
      setMsgs((prev) => [
        ...prev,
        { role: 'assistant', text: err?.message || 'Error contacting AI server.', error: true },
      ]);
    } finally {
      setBusy(false);
    }
  };

  const starters = fa
    ? [
        'تفاوت STEMI و NSTEMI را در یک جدول دقیق مقایسه کن',
        'آخرین راهنمای ۲۰۲۴–۲۰۲۶ برای مدیریت انسداد عروقی ناشی از فیلر را از اینترنت جستجو کن',
        'برنامه مطالعه‌ی ۲ هفته‌ای برای تسلط به React و TypeScript بساز',
      ]
    : [
        'Compare STEMI vs NSTEMI in a clear clinical table',
        'Search the web for the latest vascular occlusion management guidelines',
        'Build a 2-week mastery roadmap for React and TypeScript',
      ];

  return (
    <div>
      <h2 className="serif" style={{ marginTop: 0 }}>
        LUMI AI — {fa ? 'مغز متفکر و جستجوگر زنده آکادمی' : 'Live Tutor & Web Research Studio'}
      </h2>
      <div className="tabs">
        <button className={'chip' + (tab === 'live' ? ' on' : '')} onClick={() => setTab('live')}>
          <Sparkles size={13} style={{ display: 'inline', verticalAlign: 'middle', marginInlineEnd: 4 }} />
          {fa ? 'چت زنده AI + اینترنت' : 'Live AI + Web'}
        </button>
        <button className={'chip' + (tab === 'manual' ? ' on' : '')} onClick={() => setTab('manual')}>
          {fa ? 'رابط دستی / آفلاین' : 'Manual Connector'}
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
              <span>{fa ? 'جستجوی زنده اینترنت (Google Search Grounding)' : 'Live Internet Search Grounding'}</span>
            </label>
            <div className="row" style={{ margin: 0 }}>
              <button className="btn sm" onClick={() => go('subject/medicine/cardiology')}>{fa ? 'درس ساز AI' : 'Lesson Builder'}</button>
              <button className="btn sm" onClick={() => go('quizzes')}>{fa ? 'آزمون ساز AI' : 'Quiz Builder'}</button>
              <button className="btn sm" onClick={() => go('flashcards')}>{fa ? 'فلش‌کارت ساز AI' : 'Card Builder'}</button>
            </div>
          </div>

          <div className="ai-studio-feed glass-in">
            {msgs.length === 0 && (
              <div>
                <p className="muted">
                  {fa
                    ? 'هر سؤال علمی، بالینی، برنامه‌نویسی یا پژوهشی داری بپرس. با فعال بودن جستجوی وب، پاسخ‌ها با آخرین منابع اینترنت و لینک مرجع ارائه می‌شوند.'
                    : 'Ask any scientific, clinical, coding, or research question with live web citations.'}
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
                {m.sources && m.sources.length > 0 && (
                  <div className="ai-sources">
                    <small>{fa ? 'منابع زنده اینترنت:' : 'Sources:'}</small>
                    {m.sources.map((s) => (
                      <a key={s.url} href={s.url} target="_blank" rel="noopener noreferrer">
                        <ExternalLink size={12} /> {s.title || s.url}
                      </a>
                    ))}
                  </div>
                )}
              </div>
            ))}
            {busy && <div className="ai-msg assistant muted">{fa ? 'در حال فکر کردن و جستجو...' : 'Thinking & searching...'}</div>}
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
              placeholder={fa ? 'سؤالت را اینجا بنویس...' : 'Ask anything...'}
            />
            <button type="submit" className="btn primary" disabled={busy || !prompt.trim()}>
              <Send size={15} /> {fa ? 'ارسال' : 'Send'}
            </button>
          </form>
        </div>
      )}

      {tab === 'manual' && <AIConnector onResults={() => setTab('results')} />}
      {tab === 'results' && <AIResults />}
    </div>
  );
}
