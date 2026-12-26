import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Calendar as CalendarIcon,
  CheckCircle2,
  Clock,
  Flame,
  ListChecks,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { del, put, putMany, uid, useStore } from '../db/db';
import { normalizeSystemId, sysById, SYSTEMS } from '../data/galaxy';
import { CurriculumTopic } from '../data/personalCurriculum';
import { useI18n } from '../i18n';
import { buildOfflineDailyPackage } from '../lib/curriculumEngine';
import { usePref } from '../lib/hooks';
import { addDays, addJMonth, jalaliMonthDays, today, toJalali, ymd } from '../lib/util';

type PlannerTab = 'today' | 'week' | 'calendar' | 'habits';
type Priority = 'high' | 'research' | 'skill';

function FocusTimer({ onLogged }: { onLogged?: () => void }) {
  const { t, lang } = useI18n();
  const fa = lang === 'fa';
  const [work, setWork] = useState(25);
  const [brk, setBrk] = useState(5);
  const [mode, setMode] = useState<'work' | 'break'>('work');
  const [left, setLeft] = useState(25 * 60);
  const [run, setRun] = useState(false);
  const [subject, setSubject] = useState('medicine');
  const [savedNotice, setSavedNotice] = useState('');
  const modeRef = useRef(mode);
  modeRef.current = mode;

  useEffect(() => {
    if (!run) return;
    const id = setInterval(() => setLeft((l) => l - 1), 1000);
    return () => clearInterval(id);
  }, [run]);

  useEffect(() => {
    if (left > 0) return;
    if (modeRef.current === 'work') {
      put('sessions', { id: uid(), date: today(), minutes: work, system: subject, kind: 'pomodoro' });
      onLogged?.();
      try {
        if ('Notification' in window && Notification.permission === 'granted') {
          new Notification('LUMI Academy', { body: fa ? 'جلسه تمرکز با موفقیت ثبت شد ✓' : 'Focus session logged ✓' });
        }
      } catch {
        /* ignore */
      }
      setMode('break');
      setLeft(brk * 60);
      setSavedNotice(fa ? `${work} دقیقه تمرکز ثبت شد` : `${work}m focus logged`);
    } else {
      setMode('work');
      setLeft(work * 60);
    }
  }, [left, work, brk, subject, fa, onLogged]);

  const totalSec = (mode === 'work' ? work : brk) * 60;
  const pct = totalSec > 0 ? Math.max(0, Math.min(1, left / totalSec)) : 0;
  const radius = 64;
  const circ = 2 * Math.PI * radius;
  const offset = circ * (1 - pct);
  const sys = sysById(subject);
  const ringColor = mode === 'work' ? sys?.glow || '#B89AFF' : '#5de8d1';

  const mm = String(Math.floor(Math.max(0, left) / 60)).padStart(2, '0');
  const ss = String(Math.max(0, left) % 60).padStart(2, '0');

  const applyPreset = (w: number, b: number) => {
    setRun(false);
    setMode('work');
    setWork(w);
    setBrk(b);
    setLeft(w * 60);
    setSavedNotice('');
  };

  const logElapsedNow = async () => {
    const elapsedMin = Math.max(5, Math.round((totalSec - left) / 60) || work);
    await put('sessions', { id: uid(), date: today(), minutes: elapsedMin, system: subject, kind: 'focus' });
    setSavedNotice(fa ? `${elapsedMin} دقیقه در آمار امروز ثبت شد ✓` : `Logged ${elapsedMin}m ✓`);
    setRun(false);
    setMode('work');
    setLeft(work * 60);
    onLogged?.();
  };

  return (
    <section className="planner-card planner-timer">
      <div className="row between" style={{ marginTop: 0 }}>
        <div>
          <h3 style={{ margin: 0 }}>{fa ? 'تایمر تمرکز و پومودورو' : 'Focus & Pomodoro Studio'}</h3>
          <span className="muted sm">
            {mode === 'work'
              ? fa
                ? 'حالت تمرکز عمیق علمی'
                : 'Deep Study Session'
              : fa
              ? 'استراحت کوتاه و ریکاوری ذهن'
              : 'Short Recovery Break'}
          </span>
        </div>
        <div className="planner-seg">
          <button type="button" className={'chip' + (work === 25 ? ' on' : '')} onClick={() => applyPreset(25, 5)}>
            25/5
          </button>
          <button type="button" className={'chip' + (work === 50 ? ' on' : '')} onClick={() => applyPreset(50, 10)}>
            50/10
          </button>
          <button type="button" className={'chip' + (work === 15 ? ' on' : '')} onClick={() => applyPreset(15, 3)}>
            15/3
          </button>
        </div>
      </div>

      <div className="planner-ring-wrap">
        <svg className="planner-ring" viewBox="0 0 156 156" aria-hidden>
          <circle cx="78" cy="78" r={radius} className="planner-ring-track" />
          <circle
            cx="78"
            cy="78"
            r={radius}
            className="planner-ring-fill"
            style={{
              stroke: ringColor,
              strokeDasharray: circ,
              strokeDashoffset: offset,
            }}
          />
        </svg>
        <div className="planner-ring-center">
          <div className="planner-clock tabular">{mm}:{ss}</div>
          <div className="muted sm">{sys ? sys[lang] : subject}</div>
        </div>
      </div>

      <div className="row center">
        <button
          type="button"
          className="btn primary"
          onClick={() => {
            if (!run && 'Notification' in window && Notification.permission === 'default') {
              Notification.requestPermission();
            }
            setSavedNotice('');
            setRun((r) => !r);
          }}
        >
          {run ? <Pause size={15} /> : <Play size={15} />}
          {run ? t('pause') : t('start')}
        </button>
        <button
          type="button"
          className="btn"
          onClick={() => {
            setRun(false);
            setMode('work');
            setLeft(work * 60);
            setSavedNotice('');
          }}
        >
          <RotateCcw size={15} /> {t('reset')}
        </button>
        <button type="button" className="btn" onClick={logElapsedNow}>
          <CheckCircle2 size={15} /> {fa ? 'ثبت جلسه' : 'Log Now'}
        </button>
      </div>

      <div className="planner-timer-fields">
        <label>
          {fa ? 'آکادمی فعال' : 'Academy'}
          <select value={subject} onChange={(e) => setSubject(e.target.value)}>
            {SYSTEMS.map((s) => (
              <option key={s.id} value={s.id}>
                {s[lang]}
              </option>
            ))}
          </select>
        </label>
        <label>
          {fa ? 'کار (دقیقه)' : 'Focus (min)'}
          <input
            type="number"
            min={1}
            max={120}
            value={work}
            onChange={(e) => {
              const v = Math.max(1, Number(e.target.value) || 25);
              setWork(v);
              if (!run && mode === 'work') setLeft(v * 60);
            }}
          />
        </label>
        <label>
          {fa ? 'استراحت' : 'Break'}
          <input
            type="number"
            min={1}
            max={60}
            value={brk}
            onChange={(e) => setBrk(Math.max(1, Number(e.target.value) || 5))}
          />
        </label>
      </div>
      {savedNotice && <div className="okbox sm" style={{ marginBottom: 0 }}>{savedNotice}</div>}
    </section>
  );
}

