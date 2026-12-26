import { useEffect, useMemo, useState } from 'react';
import { ACTIONS, MAX_CHARS, buildPrompt, chunkText } from './prompts';
import { Parsed, toMarkdown, validate } from './validate';
import { put, putMany, uid, useStore } from '../db/db';
import { SYSTEMS, subLabel, sysById } from '../data/galaxy';
import { useI18n } from '../i18n';
import { copyText, download, today } from '../lib/util';
import { go } from '../lib/hooks';

const NEEDS_SUBJECT = ['lesson'];
const DEST: Record<string, { fa: string; en: string }> = {
  answer: { fa: 'ذخیره در: LUMI AI ← نتایج ذخیره‌شده (و تب «پاسخ‌ها» در زیرموضوع)', en: 'Saved to: LUMI AI → Saved results (and the subject\'s Answers tab)' },
  summary: { fa: 'ذخیره در: LUMI AI ← نتایج ذخیره‌شده (و تب «پاسخ‌ها» در زیرموضوع)', en: 'Saved to: LUMI AI → Saved results (and the subject\'s Answers tab)' },
  research: { fa: 'ذخیره در: نتایج ذخیره‌شده؛ در کهکشان پژوهش در تب «پاسخ‌ها»', en: 'Saved to: Saved results; in Research galaxy under the Answers tab' },
  mindmap: { fa: 'ذخیره در: نتایج ذخیره‌شده (به‌صورت فهرست سلسله‌مراتبی)', en: 'Saved to: Saved results (as a nested outline)' },
  medicalcase: { fa: 'ذخیره در: نتایج ذخیره‌شده و تب «کیس‌های بالینی» (کهکشان پزشکی)', en: 'Saved to: Saved results and the Clinical cases tab (Medicine)' },
  lesson: { fa: 'ذخیره در: تب «درس‌ها»ی همان زیرموضوع (انتخاب موضوع الزامی است)', en: 'Saved to: the subject\'s Lessons tab (subject required)' },
  flashcards: { fa: 'ذخیره در: صفحه‌ی فلش‌کارت و تب فلش‌کارت زیرموضوع', en: 'Saved to: Flashcards page and the subject\'s Flashcards tab' },
  vocabulary: { fa: 'ذخیره در: فلش‌کارت‌ها (و تب «واژگان» در کهکشان زبان)', en: 'Saved to: Flashcards (and the Vocabulary tab in Language)' },
  quiz: { fa: 'ذخیره در: صفحه‌ی آزمون‌ها و تب آزمون زیرموضوع', en: 'Saved to: Quizzes page and the subject\'s Quiz tab' },
  studyplan: { fa: 'ذخیره در: برنامه‌ریز و تقویم', en: 'Saved to: Planner and Calendar' },
};
import { newSM2 } from '../lib/sm2';

const CHATGPT = 'https://chatgpt.com/';

interface Props { system?: string; sub?: string; action?: string; request?: string; onResults?: () => void }

export async function importParsed(p: Parsed, raw: string, ctx: { system?: string; sub?: string; action?: string }, titleOverride?: string) {
  const title = titleOverride || p.title || 'Untitled'; const base = { system: ctx.system || '', sub: ctx.sub || '' };
  const d = p.data;
  switch (p.type) {
    case 'lesson': await put('lessons', { id: uid(), ...base, title, description: d.description, difficulty: d.difficulty, durationMin: d.durationMin, objectives: d.objectives, content: d.content, keyPoints: d.keyPoints, references: d.references, done: false, source: 'chatgpt', created: today() }); break;
    case 'flashcards': await putMany('cards', d.cards.map((c: any) => ({ id: uid(), ...base, front: c.front, back: c.back, ...newSM2(), created: today(), source: 'chatgpt' }))); break;
    case 'quiz': await putMany('questions', d.questions.map((q: any) => ({ id: uid(), ...base, ...q, created: today(), source: 'chatgpt' }))); break;
    case 'studyplan': await putMany('tasks', d.tasks.map((t: any) => ({ id: uid(), date: t.date, title: t.title, minutes: t.minutes, system: ctx.system || '', sub: ctx.sub || '', subject: t.subject, done: false, source: 'chatgpt' }))); break;
    case 'vocabulary':
      if (ctx.system === 'language') await putMany('notes', d.items.map((i: any) => ({ id: uid(), kind: 'vocab', ...base, title: i.term, body: i.meaning, fields: { example: i.example, note: i.note }, date: today() })));
      await putMany('cards', d.items.map((i: any) => ({ id: uid(), ...base, front: i.term, back: `${i.meaning}${i.example ? '\n' + i.example : ''}`, ...newSM2(), created: today(), source: 'chatgpt' }))); break;
    case 'medicalcase': await put('notes', { id: uid(), kind: 'case', ...base, title, body: toMarkdown(p), fields: { type: 'medicalcase', action: ctx.action, ai: true }, date: today() }); break;
    default: await put('notes', { id: uid(), kind: 'note', ...base, title, body: toMarkdown(p), fields: { type: p.type, action: ctx.action, ai: true }, date: today() });
  }
}

