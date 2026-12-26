import { useEffect, useMemo, useState } from 'react';
import {
  ArrowUpRight,
  CheckCircle2,
  ClipboardPaste,
  ExternalLink,
  Globe,
  Sparkles,
  Zap,
} from 'lucide-react';
import { ACTIONS, MAX_CHARS, buildPrompt, chunkText } from './prompts';
import { Parsed, toMarkdown, validate } from './validate';
import { put, putMany, uid, useStore } from '../db/db';
import { SYSTEMS, subLabel, sysById } from '../data/galaxy';
import { useI18n } from '../i18n';
import { copyText, download, today } from '../lib/util';
import { go } from '../lib/hooks';
import { newSM2 } from '../lib/sm2';
import {
  AutonomousExecutionResult,
  executeLumiAiAction,
  readClipboardAndAutoImport,
} from '../lib/autoExecuteAi';
import { Markdown } from '../components/Markdown';

const NEEDS_SUBJECT = ['lesson'];

const EXTERNAL_AIS = [
  { name: 'ChatGPT', url: 'https://chatgpt.com/' },
  { name: 'Claude', url: 'https://claude.ai/' },
  { name: 'Perplexity', url: 'https://www.perplexity.ai/' },
  { name: 'Gemini Web', url: 'https://gemini.google.com/' },
] as const;

interface Props { system?: string; sub?: string; action?: string; request?: string; onResults?: () => void }

export async function importParsed(p: Parsed, _raw: string, ctx: { system?: string; sub?: string; action?: string }, titleOverride?: string) {
  const title = titleOverride || p.title || 'Untitled'; const base = { system: ctx.system || '', sub: ctx.sub || '' };
  const d = p.data;
  switch (p.type) {
    case 'lesson': await put('lessons', { id: uid(), ...base, title, description: d.description, difficulty: d.difficulty, durationMin: d.durationMin, objectives: d.objectives, content: d.content, keyPoints: d.keyPoints, references: d.references, done: false, source: 'external-ai', created: today() }); break;
    case 'flashcards': await putMany('cards', d.cards.map((c: any) => ({ id: uid(), ...base, front: c.front, back: c.back, ...newSM2(), created: today(), source: 'external-ai' }))); break;
    case 'quiz': await putMany('questions', d.questions.map((q: any) => ({ id: uid(), ...base, ...q, created: today(), source: 'external-ai' }))); break;
    case 'studyplan': await putMany('tasks', d.tasks.map((t: any) => ({ id: uid(), date: t.date, title: t.title, minutes: t.minutes, system: ctx.system || '', sub: ctx.sub || '', subject: t.subject, done: false, source: 'external-ai' }))); break;
    case 'vocabulary':
      if (ctx.system === 'language') await putMany('notes', d.items.map((i: any) => ({ id: uid(), kind: 'vocab', ...base, title: i.term, body: i.meaning, fields: { example: i.example, note: i.note }, date: today() })));
      await putMany('cards', d.items.map((i: any) => ({ id: uid(), ...base, front: i.term, back: `${i.meaning}${i.example ? '\n' + i.example : ''}`, ...newSM2(), created: today(), source: 'external-ai' }))); break;
    case 'medicalcase': await put('notes', { id: uid(), kind: 'case', ...base, title, body: toMarkdown(p), fields: { type: 'medicalcase', action: ctx.action, ai: true }, date: today() }); break;
    default: await put('notes', { id: uid(), kind: 'note', ...base, title, body: toMarkdown(p), fields: { type: p.type, action: ctx.action, ai: true }, date: today() });
  }
}

