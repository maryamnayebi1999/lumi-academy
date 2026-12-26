import { useEffect, useMemo, useRef, useState } from 'react';
import { del, put, putMany, uid, useStore } from '../db/db';
import { SYSTEMS } from '../data/galaxy';
import { useI18n } from '../i18n';
import { today } from '../lib/util';
import { go } from '../lib/hooks';
import { AIResults } from '../components/AIResults';

type Q = any;
export default function QuizPage({ system = '', sub = '' }: { system?: string; sub?: string }) {
  const { t, lang } = useI18n(); const qs = useStore('questions'); const mistakes = useStore('mistakes');
  const [f, setF] = useState(system); const [minutes, setMinutes] = useState(0);
  const [run, setRun] = useState<Q[] | null>(null); const [i, setI] = useState(0); const [pick, setPick] = useState<any>(null); const [revealed, setRevealed] = useState(false);
  const [score, setScore] = useState(0); const [wrong, setWrong] = useState<any[]>([]); const [done, setDone] = useState(false); const [left, setLeft] = useState(0);
  const [nq, setNq] = useState({ kind: 'mcq', question: '', options: '', answer: '', explanation: '' });
  const pool = useMemo(() => qs.filter((q: Q) => (!f || q.system === f) && (!sub || q.sub === sub)), [qs, f, sub]);
  const finished = useRef(false);
  const sendMistakes = () => {
    const open = mistakes.filter((m: any) => !m.resolved && (!system || m.system === system) && (!sub || m.sub === sub)).slice(0, 25);
    const text = open.map((m: any, i: number) => {
      const q = qs.find((x: Q) => x.id === m.qid); const ans = q ? (q.options?.length && typeof q.answer === 'number' ? q.options[q.answer] : String(q.answer)) : '';
      return `${i + 1}. Question: ${m.question}\n   Correct answer: ${ans}\n   Explanation: ${q?.explanation || ''}`;
    }).join('\n');
    sessionStorage.setItem('lumi.aiSeed', JSON.stringify({ text, system: system || open[0]?.system || '', action: 'mistakes', request: 'These are questions I answered incorrectly. Analyze my knowledge gaps and what to review.' }));
    go('ai');
  };

  const finish = async (sc: number, wr: any[], total: number) => {
    if (finished.current) return; finished.current = true; setDone(true);
    await put('results', { id: uid(), kind: 'quiz', date: today(), system: f, sub, score: sc, total, minutes });
    await putMany('mistakes', wr.map((q) => ({ id: uid(), qid: q.id, question: q.question, system: q.system, sub: q.sub, date: today(), resolved: false })));
  };
  useEffect(() => {
    if (!run || done || !left) return; const id = setInterval(() => setLeft((l) => l - 1), 1000); return () => clearInterval(id);
  }, [run, done, left > 0]);
  useEffect(() => { if (run && !done && minutes > 0 && left === 0) { /* timer expired */ finish(score, wrong, run.length); } }, [left]);

  const start = () => {
    const sh = [...pool].sort(() => Math.random() - 0.5).slice(0, 20); if (!sh.length) return;
    finished.current = false; setRun(sh); setI(0); setScore(0); setWrong([]); setDone(false); setPick(null); setRevealed(false); setLeft(minutes * 60);
  };
  const answer = (ok: boolean) => {
    const q = run![i]; const ns = score + (ok ? 1 : 0); const nw = ok ? wrong : [...wrong, q]; setScore(ns); setWrong(nw);
    if (i + 1 >= run!.length) finish(ns, nw, run!.length); else { setI(i + 1); setPick(null); setRevealed(false); }
  };
  const addQ = async () => {
    if (!nq.question.trim()) return;
    const options = nq.options.split('\n').map((x) => x.trim()).filter(Boolean);
    let answer: any = nq.answer; if (nq.kind === 'tf') answer = nq.answer === 'true'; if (nq.kind === 'mcq') answer = Math.max(0, Number(nq.answer) || 0);
    await put('questions', { id: uid(), system: system || f || 'medicine', sub, kind: nq.kind, question: nq.question, options, answer, explanation: nq.explanation, created: today() });
    setNq({ ...nq, question: '', options: '', answer: '', explanation: '' });
  };

  if (run) {
    if (done) return (
      <div><h2>{t('score')}: {score}/{run.length}</h2>
        <h3>{t('mistakes')}</h3>{wrong.length === 0 && <p className="muted">—</p>}
        {wrong.map((q) => <div key={q.id} className="card-in"><b dir="auto">{q.question}</b><div dir="auto" className="muted">{q.explanation}</div></div>)}
        <button className="btn primary" onClick={() => setRun(null)}>{t('close')}</button></div>);
    const q = run[i];
    return (
      <div>
        <div className="row"><span className="chip">{i + 1}/{run.length}</span>{minutes > 0 && <span className="chip">⏱ {Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}</span>}</div>
        <h3 dir="auto">{q.question}</h3>
        {(q.kind === 'mcq' || (q.kind === 'case' && q.options?.length > 0)) && q.options.map((o: string, j: number) => (
          <button key={j} dir="auto" className={'opt' + (revealed ? (j === q.answer ? ' right' : j === pick ? ' wrong' : '') : pick === j ? ' sel' : '')} disabled={revealed} onClick={() => { setPick(j); setRevealed(true); }}>{String.fromCharCode(65 + j)}. {o}</button>))}
        {q.kind === 'tf' && [true, false].map((v) => <button key={String(v)} className={'opt' + (revealed ? (v === q.answer ? ' right' : v === pick ? ' wrong' : '') : '')} disabled={revealed} onClick={() => { setPick(v); setRevealed(true); }}>{v ? 'True / درست' : 'False / نادرست'}</button>)}
        {(q.kind === 'short' || (q.kind === 'case' && !q.options?.length)) && !revealed && <button className="btn primary" onClick={() => setRevealed(true)}>{t('showAnswer')}</button>}
        {revealed && (
          <div className="card-in">
            {(q.kind === 'short' || (q.kind === 'case' && !q.options?.length)) && <div dir="auto"><b>{t('answer')}:</b> {String(q.answer)}</div>}
            {q.explanation && <div dir="auto"><b>{t('explanation')}:</b> {q.explanation}</div>}
            {(q.kind === 'short' || (q.kind === 'case' && !q.options?.length))
              ? <div className="row"><button className="btn primary" onClick={() => answer(true)}>{t('iWasRight')}</button><button className="btn" onClick={() => answer(false)}>{t('iWasWrong')}</button></div>
              : <button className="btn primary" onClick={() => answer(pick === q.answer)}>{i + 1 >= run.length ? t('finish') : t('next')}</button>}
          </div>)}
      </div>);
  }
  return (
    <div>
      {!system && <div className="row"><button className={'chip' + (!f ? ' on' : '')} onClick={() => setF('')}>{t('all')}</button>{SYSTEMS.map((x) => <button key={x.id} className={'chip' + (f === x.id ? ' on' : '')} onClick={() => setF(x.id)}>{x[lang]}</button>)}</div>}
      <p className="muted">{pool.length} {t('question')}</p>
      <div className="row"><label>{t('timed')}<input type="number" min={0} value={minutes} onChange={(e) => setMinutes(Math.max(0, Number(e.target.value) || 0))} /></label><button className="btn primary" disabled={!pool.length} onClick={start}>{t('startQuiz')}</button></div>
      {pool.length === 0 && <p className="muted">{t('empty')}</p>}
      <h3>{t('add')}</h3>
      <div className="grid2">
        <label>Type<select value={nq.kind} onChange={(e) => setNq({ ...nq, kind: e.target.value })}><option value="mcq">MCQ</option><option value="tf">True/False</option><option value="short">Short answer</option><option value="case">Clinical case</option></select></label>
        <label>{t('answer')}{nq.kind === 'mcq' ? ' (0,1,2…)' : nq.kind === 'tf' ? ' (true/false)' : ''}<input dir="auto" value={nq.answer} onChange={(e) => setNq({ ...nq, answer: e.target.value })} /></label>
      </div>
      <label>{t('question')}<textarea dir="auto" rows={2} value={nq.question} onChange={(e) => setNq({ ...nq, question: e.target.value })} /></label>
      <label>Options (one per line)<textarea dir="auto" rows={3} value={nq.options} onChange={(e) => setNq({ ...nq, options: e.target.value })} /></label>
      <label>{t('explanation')}<textarea dir="auto" rows={2} value={nq.explanation} onChange={(e) => setNq({ ...nq, explanation: e.target.value })} /></label>
      <button className="btn primary" onClick={addQ}>{t('add')}</button>
      <h3>{t('mistakes')} ({mistakes.filter((m: any) => !m.resolved).length})</h3>
      <button className="btn primary" disabled={!mistakes.some((m: any) => !m.resolved)} onClick={sendMistakes}>✺ {t('analyzeMistakes')}</button>
      <h3>{t('mistakeAnalysis')}</h3>
      <AIResults action="mistakes" system={system} sub={sub} />
      <ul className="list">{mistakes.filter((m: any) => !m.resolved).slice(0, 50).map((m: any) => <li key={m.id}><span dir="auto">{m.question}</span><span className="muted">{m.date}</span><button className="chip" onClick={() => put('mistakes', { ...m, resolved: true })}>✓</button></li>)}</ul>
      <ul className="list">{pool.slice(0, 50).map((q: Q) => <li key={q.id}><span dir="auto">{q.question}</span><button className="chip" onClick={() => del('questions', q.id)}>✕</button></li>)}</ul>
    </div>
  );
}