export default function PlannerPage({ mode }: { mode: 'planner' | 'calendar' }) {
  const { t, lang } = useI18n();
  const fa = lang === 'fa';
  const tasks = useStore('tasks');
  const habits = useStore('habits');
  const sessions = useStore('sessions');
  const curriculum = useStore('curriculum') as CurriculumTopic[];
  const mistakes = useStore('mistakes');
  const cards = useStore('cards');

  const [tab, setTab] = useState<PlannerTab>(mode === 'calendar' ? 'calendar' : 'today');
  const [date, setDate] = useState(today());
  const [title, setTitle] = useState('');
  const [minutes, setMinutes] = useState(30);
  const [sys, setSys] = useState('medicine');
  const [priority, setPriority] = useState<Priority>('high');
  const [goal, setGoal] = usePref('goal', '90');
  const [habit, setHabit] = useState('');
  const [customMin, setCustomMin] = useState(25);
  const [feedback, setFeedback] = useState('');

  const [cursor, setCursor] = useState(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });
  const [calType, setCalType] = usePref('calendar', 'jalali');
  const [jc, setJc] = useState(() => {
    const j = toJalali(new Date());
    return { y: j.y, m: j.m };
  });

  useEffect(() => {
    setTab(mode === 'calendar' ? 'calendar' : 'today');
  }, [mode]);

  const loc = lang === 'fa' ? 'fa-IR' : 'en-US';
  const nf = useMemo(() => new Intl.NumberFormat(fa ? 'fa-IR' : 'en-US'), [fa]);
  const todayStr = today();

  const todayMinutes = useMemo(
    () => sessions.filter((s: any) => s.date === todayStr).reduce((a: number, s: any) => a + (Number(s.minutes) || 0), 0),
    [sessions, todayStr]
  );
  const goalNum = Math.max(15, Number(goal) || 90);
  const goalPct = Math.min(100, Math.round((todayMinutes / goalNum) * 100));

  const priorityMeta: Record<Priority, { fa: string; en: string; cls: string }> = {
    high: { fa: 'اولویت بالینی / فوری', en: 'Clinical Priority', cls: 'prio-high' },
    research: { fa: 'پژوهش / دکترا', en: 'Research & PhD', cls: 'prio-research' },
    skill: { fa: 'مهارت / زبان', en: 'Skill & Language', cls: 'prio-skill' },
  };

  const addTask = async (targetDate = date) => {
    if (!title.trim()) return;
    await put('tasks', {
      id: uid(),
      date: targetDate,
      title: title.trim(),
      minutes: Math.max(5, Number(minutes) || 30),
      system: sys,
      priority,
      done: false,
    });
    setTitle('');
  };

  const toggleTask = (k: any) =>
    put('tasks', { ...k, done: !k.done, doneAt: !k.done ? todayStr : undefined });

  const quickLog = async (mins: number, sysId = sys) => {
    await put('sessions', { id: uid(), date: todayStr, minutes: mins, system: sysId, kind: 'quick' });
    setFeedback(fa ? `+${nf.format(mins)} دقیقه به مطالعه امروز اضافه شد` : `+${mins}m logged today`);
    setTimeout(() => setFeedback(''), 2800);
  };

  const importDailyPlan = async () => {
    let blocks: Array<{ system: string; titleFa: string; titleEn: string; allocatedMin: number }> = [];
    try {
      const saved = localStorage.getItem('lumi.daily.v1');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed?.date === todayStr && Array.isArray(parsed?.blocks)) {
          blocks = parsed.blocks;
        }
      }
    } catch {
      /* ignore */
    }
    if (blocks.length === 0) {
      const pkg = buildOfflineDailyPackage({
        curriculum,
        mistakes,
        cards,
        todayStr,
        budgetMin: goalNum,
      });
      blocks = pkg.blocks;
    }
    const existingTitles = new Set(tasks.filter((k: any) => k.date === todayStr).map((k: any) => k.title));
    const newTasks = blocks
      .map((b) => ({
        id: uid(),
        date: todayStr,
        title: fa ? b.titleFa : b.titleEn,
        minutes: b.allocatedMin || 15,
        system: normalizeSystemId(b.system),
        priority: b.system === 'medicine' || b.system === 'aesthetic' ? 'high' : b.system === 'ai' || b.system === 'biomedical' ? 'research' : 'skill',
        done: false,
      }))
      .filter((tItem) => !existingTitles.has(tItem.title));

    if (newTasks.length > 0) {
      await putMany('tasks', newTasks);
      setFeedback(fa ? `${nf.format(newTasks.length)} برنامه از موتور هوشمند امروز اضافه شد` : `Imported ${newTasks.length} blocks`);
    } else {
      setFeedback(fa ? 'تمام بخش‌های برنامه امروز از قبل در لیست هستند' : 'Today blocks already in planner');
    }
    setTimeout(() => setFeedback(''), 3000);
  };

  const dayTasks = (d: string) => tasks.filter((k: any) => k.date === d);
  const todayTasks = dayTasks(todayStr);
  const todayDoneCount = todayTasks.filter((k: any) => k.done).length;
  const habitsDoneToday = habits.filter((h: any) => Array.isArray(h.days) && h.days.includes(todayStr)).length;

  const renderTaskList = (d: string) => {
    const list = dayTasks(d);
    if (list.length === 0) {
      return (
        <div className="planner-empty">
          <p className="muted sm" style={{ margin: 0 }}>
            {fa ? 'هنوز تسکی برای این روز ثبت نشده است.' : 'No tasks scheduled for this date.'}
          </p>
          <button type="button" className="btn sm" onClick={importDailyPlan}>
            <Sparkles size={14} /> {fa ? 'دریافت برنامه هوشمند امروز' : 'Import Today’s Smart Plan'}
          </button>
        </div>
      );
    }
    return (
      <div className="planner-task-list">
        {list.map((k: any) => {
          const s = sysById(normalizeSystemId(k.system));
          const pr = priorityMeta[(k.priority as Priority) || 'high'] || priorityMeta.high;
          return (
            <div key={k.id} className={'planner-task-row' + (k.done ? ' done' : '')}>
              <label className="chk" style={{ flex: 1, minWidth: 0 }}>
                <input type="checkbox" checked={!!k.done} onChange={() => toggleTask(k)} />
                <span className="planner-dot" style={{ background: s?.glow || '#B89AFF' }} />
                <span dir="auto" className="planner-task-title">{k.title}</span>
              </label>
              <div className="planner-task-meta">
                <span className="muted sm">{s ? s[lang] : k.system}</span>
                <span className={`planner-prio ${pr.cls}`}>{fa ? pr.fa : pr.en}</span>
                <span className="tabular sm" style={{ color: '#fff' }}>{nf.format(k.minutes)} {t('min')}</span>
                {!k.done && (
                  <button
                    type="button"
                    className="btn sm"
                    title={fa ? 'تکمیل و ثبت زمان در آمار' : 'Complete & log time'}
                    onClick={async () => {
                      await toggleTask(k);
                      await quickLog(Number(k.minutes) || 20, normalizeSystemId(k.system));
                    }}
                  >
                    <CheckCircle2 size={13} />
                  </button>
                )}
                <button type="button" className="btn sm danger" onClick={() => del('tasks', k.id)} aria-label="Delete task">
                  <Trash2 size={13} />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    );
  };

  const renderAddTaskForm = (targetDate = date) => (
    <div className="planner-card">
      <div className="row between" style={{ marginTop: 0 }}>
        <strong><Plus size={15} style={{ display: 'inline', verticalAlign: 'middle', marginInlineEnd: 4 }} />{fa ? 'افزودن برنامه / تسک جدید' : 'Schedule Study Task'}</strong>
        <button type="button" className="btn sm" onClick={importDailyPlan}>
          <Sparkles size={13} /> {fa ? 'ایمپورت از موتور روزانه' : 'Import 7-Track Plan'}
        </button>
      </div>
      <div className="planner-form-grid">
        <input
          dir="auto"
          placeholder={fa ? 'عنوان تسک (مثلاً: مرور گایدلاین ADA دیابت یا ۵ تست پایتون)...' : 'Task title...'}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && addTask(targetDate)}
        />
        <select value={sys} onChange={(e) => setSys(e.target.value)}>
          {SYSTEMS.map((s) => (
            <option key={s.id} value={s.id}>
              {s[lang]}
            </option>
          ))}
        </select>
        <select value={priority} onChange={(e) => setPriority(e.target.value as Priority)}>
          <option value="high">{priorityMeta.high[lang]}</option>
          <option value="research">{priorityMeta.research[lang]}</option>
          <option value="skill">{priorityMeta.skill[lang]}</option>
        </select>
        <input type="date" value={targetDate} onChange={(e) => setDate(e.target.value)} />
      </div>
      <div className="row between" style={{ marginBottom: 0 }}>
        <div className="row" style={{ margin: 0 }}>
          <span className="muted sm">{fa ? 'مدت:' : 'Duration:'}</span>
          {[15, 30, 45, 60].map((m) => (
            <button key={m} type="button" className={'chip' + (minutes === m ? ' on' : '')} onClick={() => setMinutes(m)}>
              {nf.format(m)} {t('min')}
            </button>
          ))}
        </div>
        <button type="button" className="btn primary" disabled={!title.trim()} onClick={() => addTask(targetDate)}>
          <Plus size={15} /> {t('add')}
        </button>
      </div>
    </div>
  );

  const last7Days = useMemo(() => Array.from({ length: 7 }, (_, i) => addDays(todayStr, i - 6)), [todayStr]);
  const weekDays = useMemo(() => Array.from({ length: 7 }, (_, i) => addDays(date, i)), [date]);

  const jal = lang === 'fa' && calType === 'jalali';
  const y = cursor.getFullYear(),
    m = cursor.getMonth();
  let calDates: Date[] = [];
  let calHead = '';
  let calFirst = 0;
  if (jal) {
    calDates = jalaliMonthDays(jc.y, jc.m);
    calHead = calDates[0].toLocaleDateString('fa-IR-u-ca-persian', { month: 'long', year: 'numeric' });
    calFirst = (calDates[0].getDay() + 1) % 7;
  } else {
    calDates = Array.from({ length: new Date(y, m + 1, 0).getDate() }, (_, i) => new Date(y, m, i + 1, 12));
    calHead = cursor.toLocaleDateString(loc, { month: 'long', year: 'numeric' });
    calFirst = new Date(y, m, 1).getDay();
  }
  const calCells = [...Array(calFirst).fill(null), ...calDates.map(ymd)];
  const dayLabel = (d: string) => {
    const dt = new Date(d + 'T12:00:00');
    return jal ? String(toJalali(dt).d).replace(/\d/g, (c) => '۰۱۲۳۴۵۶۷۸۹'[+c]) : String(dt.getDate());
  };
  const calPrev = () => (jal ? setJc(addJMonth(jc, -1)) : setCursor(new Date(y, m - 1, 1)));
  const calNext = () => (jal ? setJc(addJMonth(jc, 1)) : setCursor(new Date(y, m + 1, 1)));
  const calWeekdays = jal ? ['ش', 'ی', 'د', 'س', 'چ', 'پ', 'ج'] : ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

  return (
    <div className="planner-shell">
      {/* Top KPI & Goal Command Strip */}
      <div className="planner-hero-strip">
        <div className="planner-kpi-box">
          <div className="planner-mini-ring" aria-hidden>
            <svg viewBox="0 0 48 48">
              <circle cx="24" cy="24" r="20" className="planner-ring-track" />
              <circle
                cx="24"
                cy="24"
                r="20"
                className="planner-ring-fill"
                style={{
                  stroke: '#B89AFF',
                  strokeDasharray: 2 * Math.PI * 20,
                  strokeDashoffset: 2 * Math.PI * 20 * (1 - goalPct / 100),
                }}
              />
            </svg>
            <span className="tabular">{nf.format(goalPct)}%</span>
          </div>
          <div>
            <small className="muted">{fa ? 'هدف مطالعه امروز' : 'Today Goal'}</small>
            <div className="tabular" style={{ fontSize: 18, fontWeight: 700, color: '#fff' }}>
              {nf.format(todayMinutes)} / {nf.format(goalNum)} {t('min')}
            </div>
            <div className="row" style={{ margin: '4px 0 0' }}>
              {[60, 90, 120].map((g) => (
                <button key={g} type="button" className={'chip' + (goalNum === g ? ' on' : '')} onClick={() => setGoal(String(g))}>
                  {nf.format(g)}{fa ? 'د' : 'm'}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="planner-kpi-box">
          <div>
            <small className="muted">{fa ? 'تسک‌های امروز' : 'Today Tasks'}</small>
            <div className="tabular" style={{ fontSize: 20, fontWeight: 700, color: '#fff' }}>
              {nf.format(todayDoneCount)} / {nf.format(todayTasks.length)}
            </div>
            <span className="muted sm">{fa ? 'تکمیل‌شده امروز' : 'Completed today'}</span>
          </div>
        </div>

        <div className="planner-kpi-box">
          <div>
            <small className="muted">{fa ? 'عادت‌های روزانه' : 'Daily Habits'}</small>
            <div className="tabular" style={{ fontSize: 20, fontWeight: 700, color: '#fff' }}>
              {nf.format(habitsDoneToday)} / {nf.format(habits.length)}
            </div>
            <span className="muted sm">{fa ? 'انجام‌شده امروز' : 'Checked today'}</span>
          </div>
        </div>

        <div className="planner-kpi-box" style={{ flexDirection: 'column', alignItems: 'stretch', gap: 6 }}>
          <small className="muted">{fa ? 'ثبت سریع زمان مطالعه' : 'Quick Log Study'}</small>
          <div className="row" style={{ margin: 0 }}>
            {[15, 30, 45].map((mVal) => (
              <button key={mVal} type="button" className="btn sm" onClick={() => quickLog(mVal)}>
                +{nf.format(mVal)}{fa ? 'د' : 'm'}
              </button>
            ))}
          </div>
          <div className="row" style={{ margin: 0 }}>
            <input
              type="number"
              min={1}
              max={300}
              value={customMin}
              onChange={(e) => setCustomMin(Math.max(1, Number(e.target.value) || 25))}
              style={{ width: 68, padding: '4px 8px', fontSize: 13 }}
            />
            <button type="button" className="btn sm primary" onClick={() => quickLog(customMin)}>
              {fa ? 'ثبت دستی' : 'Log'}
            </button>
          </div>
        </div>
      </div>

      {feedback && <div className="okbox sm">{feedback}</div>}

      {/* Mode Switcher */}
      <div className="tabs">
        <button type="button" className={'chip' + (tab === 'today' ? ' on' : '')} onClick={() => setTab('today')}>
          <Clock size={13} style={{ display: 'inline', verticalAlign: 'middle', marginInlineEnd: 4 }} />
          {fa ? 'امروز و تایمر تمرکز' : 'Today & Focus Timer'}
        </button>
        <button type="button" className={'chip' + (tab === 'week' ? ' on' : '')} onClick={() => setTab('week')}>
          <ListChecks size={13} style={{ display: 'inline', verticalAlign: 'middle', marginInlineEnd: 4 }} />
          {fa ? 'برنامه هفتگی' : 'Weekly Plan'}
        </button>
        <button type="button" className={'chip' + (tab === 'calendar' ? ' on' : '')} onClick={() => setTab('calendar')}>
          <CalendarIcon size={13} style={{ display: 'inline', verticalAlign: 'middle', marginInlineEnd: 4 }} />
          {fa ? 'تقویم شمسی و میلادی' : 'Jalali & Gregorian Calendar'}
        </button>
        <button type="button" className={'chip' + (tab === 'habits' ? ' on' : '')} onClick={() => setTab('habits')}>
          <Flame size={13} style={{ display: 'inline', verticalAlign: 'middle', marginInlineEnd: 4 }} />
          {fa ? 'عادت‌ها و روتین روزانه' : 'Habits & Streaks'}
        </button>
      </div>

      {tab === 'today' && (
        <div className="planner-two-col">
          <FocusTimer />
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {renderAddTaskForm(todayStr)}
            <section className="planner-card">
              <div className="row between" style={{ marginTop: 0 }}>
                <h3 style={{ margin: 0 }}>
                  {new Date(todayStr + 'T12:00:00').toLocaleDateString(jal ? 'fa-IR-u-ca-persian' : loc, {
                    weekday: 'long',
                    day: 'numeric',
                    month: 'long',
                  })}
                </h3>
                <span className="muted sm tabular">{nf.format(todayTasks.reduce((a: number, x: any) => a + (Number(x.minutes) || 0), 0))} {t('min')}</span>
              </div>
              {renderTaskList(todayStr)}
            </section>
          </div>
        </div>
      )}

      {tab === 'week' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {renderAddTaskForm(date)}
          <div className="planner-week-grid">
            {weekDays.map((d) => {
              const dt = new Date(d + 'T12:00:00');
              const dTasks = dayTasks(d);
              const totalM = dTasks.reduce((a: number, x: any) => a + (Number(x.minutes) || 0), 0);
              const isToday = d === todayStr;
              return (
                <div key={d} className={'planner-card' + (isToday ? ' planner-today-card' : '')}>
                  <div className="row between" style={{ marginTop: 0 }}>
                    <b>
                      {dt.toLocaleDateString(jal ? 'fa-IR-u-ca-persian' : loc, {
                        weekday: 'short',
                        day: 'numeric',
                        month: 'short',
                      })}
                    </b>
                    <span className="muted sm tabular">{nf.format(totalM)} {t('min')}</span>
                  </div>
                  {dTasks.length === 0 ? (
                    <p className="muted sm">{fa ? 'خالی' : 'Free'}</p>
                  ) : (
                    <ul className="list">
                      {dTasks.map((k: any) => (
                        <li key={k.id}>
                          <label className="chk" style={{ flex: 1 }}>
                            <input type="checkbox" checked={!!k.done} onChange={() => toggleTask(k)} />
                            <span dir="auto" style={{ textDecoration: k.done ? 'line-through' : 'none', fontSize: 13 }}>{k.title}</span>
                          </label>
                          <button type="button" className="chip" onClick={() => del('tasks', k.id)}>✕</button>
                        </li>
                      ))}
                    </ul>
                  )}
                  <button type="button" className="btn sm" onClick={() => { setDate(d); setTab('calendar'); }}>
                    <Plus size={12} /> {fa ? 'مدیریت این روز' : 'Manage Day'}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {tab === 'calendar' && (
        <div className="planner-two-col">
          <section className="planner-card">
            <div className="row between" style={{ marginTop: 0 }}>
              <div className="row" style={{ margin: 0 }}>
                <button type="button" className="btn sm" onClick={calPrev}>‹</button>
                <b>{calHead}</b>
                <button type="button" className="btn sm" onClick={calNext}>›</button>
              </div>
              {lang === 'fa' && (
                <button type="button" className="chip" onClick={() => setCalType(jal ? 'gregorian' : 'jalali')}>
                  {jal ? 'تغییر به میلادی' : 'تغییر به شمسی'}
                </button>
              )}
            </div>
            <div className="cal">
              {calWeekdays.map((w, i) => (
                <small key={'w' + i} className="muted" style={{ textAlign: 'center', fontWeight: 600 }}>
                  {w}
                </small>
              ))}
              {calCells.map((d, i) =>
                d ? (
                  <button
                    type="button"
                    key={i}
                    className={'cal-day tabular' + (d === date ? ' sel' : '') + (d === todayStr ? ' today' : '')}
                    onClick={() => setDate(d)}
                  >
                    {dayLabel(d)}
                    {dayTasks(d).length > 0 && <i>{nf.format(dayTasks(d).length)}</i>}
                  </button>
                ) : (
                  <span key={i} />
                )
              )}
            </div>
          </section>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <section className="planner-card">
              <h3 style={{ marginTop: 0 }}>
                {new Date(date + 'T12:00:00').toLocaleDateString(jal ? 'fa-IR-u-ca-persian' : loc, {
                  weekday: 'long',
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric',
                })}
              </h3>
              {renderTaskList(date)}
            </section>
            {renderAddTaskForm(date)}
          </div>
        </div>
      )}

      {tab === 'habits' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div className="planner-card">
            <h3 style={{ marginTop: 0 }}>{fa ? 'افزودن عادت روزانه پایدار' : 'Add Daily Habit'}</h3>
            <div className="row" style={{ marginBottom: 0 }}>
              <input
                dir="auto"
                style={{ flex: 1 }}
                value={habit}
                onChange={(e) => setHabit(e.target.value)}
                placeholder={fa ? 'مثلاً: ۳۰ دقیقه زبان انگلیسی / ۱۵ دقیقه اسپانیایی / ۱ مقاله Scoping Review...' : 'Habit name...'}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && habit.trim()) {
                    put('habits', { id: uid(), title: habit.trim(), days: [] });
                    setHabit('');
                  }
                }}
              />
              <button
                type="button"
                className="btn primary"
                disabled={!habit.trim()}
                onClick={() => {
                  if (habit.trim()) {
                    put('habits', { id: uid(), title: habit.trim(), days: [] });
                    setHabit('');
                  }
                }}
              >
                <Plus size={15} /> {t('add')}
              </button>
            </div>
          </div>

          {habits.length === 0 && (
            <div className="planner-card">
              <p className="muted sm" style={{ margin: 0 }}>
                {fa ? 'هنوز عادتی تعریف نکرده‌اید. از کادر بالا اولین روتین علمی یا زبانی روزانه را اضافه کنید.' : 'No habits yet. Add your first daily habit above.'}
              </p>
            </div>
          )}

          <div className="planner-week-grid">
            {habits.map((h: any) => {
              const days: string[] = Array.isArray(h.days) ? h.days : [];
              const doneToday = days.includes(todayStr);
              const toggleDay = (dStr: string) =>
                put('habits', {
                  ...h,
                  days: days.includes(dStr) ? days.filter((x) => x !== dStr) : [...days, dStr],
                });
              return (
                <div key={h.id} className="planner-card">
                  <div className="row between" style={{ marginTop: 0 }}>
                    <b dir="auto">{h.title}</b>
                    <div className="row" style={{ margin: 0 }}>
                      <span className="tabular sm" style={{ color: '#e0c080' }}>{nf.format(days.length)} {fa ? 'روز' : 'd'}</span>
                      <button type="button" className="btn sm danger" onClick={() => del('habits', h.id)}>
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                  <div className="habit-strip">
                    {last7Days.map((dStr) => {
                      const active = days.includes(dStr);
                      const dt = new Date(dStr + 'T12:00:00');
                      const lbl = dt.toLocaleDateString(jal ? 'fa-IR-u-ca-persian' : loc, { weekday: 'narrow' });
                      return (
                        <button
                          key={dStr}
                          type="button"
                          className={'habit-day' + (active ? ' on' : '') + (dStr === todayStr ? ' today' : '')}
                          onClick={() => toggleDay(dStr)}
                          title={dStr}
                        >
                          <span>{lbl}</span>
                        </button>
                      );
                    })}
                  </div>
                  <button
                    type="button"
                    className={'btn sm' + (doneToday ? ' primary' : '')}
                    onClick={() => toggleDay(todayStr)}
                  >
                    <CheckCircle2 size={14} /> {doneToday ? (fa ? 'امروز انجام شد ✓' : 'Done Today ✓') : fa ? 'تیک امروز' : 'Check Today'}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
