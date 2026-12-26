import { useEffect, useRef, useState } from 'react';
import { ExternalLink, Globe, Send, Sparkles, X } from 'lucide-react';
import { AIDockRequest, onAIDockOpen } from '../lib/aiBus';
import { Markdown } from './Markdown';
import { useI18n } from '../i18n';

interface ChatMsg {
  role: 'user' | 'assistant';
  text: string;
  sources?: Array<{ url: string; title?: string }>;
  error?: boolean;
  webGrounded?: boolean;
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
  const endRef = useRef<HTMLDivElement>(null);

  const sendPrompt = async (promptText: string, overrides?: { web?: boolean; ctx?: string; sys?: string }) => {
    const q = promptText.trim();
    if (!q || busy) return;
    const web = overrides?.web ?? useWebSearch;
    const ctx = overrides?.ctx ?? contextText;
    const sys = overrides?.sys ?? system;

    const userMsg: ChatMsg = { role: 'user', text: q };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setBusy(true);
    try {
      const resp = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: q,
          context: ctx || routeContext,
          history: messages.slice(-6).map((m) => ({ role: m.role, text: m.text })),
          useWebSearch: web,
          lang,
          system: sys,
        }),
      });
      const data = await resp.json().catch(() => ({}));
      if (!resp.ok) {
        throw new Error(data?.error || `HTTP ${resp.status}`);
      }
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: data.text || (fa ? 'پاسخی دریافت نشد.' : 'No response text.'),
          sources: Array.isArray(data.sources) ? data.sources : [],
          webGrounded: Boolean(data.webGrounded),
        },
      ]);
    } catch (err: any) {
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: err?.message || (fa ? 'خطا در ارتباط با سرور هوش مصنوعی.' : 'Failed to reach AI server.'),
          error: true,
        },
      ]);
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => {
    return onAIDockOpen((req: AIDockRequest) => {
      setOpen(true);
      if (req.contextTitle !== undefined) setContextTitle(req.contextTitle);
      if (req.context !== undefined) setContextText(req.context);
      if (req.system !== undefined) setSystem(req.system);
      if (req.useWebSearch !== undefined) setUseWebSearch(req.useWebSearch);
      if (req.prompt && req.autoSend) {
        setTimeout(() => sendPrompt(req.prompt!, { web: req.useWebSearch, ctx: req.context, sys: req.system }), 40);
      } else if (req.prompt) {
        setInput(req.prompt);
      }
    });
  }, [messages, useWebSearch, contextText, system, lang, routeContext]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, busy]);

  const quickPrompts = fa
    ? [
        'این مبحث را ساده‌تر و با جدول مقایسه توضیح بده',
        '۳ نکته امتحانی پرتکرار این بخش را بگو',
        'آخرین گایدلاین یا منبع معتبر وب را جستجو کن',
      ]
    : [
        'Explain simply with a comparison table',
        'Give 3 high-yield exam pearls',
        'Search the latest guidelines online',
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
                {contextTitle || (fa ? 'همراه هوشمند یادگیری در همه‌جا' : 'Contextual learning tutor')}
              </span>
            </div>
            <div className="row" style={{ margin: 0 }}>
              <button
                type="button"
                className={'chip' + (useWebSearch ? ' on' : '')}
                onClick={() => setUseWebSearch((w) => !w)}
                title={fa ? 'دسترسی زنده به جستجوی اینترنت' : 'Live Google Search grounding'}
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
                    ? 'هر سؤالی از درس، مایندمپ، آزمون یا فلش‌کارت داری بپرس. با فعال بودن «وب زنده»، پاسخ‌ها با جستجوی اینترنت و لینک منابع همراه می‌شوند.'
                    : 'Ask anything about your lesson, mind map, quiz, or flashcards. Toggle Live Web for grounded internet sources.'}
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
              </div>
            ))}
            {busy && <div className="ai-msg assistant muted">{fa ? 'در حال تحلیل و جستجو...' : 'Thinking & searching...'}</div>}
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
              placeholder={fa ? 'سؤال علمی یا درخواست جستجو...' : 'Ask or search the web...'}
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
