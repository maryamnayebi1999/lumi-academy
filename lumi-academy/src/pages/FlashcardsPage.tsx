import { useMemo, useState } from 'react';
import { del, put, uid, useStore } from '../db/db';
import { SYSTEMS } from '../data/galaxy';
import { useI18n } from '../i18n';
import { newSM2, review } from '../lib/sm2';
import { today } from '../lib/util';

export default function FlashcardsPage({ system = '', sub = '' }: { system?: string; sub?: string }) {
  const { t, lang } = useI18n(); const cards = useStore('cards');
  const [f, setF] = useState(system); const [show, setShow] = useState(false); const [front, setFront] = useState(''); const [back, setBack] = useState(''); const [s, setS] = useState(system || 'medicine');
  const scoped = useMemo(() => cards.filter((c: any) => (!f || c.system === f) && (!sub || c.sub === sub)), [cards, f, sub]);
  const dueList = useMemo(() => scoped.filter((c: any) => c.due <= today()).sort((a: any, b: any) => a.due.localeCompare(b.due)), [scoped]);
  const cur: any = dueList[0];
  const grade = async (q: 1 | 3 | 4 | 5) => {
    if (!cur) return; const n = review({ ease: cur.ease, interval: cur.interval, reps: cur.reps, due: cur.due }, q);
    await put('cards', { ...cur, ...n });
    await put('results', { id: uid(), kind: 'review', date: today(), system: cur.system, sub: cur.sub, ok: q >= 3, score: q >= 3 ? 1 : 0, total: 1 });
    setShow(false);
  };
  const add = async () => { if (!front.trim() || !back.trim()) return; await put('cards', { id: uid(), system: s, sub, front: front.trim(), back: back.trim(), ...newSM2(), created: today() }); setFront(''); setBack(''); };
  return (
    <div>
      {!system && <div className="row"><button className={'chip' + (!f ? ' on' : '')} onClick={() => setF('')}>{t('all')}</button>{SYSTEMS.map((x) => <button key={x.id} className={'chip' + (f === x.id ? ' on' : '')} onClick={() => setF(x.id)}>{x[lang]}</button>)}</div>}
      <p className="muted">{t('due')}: {dueList.length} · {scoped.length} total</p>
      <div className="flash glass-in" onClick={() => cur && setShow(true)}>
        {cur ? <><div className="flash-face" dir="auto">{cur.front}</div>{show && <div className="flash-back" dir="auto">{cur.back}</div>}</> : <div className="muted">{scoped.length ? t('noDue') : t('empty')}</div>}
      </div>
      {cur && (show
        ? <div className="row center"><button className="btn" onClick={() => grade(1)}>{t('again')}</button><button className="btn" onClick={() => grade(3)}>{t('hard')}</button><button className="btn primary" onClick={() => grade(4)}>{t('good')}</button><button className="btn" onClick={() => grade(5)}>{t('easy')}</button></div>
        : <div className="row center"><button className="btn primary" onClick={() => setShow(true)}>{t('showAnswer')}</button></div>)}
      <h3>{t('add')}</h3>
      <div className="grid2">
        <label>{t('flashFront')}<textarea dir="auto" rows={2} value={front} onChange={(e) => setFront(e.target.value)} /></label>
        <label>{t('flashBack')}<textarea dir="auto" rows={2} value={back} onChange={(e) => setBack(e.target.value)} /></label>
      </div>
      {!system && <label>{t('subject')}<select value={s} onChange={(e) => setS(e.target.value)}>{SYSTEMS.map((x) => <option key={x.id} value={x.id}>{x[lang]}</option>)}</select></label>}
      <button className="btn primary" onClick={add}>{t('add')}</button>
      <h3>{t('nav.flashcards')}</h3>
      {scoped.length === 0 && <p className="muted">{t('empty')}</p>}
      <ul className="list">{scoped.slice(0, 100).map((c: any) => <li key={c.id}><span dir="auto">{c.front}</span><span className="muted">{c.due}</span><button className="chip" onClick={() => del('cards', c.id)}>✕</button></li>)}</ul>
    </div>
  );
}