export function AIConnector({ system = '', sub = '', action = 'lesson', request = '', onResults }: Props) {
  const { t, lang } = useI18n();
  const fa = lang === 'fa';
  const docs = useStore('docs');
  const lessons = useStore('lessons');
  const history = useStore('history');

  const [act, setAct] = useState(action);
  const [sys, setSys] = useState(system || 'medicine');
  const [sb, setSb] = useState(sub);
  const [req, setReq] = useState(request);
  const [diff, setDiff] = useState('intermediate');
  const [useWeb, setUseWeb] = useState(true);
  const [sel, setSel] = useState<string[]>([]);
  const [extra, setExtra] = useState('');
  const [part, setPart] = useState(0);
  const [custom, setCustom] = useState<string | null>(null);

  // Autonomous Execution State
  const [autoBusy, setAutoBusy] = useState(false);
  const [autoRes, setAutoRes] = useState<AutonomousExecutionResult | null>(null);

  // Optional external bridge & smart clipboard read state
  const [msg, setMsg] = useState('');
  const [raw, setRaw] = useState('');
  const [parsed, setParsed] = useState<Parsed | null>(null);
  const [titleOv, setTitleOv] = useState('');
  const [saved, setSaved] = useState('');

  useEffect(() => {
    try {
      const s = sessionStorage.getItem('lumi.aiSeed');
      if (s) {
        const j = JSON.parse(s);
        setExtra(j.text || '');
        if (j.system) setSys(j.system);
        if (j.action) setAct(j.action);
        if (j.request) setReq(j.request);
        sessionStorage.removeItem('lumi.aiSeed');
      }
    } catch { /* ignore */ }
  }, []);

  const def = ACTIONS.find((a) => a.id === act) || ACTIONS[0];
  const material = useMemo(() => {
    const bits: string[] = [];
    docs.filter((d: any) => sel.includes('d:' + d.id)).forEach((d: any) => bits.push(`## Document: ${d.title}\n${d.text || ''}`));
    lessons.filter((l: any) => sel.includes('l:' + l.id)).forEach((l: any) => bits.push(`## Lesson: ${l.title}\n${l.content || ''}`));
    if (extra.trim()) bits.push(extra.trim());
    return bits.join('\n\n');
  }, [sel, extra, docs, lessons]);

  const chunks = useMemo(() => chunkText(material), [material]);
  const p = Math.min(part, chunks.length - 1);
  const subject = [sys ? (lang === 'fa' ? sysById(sys)?.fa : sysById(sys)?.en) : '', sys && sb ? subLabel(sys, sb, lang) : ''].filter(Boolean).join(' / ');
  const built = useMemo(
    () =>
      buildPrompt({
        action: def,
        subject,
        request: req,
        material: chunks[p] || '',
        lang,
        difficulty: diff,
        medicalSafety: sys === 'medicine' || !!def.medical || sb === 'med-english' || sb === 'oet',
        aestheticSafety: sys === 'aesthetic',
        part: chunks.length > 1 ? [p + 1, chunks.length] : undefined,
      }),
    [def, subject, req, chunks, p, lang, diff, sys, sb]
  );
  useEffect(() => setCustom(null), [built]);
  const prompt = custom ?? built;
  const tooLong = prompt.length > MAX_CHARS + 4000;

  const runAutonomous = async () => {
    if (autoBusy) return;
    setAutoBusy(true);
    setAutoRes(null);
    const res = await executeLumiAiAction({
      actionId: act,
      request: req,
      material: chunks[p] || '',
      system: sys,
      sub: sb,
      difficulty: diff,
      useWebSearch: useWeb,
      lang,
    });
    setAutoRes(res);
    setAutoBusy(false);
  };

  const log = async (extraData: any = {}) => put('history', { id: uid(), date: today(), ts: Date.now(), action: act, subject, prompt, ...extraData });
  const doCopy = async () => { const ok = await copyText(prompt); setMsg(ok ? t('copied') : t('copyFail')); log(); return ok; };
  const doValidate = () => { const r = validate(raw); setParsed(r); setTitleOv(r.title || ''); setSaved(''); };
  const needsSub = !!parsed?.ok && NEEDS_SUBJECT.includes(parsed.type as string) && (!sys || !sb);
  const doImport = async () => {
    if (needsSub) { setSaved(''); setMsg(t('pickSubject')); return; }
    if (parsed?.ok) { await importParsed(parsed, raw, { system: sys, sub: sb, action: act }, titleOv); setSaved('✓ ' + parsed.type); setMsg(''); }
    else if (raw.trim()) { await put('notes', { id: uid(), kind: 'note', system: sys, sub: sb, title: titleOv || def.en, body: raw, fields: { type: 'markdown', action: act, ai: true }, date: today() }); setSaved('✓ note'); setMsg(''); }
    if (raw.trim()) await log({ response: raw.slice(0, 20000), imported: true });
  };

  const doClipboardAutoRun = async () => {
    setMsg('');
    const res = await readClipboardAndAutoImport({ system: sys, sub: sb, action: act });
    if (!res.ok) {
      setMsg(res.error || (fa ? 'دسترسی به کلیپ‌بورد مسدود است.' : 'Clipboard access blocked.'));
      return;
    }
    setRaw(res.raw);
    setSaved(`✓ ${res.savedType}: ${res.title}`);
  };

  return (
    <div className="ai">
      <div className="note-box">
        <strong>
          <Zap size={15} style={{ display: 'inline', verticalAlign: 'middle', marginInlineEnd: 6, color: '#67d8f0' }} />
          {fa
            ? 'اجرای کاملاً خودکار LUMI AI — دیگر نیازی به کپی و پیست دستی نیست!'
            : 'Autonomous LUMI AI Execution — zero manual copy-paste required'}
        </strong>
        <div className="muted sm" style={{ marginTop: 4 }}>
          {fa
            ? 'نوع کار (درس کامل، فلش‌کارت، آزمون، مایندمپ، برنامه مطالعه یا کیس بالینی) را انتخاب کن؛ خودِ LUMI درخواست را ارسال کرده، پاسخ و منابع علمی اینترنت را می‌گیرد و مستقیماً در بخش مربوطه ذخیره می‌کند.'
            : 'Choose an action (lesson, flashcards, quiz, mindmap, study plan, or clinical case); LUMI runs it, fetches web evidence, and saves the result directly.'}
        </div>
      </div>

      <div className="grid2">
        <label>{t('askAI')}<select value={act} onChange={(e) => setAct(e.target.value)}>{ACTIONS.map((a) => <option key={a.id} value={a.id}>{lang === 'fa' ? a.fa : a.en}</option>)}</select></label>
        <label>{t('difficulty')}<select value={diff} onChange={(e) => setDiff(e.target.value)}>{['beginner','intermediate','advanced'].map((d) => <option key={d} value={d}>{t(d)}</option>)}</select></label>
        <label>{t('subject')}<select value={sys} onChange={(e) => { setSys(e.target.value); setSb(''); }}><option value="">—</option>{SYSTEMS.map((s) => <option key={s.id} value={s.id}>{lang === 'fa' ? s.fa : s.en}</option>)}</select></label>
        <label>{t('subject')} 2<select value={sb} onChange={(e) => setSb(e.target.value)}><option value="">—</option>{(sysById(sys)?.subs || []).map((s) => <option key={s.id} value={s.id}>{s[lang]}</option>)}</select></label>
      </div>

      <label>
        {fa ? 'دستور یا موضوع مورد نظر شما:' : t('description')}
        <textarea dir="auto" rows={3} value={req} onChange={(e) => setReq(e.target.value)} placeholder={fa ? 'مثلاً: گایدلاین ۲۰۲۵/۲۰۲۶ دیابت ADA به همراه مقایسه سرپایی و اورژانس...' : 'Write your topic or command…'} />
      </label>

      <details className="attach">
        <summary>{fa ? 'پیوست فایل‌های کتابخانه یا درس‌ها' : `${t('nav.library')} / ${t('tab.lessons')}`} ({sel.length})</summary>
        <div className="pick">{docs.length + lessons.length === 0 && <p className="muted">{t('empty')}</p>}
          {docs.map((d: any) => <label key={d.id} className="chk"><input type="checkbox" checked={sel.includes('d:' + d.id)} onChange={(e) => setSel(e.target.checked ? [...sel, 'd:' + d.id] : sel.filter((x) => x !== 'd:' + d.id))} /> 📄 {d.title}</label>)}
          {lessons.map((l: any) => <label key={l.id} className="chk"><input type="checkbox" checked={sel.includes('l:' + l.id)} onChange={(e) => setSel(e.target.checked ? [...sel, 'l:' + l.id] : sel.filter((x) => x !== 'l:' + l.id))} /> 🎓 {l.title}</label>)}
        </div>
      </details>

      <label>{fa ? 'متن منبع یا یادداشت تکمیلی (اختیاری):' : t('content')}<textarea dir="auto" rows={2} value={extra} onChange={(e) => setExtra(e.target.value)} placeholder="…" /></label>

      {chunks.length > 1 && (
        <div className="warn">{t('longWarn')} ({material.length.toLocaleString()} chars)
          <div className="row">{chunks.map((_, i) => <button key={i} className={'chip' + (i === p ? ' on' : '')} onClick={() => setPart(i)}>{t('chunk')} {i + 1} {t('of')} {chunks.length}</button>)}</div>
        </div>
      )}

      {/* Primary Autonomous Execution Bar */}
      <div className="ai-auto-panel glass-in">
        <div className="row between" style={{ marginTop: 0 }}>
          <label className="chk">
            <input type="checkbox" checked={useWeb} onChange={(e) => setUseWeb(e.target.checked)} />
            <Globe size={15} />
            <span>{fa ? 'اتصال زنده به اینترنت و پایگاه‌های علمی (Europe PMC · Crossref)' : 'Live Web Scientific Grounding'}</span>
          </label>
          <button
            type="button"
            className="btn primary"
            disabled={autoBusy || (!req.trim() && !material.trim())}
            onClick={runAutonomous}
          >
            <Zap size={16} />
            {autoBusy
              ? (fa ? 'در حال ارسال، تحلیل و ذخیره خودکار...' : 'Executing & Saving...')
              : (fa ? `اجرای خودکار: ${def.fa}` : `Auto-Run: ${def.en}`)}
          </button>
        </div>
      </div>

      {autoRes && (
        <div className={autoRes.ok ? 'okbox' : 'warn'} style={{ padding: 14 }}>
          {autoRes.ok ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div className="row between" style={{ margin: 0 }}>
                <div>
                  <strong style={{ color: '#7be0ac', display: 'flex', alignItems: 'center', gap: 6 }}>
                    <CheckCircle2 size={16} />
                    {fa ? autoRes.destinationLabelFa : autoRes.destinationLabelEn} (+{autoRes.xpEarned} XP)
                  </strong>
                  <div className="sm" style={{ color: '#efeaff', marginTop: 3 }} dir="auto">
                    {autoRes.title} ({autoRes.countSaved} {fa ? 'مورد ذخیره شد' : 'items saved'})
                  </div>
                </div>
                <button type="button" className="btn sm primary" onClick={() => go(autoRes.destinationRoute)}>
                  <ArrowUpRight size={14} /> {fa ? 'باز کردن همین الان' : 'Open Now'}
                </button>
              </div>
              {autoRes.markdownPreview && (
                <div className="glass-in" style={{ margin: 0, maxHeight: 280, overflow: 'auto' }}>
                  <Markdown text={autoRes.markdownPreview} />
                </div>
              )}
              {autoRes.sources.length > 0 && (
                <div className="ai-sources">
                  <small>{fa ? 'منابع زنده استخراج‌شده از اینترنت:' : 'Verified Web Sources:'}</small>
                  {autoRes.sources.map((s) => (
                    <a key={s.url} href={s.url} target="_blank" rel="noopener noreferrer">
                      <ExternalLink size={12} /> {s.title || s.url}
                    </a>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div>{autoRes.error}</div>
          )}
        </div>
      )}

      {/* Collapsible Optional External AI Bridge with 1-click Auto Clipboard Read */}
      <details className="glass-in">
        <summary>
          <Sparkles size={14} style={{ display: 'inline', verticalAlign: 'middle', marginInlineEnd: 6 }} />
          {fa ? 'گزینه اختیاری: استفاده از اکانت ChatGPT / Claude / Perplexity با خواندن خودکار کلیپ‌بورد' : 'Optional External AI Bridge (ChatGPT / Claude / Perplexity + Auto-Clipboard)'}
        </summary>
        <div style={{ marginTop: 10 }}>
          {tooLong && chunks.length === 1 && <div className="warn">{t('longWarn')}</div>}
          <label>{t('prompt')} <span className="muted">({prompt.length.toLocaleString()})</span><textarea dir="ltr" rows={6} value={prompt} onChange={(e) => setCustom(e.target.value)} className="mono" /></label>
          <div className="ext-ai-launch">
            <button className="btn sm" type="button" onClick={doCopy}>{t('copyPrompt')}</button>
            {EXTERNAL_AIS.map((aiApp) => (
              <a
                key={aiApp.name}
                className="btn sm"
                href={aiApp.url}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => { doCopy(); }}
              >
                {fa ? `ارسال به ${aiApp.name} ↗` : `${aiApp.name} ↗`}
              </a>
            ))}
            <button type="button" className="btn sm primary" onClick={doClipboardAutoRun}>
              <ClipboardPaste size={14} /> {fa ? 'خواندن خودکار پاسخ از کلیپ‌بورد و اجرا در LUMI' : 'Auto-Read Clipboard & Execute'}
            </button>
          </div>
          {msg && <div className="ok">{msg}</div>}

          <details style={{ marginTop: 8 }}>
            <summary className="sm muted">{fa ? 'چسباندن دستی پاسخ (در صورت محدودیت کلیپ‌بورد)' : 'Manual paste fallback'}</summary>
            <textarea dir="auto" rows={5} value={raw} onChange={(e) => { setRaw(e.target.value); setParsed(null); }} className="mono" />
            <div className="row">
              <button className="btn sm" onClick={doValidate} disabled={!raw.trim()}>{t('validate')}</button>
              <button className="btn sm primary" onClick={doImport} disabled={!raw.trim()}>{t('importResult')}</button>
              <button className="btn sm" disabled={!raw.trim()} onClick={() => download('lumi-ai.md', parsed?.ok ? toMarkdown(parsed) : raw, 'text/markdown')}>{t('exportMd')}</button>
              {saved && <span className="ok">{saved}</span>}
              {saved && onResults && <button className="btn sm" onClick={onResults}>{t('tab.results')} →</button>}
            </div>
            {parsed && (parsed.ok
              ? <div className="okbox">✓ {parsed.type} — <input value={titleOv} onChange={(e) => setTitleOv(e.target.value)} /></div>
              : <div className="warn">{parsed.errors.map((e, i) => <div key={i}>{e}</div>)}</div>)}
          </details>
        </div>
      </details>

      <h3>{t('history')}</h3>
      {history.length === 0 && <p className="muted">{t('empty')}</p>}
      <ul className="hist">{[...history].sort((a: any, b: any) => b.ts - a.ts).slice(0, 20).map((h: any) => (
        <li key={h.id}><b>{h.action}</b> <span className="muted">{h.date} · {h.subject}</span>
          <button className="chip" onClick={() => { setCustom(h.prompt); if (h.response) setRaw(h.response); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>{t('reuse')}</button></li>))}</ul>
    </div>
  );
}
