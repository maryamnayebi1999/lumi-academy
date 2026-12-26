import { useEffect, useRef, useState } from 'react';
import { del, put, uid, useStore } from '../db/db';
import { SYSTEMS } from '../data/galaxy';
import { useI18n } from '../i18n';
import { usePref } from '../lib/hooks';
import { addDays, addJMonth, jalaliMonthDays, today, toJalali, ymd } from '../lib/util';

function Pomodoro() {
  const { t } = useI18n(); const [work, setWork] = useState(25); const [brk, setBrk] = useState(5); const [mode, setMode] = useState<'work' | 'break'>('work');
  const [left, setLeft] = useState(25 * 60); const [run, setRun] = useState(false); const [subject, setSubject] = useState('medicine'); const { lang } = useI18n();
  const modeRef = useRef(mode); modeRef.current = mode;
  useEffect(() => {
    if (!run) return;
    const id = setInterval(() => setLeft((l) => l - 1), 1000); return () => clearInterval(id);
  }, [run]);
  useEffect(() => {
    if (left > 0) return;
    if (modeRef.current === 'work') {
      put('sessions', { id: uid(), date: today(), minutes: work, system: subject, kind: 'pomodoro' });
      try { if ('Notification' in window && Notification.permission === 'granted') new Notification('LUMI', { body: 'Pomodoro ✓' }); } catch { /* ignore */ }
      setMode('break'); setLeft(brk * 60);
    } else { setMode('work'); setLeft(work * 60); }
  }, [left]);
  const mm = String(Math.floor(Math.max(0, left) / 60)).padStart(2, '0'), ss = String(Math.max(0, left) % 60).padStart(2, '0');
  return (
    <div className="pomo glass-in">
      <div className="pomo-time">{mm}:{ss}</div><div className="muted">{mode === 'work' ? t('pomodoro') : '☕'}</div>
      <div className="row center">
        <button className="btn primary" onClick={() => { if (!run && 'Notification' in window && Notification.permission === 'default') Notification.requestPermission(); setRun(!run); }}>{run ? t('pause') : t('start')}</button>
        <button className="btn" onClick={() => { setRun(false); setMode('work'); setLeft(work * 60); }}>{t('reset')}</button>
      </div>
      <div className="row center">
        <label>25<input type="number" min={1} max={120} value={work} onChange={(e) => { const v = Math.max(1, Number(e.target.value) || 25); setWork(v); if (!run && mode === 'work') setLeft(v * 60); }} /></label>
        <label>5<input type="number" min={1} max={60} value={brk} onChange={(e) => setBrk(Math.max(1, Number(e.target.value) || 5))} /></label>
        <select value={subject} onChange={(e) => setSubject(e.target.value)}>{SYSTEMS.map((s) => <option key={s.id} value={s.id}>{s[lang]}</option>)}</select>
      </div>
    </div>
  );
}

