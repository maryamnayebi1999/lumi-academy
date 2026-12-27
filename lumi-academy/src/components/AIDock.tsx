import { useEffect, useRef, useState } from 'react';
import { BookmarkPlus, ExternalLink, Globe, Send, Sparkles, X } from 'lucide-react';
import { put, uid } from '../db/db';
import { AIDockRequest, onAIDockOpen } from '../lib/aiBus';
import { askLumiSmart, LiveSource } from '../lib/liveWeb';
import { today } from '../lib/util';
import { Markdown } from './Markdown';
import { useI18n } from '../i18n';

interface ChatMsg {
  role: 'user' | 'assistant';
  text: string;
  sources?: LiveSource[];
  error?: boolean;
  webGrounded?: boolean;
  saved?: boolean;
}

export function AIDock({ routeContext }: { routeContext: string }) {
  const { lang } = useI18n();
  const fa = lang === 'fa';
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [useWebSearch, setUseWebSearch] = useState(true);
  const [contextTitle, setContextTitle] = useState('');
  const [contextText, setContextText] = useState('');
  const [system, setSystem] = useState('');
  const [messages, setMessages] = useState<ChatMsg[]>([]);
  const [busy, setBusy] = useState(false);
  const [aiReady, setAiReady] = useState<boolean | null>(null);
  const endRef = useRef<HTMLDivElement>(null);

  const stateRef = useRef({ messages, useWebSearch, contextText, system, lang, routeContext, busy });
  stateRef.current = { messages, useWebSearch, contextText, system, lang, routeContext, busy };

  useEffect(() => {
    fetch('/api/health')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => setAiReady(Boolean(d?.aiConfigured)))
      .catch(() => setAiReady(false));
  }, []);

  const sendPrompt = async (promptText: string, overrides?: { web?: boolean; ctx?: string; sys?: string }) => {
    const cur = stateRef.current;
    const q = promptText.trim();
    if (!q || cur.busy) return;
    const web = overrides?.web ?? cur.useWebSearch;
    const ctx = overrides?.ctx ?? cur.contextText;
    const sys = overrides?.sys ?? cur.system;

    const userMsg: ChatMsg = { role: 'user', text: q };
    const snapshotHistory = cur.messages.slice(-6).map((m) => ({ role: m.role, text: m.text }));
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setBusy(true);

    const reply = await askLumiSmart({
      prompt: q,
      context: ctx || cur.routeContext,
      history: snapshotHistory,
      useWebSearch: web,
      lang: cur.lang,
      system: sys,
    });

    setMessages((prev) => [
      ...prev,
      {
        role: 'assistant',
        text: reply.text || (fa ? 'پاسخی دریافت نشد.' : 'No response text.'),
        sources: reply.sources,
        webGrounded: reply.webGrounded,
        error: reply.mode === 'error',
      },
    ]);
    setBusy(false);
  };

  const sendRef = useRef(sendPrompt);
  sendRef.current = sendPrompt;

  useEffect(() => {
    return onAIDockOpen((req: AIDockRequest) => {
      setOpen(true);
      if (req.contextTitle !== undefined) setContextTitle(req.contextTitle);
      if (req.context !== undefined) setContextText(req.context);
      if (req.system !== undefined) setSystem(req.system);
      if (req.useWebSearch !== undefined) setUseWebSearch(req.useWebSearch);
      if (req.prompt && req.autoSend) {
        setTimeout(() => sendRef.current(req.prompt!, { web: req.useWebSearch, ctx: req.context, sys: req.system }), 40);
      } else if (req.prompt) {
        setInput(req.prompt);
      }
    });
  }, []);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, busy]);

  const saveReplyToNotes = async (idx: number, msg: ChatMsg) => {
    const prevQ = [...messages].slice(0, idx).reverse().find((m) => m.role === 'user')?.text || 'LUMI AI';
    const srcMd = msg.sources?.length ? `\n\n### منابع\n${msg.sources.map((s) => `- [${s.title}](${s.url})`).join('\n')}` : '';
    await put('notes', {
      id: uid(),
      kind: 'note',
      system: system || 'medicine',
      sub: 'ai-note',
      title: prevQ.slice(0, 72),
      body: `${msg.text}${srcMd}`,
      date: today(),
    });
    setMessages((prev) => prev.map((m, i) => (i === idx ? { ...m, saved: true } : m)));
  };

  const quickPrompts = fa
    ? [
        'این مبحث را ساده‌تر و با جدول مقایسه توضیح بده',
        '۳ نکته امتحانی پرتکرار این بخش را بگو',
        'آخرین مقالات و گایدلاین‌های معتبر اینترنت را جستجو و خلاصه کن',
      ]
    : [
        'Explain simply with a comparison table',
        'Give 3 high-yield exam pearls',
        'Search peer-reviewed evidence & guidelines online',
      ];

  return (
    <>
      <button
        type="button"
        className="ai-fab"
        onClick={() => setOpen((v) => !v)}
        aria-label={fa ? 'باز کردن دستیار هوشمند LUMI' : 'Open LUMI AI Assistant'}
      >
        <Sparkles size={18} />
        <span>{fa ? 'دستیار AI' : 'Ask AI'}</span>
      </button>

      {open && (
        <aside className="ai-drawer glass" aria-label="LUMI AI Companion">
          <div className="ai-drawer-head">
            <div>
              <strong>LUMI AI</strong>
              <span className="muted sm" style={{ display: 'block' }}>
                {contextTitle ||
                  (aiReady
                    ? fa
                      ? 'متصل به Gemini AI + جستجوی زنده علمی'
                      : 'Gemini AI + Live Scientific Web'
                    : fa
                    ? 'جستجوی زنده علمی اینترنت (Europe PMC · Crossref)'
                    : 'Live Scientific Web Search')}
              </span>
            </div>
            <div className="row" style={{ margin: 0 }}>
              <button
                type="button"
                className={'chip' + (useWebSearch ? ' on' : '')}
                onClick={() => setUseWebSearch((w) => !w)}
                title={fa ? 'اتصال زنده به منابع علمی اینترنت' : 'Live internet scientific search'}
              >
                <Globe size={13} style={{ display: 'inline', verticalAlign: 'middle', marginInlineEnd: 4 }} />
                {fa ? 'وب زنده' : 'Live Web'}
              </button>
              <button type="button" className="btn sm" onClick={() => setOpen(false)} aria-label="Close AI drawer">
                <X size={15} />
              </button>
            </div>
          </div>

          <div className="ai-drawer-body">
            {messages.length === 0 && (
              <div className="ai-empty">
                <p className="muted sm">
                  {fa
                    ? 'هر سؤالی از درس، مایندمپ، آزمون یا مقاله داری بپرس. با فعال بودن «وب زنده»، پاسخ‌ها مستقیماً با مقالات Europe PMC، Crossref و منابع معتبر اینترنتی مستند می‌شوند.'
                    : 'Ask anything about your lesson, mind map, quiz, or article. Live Web grounds replies in Europe PMC, Crossref & Wikipedia.'}
                </p>
                <div className="ai-quick-list">
                  {quickPrompts.map((qp) => (
                    <button key={qp} type="button" className="ai-quick-btn" onClick={() => sendPrompt(qp)}>
                      {qp}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {messages.map((m, i) => (
              <div key={i} className={`ai-msg ${m.role}${m.error ? ' err' : ''}`} dir="auto">
                {m.role === 'assistant' ? <Markdown text={m.text} /> : <div>{m.text}</div>}
                {m.sources && m.sources.length > 0 && (
                  <div className="ai-sources">
                    <small>{fa ? 'منابع زنده اینترنت:' : 'Web sources:'}</small>
                    {m.sources.map((s) => (
                      <a key={s.url} href={s.url} target="_blank" rel="noopener noreferrer">
                        <ExternalLink size={12} /> {s.title || s.url}
                      </a>
                    ))}
                  </div>
                )}
                {m.role === 'assistant' && !m.error && (
                  <div className="row" style={{ marginTop: 8, marginBottom: 0 }}>
                    <button type="button" className="chip" onClick={() => saveReplyToNotes(i, m)} disabled={m.saved}>
                      <BookmarkPlus size={12} style={{ display: 'inline', verticalAlign: 'middle', marginInlineEnd: 4 }} />
                      {m.saved ? (fa ? 'ذخیره شد ✓' : 'Saved ✓') : fa ? 'ذخیره در یادداشت‌ها' : 'Save Note'}
                    </button>
                  </div>
                )}
              </div>
            ))}
            {busy && (
              <div className="ai-msg assistant muted">
                {fa ? 'در حال جستجوی زنده اینترنت و تحلیل علمی...' : 'Searching live scientific web & synthesizing...'}
              </div>
            )}
            <div ref={endRef} />
          </div>

          <form
            className="ai-drawer-foot"
            onSubmit={(e) => {
              e.preventDefault();
              sendPrompt(input);
            }}
          >
            <input
              dir="auto"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={fa ? 'سؤال علمی یا جستجوی مقاله...' : 'Ask or search the web...'}
            />
            <button type="submit" className="btn primary sm" disabled={busy || !input.trim()} aria-label="Send message">
              <Send size={15} />
            </button>
          </form>
        </aside>
      )}
    </>
  );
}