export function AIConnector({ system = '', sub = '', action = 'ask', request = '', onResults }: Props) {
  const { t, lang } = useI18n();
  const docs = useStore('docs'); const lessons = useStore('lessons'); const history = useStore('history');
  const [act, setAct] = useState(action); const [sys, setSys] = useState(system); const [sb, setSb] = useState(sub);
  const [req, setReq] = useState(request); const [diff, setDiff] = useState('intermediate');
  const [sel, setSel] = useState<string[]>([]); const [extra, setExtra] = useState(''); const [part, setPart] = useState(0);
  const [custom, setCustom] = useState<string | null>(null); const [msg, setMsg] = useState('');
  const [raw, setRaw] = useState(''); const [parsed, setParsed] = useState<Parsed | null>(null); const [titleOv, setTitleOv] = useState(''); const [saved, setSaved] = useState('');

  useEffect(() => {
    try { const s = sessionStorage.getItem('lumi.aiSeed'); if (s) { const j = JSON.parse(s); setExtra(j.text || ''); if (j.system) setSys(j.system); if (j.action) setAct(j.action); if (j.request) setReq(j.request); sessionStorage.removeItem('lumi.aiSeed'); } } catch { /* ignore */ }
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
  const built = useMemo(() => buildPrompt({ action: def, subject, request: req, material: chunks[p] || '', lang, difficulty: diff, medicalSafety: sys === 'medicine' || !!def.medical || sb === 'med-english' || sb === 'oet', aestheticSafety: sys === 'aesthetic', part: chunks.length > 1 ? [p + 1, chunks.length] : undefined }), [def, subject, req, chunks, p, lang, diff, sys]);
  useEffect(() => setCustom(null), [built]);
  const prompt = custom ?? built;
  const tooLong = prompt.length > MAX_CHARS + 4000;

  const log = async (extraData: any = {}) => put('history', { id: uid(), date: today(), ts: Date.now(), action: act, subject, prompt, ...extraData });
  const doCopy = async () => { const ok = await copyText(prompt); setMsg(ok ? t('copied') : t('copyFail')); log(); return ok; };
  const doAsk = async () => { await doCopy(); window.open(CHATGPT, '_blank', 'noopener'); };
  const doValidate = () => { const r = validate(raw); setParsed(r); setTitleOv(r.title || ''); setSaved(''); };
  const needsSub = !!parsed?.ok && NEEDS_SUBJECT.includes(parsed.type as string) && (!sys || !sb);
  const doImport = async () => {
    if (needsSub) { setSaved(''); setMsg(t('pickSubject')); return; }
    if (parsed?.ok) { await importParsed(parsed, raw, { system: sys, sub: sb, action: act }, titleOv); setSaved('✓ ' + parsed.type); setMsg(''); }
    else if (raw.trim()) { await put('notes', { id: uid(), kind: 'note', system: sys, sub: sb, title: titleOv || def.en, body: raw, fields: { type: 'markdown', action: act, ai: true }, date: today() }); setSaved('✓ note'); setMsg(''); }
    if (raw.trim()) await log({ response: raw.slice(0, 20000), imported: true });
  };

  return (
    <div className="ai">
      <p className="note-box">{t('manualNote')}</p>
      <div className="steps"><span>{t('step1')}</span><span>{t('step2')}</span><span>{t('step3')}</span><span>{t('step4')}</span></div>
      <p className="muted sm">📍 {lang === 'fa' ? DEST[def.type].fa : DEST[def.type].en}</p>
      <div className="grid2">
        <label>{t('askAI')}<select value={act} onChange={(e) => setAct(e.target.value)}>{ACTIONS.map((a) => <option key={a.id} value={a.id}>{lang === 'fa' ? a.fa : a.en}</option>)}</select></label>
        <label>{t('difficulty')}<select value={diff} onChange={(e) => setDiff(e.target.value)}>{['beginner','intermediate','advanced'].map((d) => <option key={d} value={d}>{t(d)}</option>)}</select></label>
        <label>{t('subject')}<select value={sys} onChange={(e) => { setSys(e.target.value); setSb(''); }}><option value="">—</option>{SYSTEMS.map((s) => <option key={s.id} value={s.id}>{lang === 'fa' ? s.fa : s.en}</option>)}</select></label>
        <label>{t('subject')} 2<select value={sb} onChange={(e) => setSb(e.target.value)}><option value="">—</option>{(sysById(sys)?.subs || []).map((s) => <option key={s.id} value={s.id}>{s[lang]}</option>)}</select></label>
      </div>
      <label>{t('description')}<textarea dir="auto" rows={3} value={req} onChange={(e) => setReq(e.target.value)} placeholder={lang === 'fa' ? 'موضوع یا سؤال خود را بنویسید…' : 'Write your topic or question…'} /></label>
      <details className="attach"><summary>{t('nav.library')} / {t('tab.lessons')} ({sel.length})</summary>
        <div className="pick">{docs.length + lessons.length === 0 && <p className="muted">{t('empty')}</p>}
          {docs.map((d: any) => <label key={d.id} className="chk"><input type="checkbox" checked={sel.includes('d:' + d.id)} onChange={(e) => setSel(e.target.checked ? [...sel, 'd:' + d.id] : sel.filter((x) => x !== 'd:' + d.id))} /> 📄 {d.title}</label>)}
          {lessons.map((l: any) => <label key={l.id} className="chk"><input type="checkbox" checked={sel.includes('l:' + l.id)} onChange={(e) => setSel(e.target.checked ? [...sel, 'l:' + l.id] : sel.filter((x) => x !== 'l:' + l.id))} /> 🎓 {l.title}</label>)}
        </div>
      </details>
      <label>{t('content')}<textarea dir="auto" rows={3} value={extra} onChange={(e) => setExtra(e.target.value)} placeholder="…" /></label>
      {chunks.length > 1 && (
        <div className="warn">{t('longWarn')} ({material.length.toLocaleString()} chars)
          <div className="row">{chunks.map((_, i) => <button key={i} className={'chip' + (i === p ? ' on' : '')} onClick={() => setPart(i)}>{t('chunk')} {i + 1} {t('of')} {chunks.length}</button>)}</div>
        </div>)}
      {tooLong && chunks.length === 1 && <div className="warn">{t('longWarn')}</div>}
      <label>{t('prompt')} <span className="muted">({prompt.length.toLocaleString()})</span><textarea dir="ltr" rows={9} value={prompt} onChange={(e) => setCustom(e.target.value)} className="mono" /></label>
      <div className="row">
        <button className="btn primary" onClick={doAsk}>{t('askChatGPT')}</button>
        <button className="btn" onClick={doCopy}>{t('copyPrompt')}</button>
        <a className="btn" href={CHATGPT} target="_blank" rel="noopener noreferrer">{t('openChatGPT')}</a>
        {msg && <span className="muted">{msg}</span>}
      </div>

      <h3>{t('pasteResponse')}</h3>
      <textarea dir="auto" rows={9} value={raw} onChange={(e) => { setRaw(e.target.value); setParsed(null); }} className="mono" />
      <div className="row">
        <button className="btn" onClick={doValidate} disabled={!raw.trim()}>{t('validate')}</button>
        <button className="btn primary" onClick={doImport} disabled={!raw.trim()}>{t('importResult')}</button>
        <button className="btn" disabled={!raw.trim()} onClick={() => download('lumi-ai.md', parsed?.ok ? toMarkdown(parsed) : raw, 'text/markdown')}>{t('exportMd')}</button>
        {saved && <span className="ok">{saved}</span>}
        {saved && (() => {
          const ty = parsed?.ok ? (parsed.type as string) : 'note';
          if (ty === 'lesson') return sys && sb ? <button className="btn" onClick={() => go(`subject/${sys}/${sb}`)}>{t('openIt')} →</button> : null;
          if (ty === 'flashcards' || ty === 'vocabulary') return <button className="btn" onClick={() => go('flashcards')}>{t('openIt')} →</button>;
          if (ty === 'quiz') return <button className="btn" onClick={() => go('quizzes')}>{t('openIt')} →</button>;
          if (ty === 'studyplan') return <button className="btn" onClick={() => go('planner')}>{t('openIt')} →</button>;
          return onResults ? <button className="btn" onClick={onResults}>{t('tab.results')} →</button> : null;
        })()}
      </div>
      {parsed && (parsed.ok
        ? <div className="okbox">✓ {parsed.type} — <input value={titleOv} onChange={(e) => setTitleOv(e.target.value)} /></div>
        : <div className="warn">{parsed.errors.map((e, i) => <div key={i}>{e}</div>)}</div>)}

      <h3>{t('history')}</h3>
      {history.length === 0 && <p className="muted">{t('empty')}</p>}
      <ul className="hist">{[...history].sort((a: any, b: any) => b.ts - a.ts).slice(0, 30).map((h: any) => (
        <li key={h.id}><b>{h.action}</b> <span className="muted">{h.date} · {h.subject}</span>
          <button className="chip" onClick={() => { setCustom(h.prompt); if (h.response) setRaw(h.response); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>{t('reuse')}</button></li>))}</ul>
    </div>
  );
}