export default function PlannerPage({ mode }: { mode: 'planner' | 'calendar' }) {
  const { t, lang } = useI18n(); const tasks = useStore('tasks'); const habits = useStore('habits'); const sessions = useStore('sessions');
  const [date, setDate] = useState(today()); const [title, setTitle] = useState(''); const [minutes, setMinutes] = useState(30); const [sys, setSys] = useState('medicine');
  const [goal, setGoal] = usePref('goal', '60'); const [view, setView] = useState<'day' | 'week'>('day'); const [habit, setHabit] = useState('');
  const [logMin, setLogMin] = useState(30); const [cursor, setCursor] = useState(() => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), 1); });
  const loc = lang === 'fa' ? 'fa-IR' : 'en-US';
  const [calType, setCalType] = usePref('calendar', 'jalali'); const [jc, setJc] = useState(() => { const j = toJalali(new Date()); return { y: j.y, m: j.m }; });

  const add = async () => { if (!title.trim()) return; await put('tasks', { id: uid(), date, title: title.trim(), minutes, system: sys, done: false }); setTitle(''); };
  const toggle = (k: any) => put('tasks', { ...k, done: !k.done, doneAt: !k.done ? today() : undefined });
  const dayTasks = (d: string) => tasks.filter((k: any) => k.date === d);
  const TaskList = ({ d }: { d: string }) => <ul className="list">{dayTasks(d).length === 0 && <li className="muted">{t('empty')}</li>}{dayTasks(d).map((k: any) => <li key={k.id}><label className="chk"><input type="checkbox" checked={!!k.done} onChange={() => toggle(k)} /><span dir="auto" style={{ textDecoration: k.done ? 'line-through' : 'none' }}>{k.title}</span></label><span className="muted">{k.minutes} {t('min')}</span><button className="chip" onClick={() => del('tasks', k.id)}>✕</button></li>)}</ul>;

  const addForm = (
    <div className="glass-in">
      <div className="row"><input type="date" value={date} onChange={(e) => setDate(e.target.value)} /><input dir="auto" placeholder={t('title')} value={title} onChange={(e) => setTitle(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && add()} /></div>
      <div className="row"><input type="number" min={5} value={minutes} onChange={(e) => setMinutes(Number(e.target.value) || 30)} /><select value={sys} onChange={(e) => setSys(e.target.value)}>{SYSTEMS.map((s) => <option key={s.id} value={s.id}>{s[lang]}</option>)}</select><button className="btn primary" onClick={add}>{t('add')}</button></div>
    </div>);

  if (mode === 'calendar') {
    const jal = lang === 'fa' && calType === 'jalali';
    const y = cursor.getFullYear(), m = cursor.getMonth();
    let dates: Date[]; let head: string; let first: number;
    if (jal) {
      dates = jalaliMonthDays(jc.y, jc.m); head = dates[0].toLocaleDateString('fa-IR-u-ca-persian', { month: 'long', year: 'numeric' });
      first = (dates[0].getDay() + 1) % 7; // Saturday-first week
    } else {
      dates = Array.from({ length: new Date(y, m + 1, 0).getDate() }, (_, i) => new Date(y, m, i + 1, 12)); head = cursor.toLocaleDateString(loc, { month: 'long', year: 'numeric' }); first = new Date(y, m, 1).getDay();
    }
    const cells = [...Array(first).fill(null), ...dates.map(ymd)];
    const dayLabel = (d: string) => { const dt = new Date(d + 'T12:00:00'); return jal ? String(toJalali(dt).d).replace(/\d/g, (c) => '۰۱۲۳۴۵۶۷۸۹'[+c]) : String(dt.getDate()); };
    const prev = () => (jal ? setJc(addJMonth(jc, -1)) : setCursor(new Date(y, m - 1, 1))); const next = () => (jal ? setJc(addJMonth(jc, 1)) : setCursor(new Date(y, m + 1, 1)));
    const wk = jal ? ['ش', 'ی', 'د', 'س', 'چ', 'پ', 'ج'] : ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
    return (
      <div>
        <div className="row center"><button className="btn sm" onClick={prev}>‹</button><b>{head}</b><button className="btn sm" onClick={next}>›</button>
          {lang === 'fa' && <button className="chip" onClick={() => setCalType(jal ? 'gregorian' : 'jalali')}>{jal ? 'میلادی' : 'شمسی'}</button>}</div>
        <div className="cal">{wk.map((w, i) => <small key={'w' + i} className="muted" style={{ textAlign: 'center' }}>{w}</small>)}{cells.map((d, i) => d ? <button key={i} className={'cal-day' + (d === date ? ' sel' : '') + (d === today() ? ' today' : '')} onClick={() => setDate(d)}>{dayLabel(d)}{dayTasks(d).length > 0 && <i>{dayTasks(d).length}</i>}</button> : <span key={i} />)}</div>
        <h3>{new Date(date + 'T12:00:00').toLocaleDateString(jal ? 'fa-IR-u-ca-persian' : loc, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</h3><TaskList d={date} />{addForm}
      </div>);
  }
  const week = Array.from({ length: 7 }, (_, i) => addDays(date, i));
  const logSession = () => put('sessions', { id: uid(), date: today(), minutes: logMin, system: sys, kind: 'manual' });
  const tm = sessions.filter((s: any) => s.date === today()).reduce((a: number, s: any) => a + s.minutes, 0);
  return (
    <div>
      <div className="grid2">
        <Pomodoro />
        <div className="glass-in"><h3>{t('goals')}</h3><label>{t('dailyGoal')}<input type="number" min={5} value={goal} onChange={(e) => setGoal(String(Math.max(5, Number(e.target.value) || 60)))} /></label>
          <div className="bar"><i style={{ width: Math.min(100, (tm / (Number(goal) || 60)) * 100) + '%' }} /></div><div className="muted">{tm}/{goal} {t('min')}</div>
          <h3>{t('logSession')}</h3><div className="row"><input type="number" min={1} value={logMin} onChange={(e) => setLogMin(Number(e.target.value) || 1)} /><button className="btn" onClick={logSession}>{t('add')}</button></div></div>
      </div>
      <div className="row"><button className={'chip' + (view === 'day' ? ' on' : '')} onClick={() => setView('day')}>{t('today')}</button><button className={'chip' + (view === 'week' ? ' on' : '')} onClick={() => setView('week')}>{t('week')}</button></div>
      {addForm}
      {view === 'day' ? <><h3>{new Date(date + 'T12:00:00').toLocaleDateString(loc, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</h3><TaskList d={date} /></> : <div className="week">{week.map((d) => <div key={d} className="glass-in"><b>{new Date(d + 'T12:00:00').toLocaleDateString(loc, { weekday: 'short', day: 'numeric' })}</b><TaskList d={d} /></div>)}</div>}
      <h3>{t('habits')}</h3>
      <div className="row"><input dir="auto" value={habit} onChange={(e) => setHabit(e.target.value)} placeholder={t('title')} /><button className="btn" onClick={() => { if (habit.trim()) { put('habits', { id: uid(), title: habit.trim(), days: [] }); setHabit(''); } }}>{t('add')}</button></div>
      <ul className="list">{habits.map((h: any) => <li key={h.id}><label className="chk"><input type="checkbox" checked={h.days.includes(today())} onChange={() => put('habits', { ...h, days: h.days.includes(today()) ? h.days.filter((x: string) => x !== today()) : [...h.days, today()] })} /> <span dir="auto">{h.title}</span></label><span className="muted">🔥 {h.days.length}</span><button className="chip" onClick={() => del('habits', h.id)}>✕</button></li>)}</ul>
    </div>
  );
}
