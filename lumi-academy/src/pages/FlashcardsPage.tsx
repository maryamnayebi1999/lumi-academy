import { useEffect, useMemo, useState } from 'react';
import {
  Gamepad2,
  HelpCircle,
  Orbit,
  RotateCcw,
  Sparkles,
  Trash2,
  Volume2,
} from 'lucide-react';
import { del, put, putMany, uid, useStore } from '../db/db';
import { normalizeSystemId, sysById, SYSTEMS } from '../data/galaxy';
import { resolveLessonImage } from '../data/seedContent';
import { useI18n } from '../i18n';
import { newSM2, review } from '../lib/sm2';
import { today } from '../lib/util';
import { addXP, openAIDock } from '../lib/aiBus';
import { GameArcade } from '../components/GameArcade';

export default function FlashcardsPage({ system = '', sub = '' }: { system?: string; sub?: string }) {
  const { t, lang } = useI18n();
  const fa = lang === 'fa';
  const cards = useStore('cards');
  const [f, setF] = useState(system);
  const [mode, setMode] = useState<'review' | 'cram' | 'match'>('review');
  const [show, setShow] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [cramIdx, setCramIdx] = useState(0);

  // Manual form
  const [front, setFront] = useState('');
  const [back, setBack] = useState('');
  const [mnemonic, setMnemonic] = useState('');
  const [s, setS] = useState(system || 'medicine');

  // AI deck generator
  const [genTopic, setGenTopic] = useState('');
  const [genBusy, setGenBusy] = useState(false);
  const [genErr, setGenErr] = useState('');

  const scoped = useMemo(() => {
    const base = cards.filter((c: any) => !f || normalizeSystemId(c.system) === f);
    const exact = sub ? base.filter((c: any) => c.sub === sub) : base;
    return exact.length > 0 ? exact : base;
  }, [cards, f, sub]);

  const dueList = useMemo(
    () => scoped.filter((c: any) => c.due <= today()).sort((a: any, b: any) => a.due.localeCompare(b.due)),
    [scoped]
  );

  const masteredCount = useMemo(() => scoped.filter((c: any) => (c.interval || 0) >= 6).length, [scoped]);
  const learningCount = useMemo(() => scoped.filter((c: any) => (c.reps || 0) > 0 && (c.interval || 0) < 6).length, [scoped]);
  const newCount = scoped.length - masteredCount - learningCount;
  const masteryPct = scoped.length > 0 ? Math.round((masteredCount / scoped.length) * 100) : 0;

  const cur: any = mode === 'cram' ? scoped[cramIdx % Math.max(1, scoped.length)] : dueList[0];
  const curSys = sysById(cur?.system || f || system || 'medicine');
  const curHue = curSys?.glow || '#bfa4ff';
  const curThumb = cur ? resolveLessonImage(cur.system || 'medicine', cur.sub, `${cur.tag || ''} ${cur.front}`) : '';

  const previewIntervals = useMemo(() => {
    if (!cur) return { 1: '—', 3: '—', 4: '—', 5: '—' };
    const snap = { ease: cur.ease || 2.5, interval: cur.interval || 0, reps: cur.reps || 0, due: cur.due || today() };
    const fmt = (d: number) => (d <= 0 ? (fa ? 'فوری' : 'Now') : fa ? `${d} روز` : `${d}d`);
    return {
      1: fmt(review(snap, 1).interval),
      3: fmt(review(snap, 3).interval),
      4: fmt(review(snap, 4).interval),
      5: fmt(review(snap, 5).interval),
    };
  }, [cur, fa]);

  const grade = async (q: 1 | 3 | 4 | 5) => {
    if (!cur) return;
    const n = review({ ease: cur.ease, interval: cur.interval, reps: cur.reps, due: cur.due }, q);
    await put('cards', { ...cur, ...n });
    await put('results', { id: uid(), kind: 'review', date: today(), system: cur.system, sub: cur.sub, ok: q >= 3, score: q >= 3 ? 1 : 0, total: 1 });
    addXP(q >= 4 ? 12 : 6);
    setShow(false);
    setShowHint(false);
    if (mode === 'cram') setCramIdx((x) => x + 1);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === 'INPUT' || (e.target as HTMLElement)?.tagName === 'TEXTAREA') return;
      if (mode === 'match' || !cur) return;
      if (e.code === 'Space') {
        e.preventDefault();
        setShow((v) => !v);
      } else if (show) {
        if (e.key === '1') grade(1);
        if (e.key === '2') grade(3);
        if (e.key === '3') grade(4);
        if (e.key === '4') grade(5);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [cur, show, mode]);

  const speakCard = (text: string) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = /[آ-ی]/.test(text) ? 'fa-IR' : 'en-US';
    window.speechSynthesis.speak(u);
  };

  const add = async () => {
    if (!front.trim() || !back.trim()) return;
    await put('cards', {
      id: uid(),
      system: system || s,
      sub,
      front: front.trim(),
      back: back.trim(),
      mnemonic: mnemonic.trim(),
      ...newSM2(),
      created: today(),
    });
    setFront('');
    setBack('');
    setMnemonic('');
  };

  const generateDeck = async () => {
    if (!genTopic.trim() || genBusy) return;
    setGenBusy(true);
    setGenErr('');
    try {
      const resp = await fetch('/api/ai/generate-flashcards', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ topic: genTopic.trim(), count: 8, lang }),
      });
      const data = await resp.json().catch(() => ({}));
      if (!resp.ok) throw new Error(data?.error || `HTTP ${resp.status}`);
      const items = (data.cards || []).map((c: any) => ({
        id: uid(),
        system: system || f || s || 'medicine',
        sub,
        front: c.front,
        back: c.back,
        hint: c.hint || '',
        mnemonic: c.mnemonic || '',
        example: c.example || '',
        tag: c.tag || '',
        ...newSM2(),
        created: today(),
      }));
      await putMany('cards', items);
      setGenTopic('');
      setShow(false);
    } catch (err: any) {
      setGenErr(err?.message || 'Deck generation failed');
    } finally {
      setGenBusy(false);
    }
  };

  const orbitR = 34;
  const orbitC = 2 * Math.PI * orbitR;
  const orbitDash = orbitC * (1 - masteryPct / 100);

  return (
    <div className="flash-cosmic-wrap" style={{ ['--card-hue' as any]: curHue }}>
      {!system && (
        <div className="row">
          <button className={'chip' + (!f ? ' on' : '')} onClick={() => setF('')}>{t('all')}</button>
          {SYSTEMS.map((x) => (
            <button key={x.id} className={'chip' + (f === x.id ? ' on' : '')} onClick={() => setF(x.id)}>{x[lang]}</button>
          ))}
        </div>
      )}

      {/* Celestial Galactic Deck Overview */}
      <div className="flash-galaxy-header">
        <div className="flash-orbit-gauge">
          <svg viewBox="0 0 88 88" aria-hidden>
            <circle cx="44" cy="44" r={orbitR} className="flash-orbit-track" />
            <circle
              cx="44"
              cy="44"
              r={orbitR}
              className="flash-orbit-progress"
              strokeDasharray={orbitC}
              strokeDashoffset={orbitDash}
            />
          </svg>
          <div className="flash-orbit-val">
            <b className="tabular">{masteryPct}%</b>
            <small>{fa ? 'تسلط' : 'Mastery'}</small>
          </div>
        </div>

        <div className="flash-stats-cosmic">
          <div><small>{t('due')}</small><b className="tabular">{dueList.length}</b></div>
          <div><small>{fa ? 'جدید' : 'New'}</small><b className="tabular">{newCount}</b></div>
          <div><small>{fa ? 'در حال مرور' : 'Learning'}</small><b className="tabular">{learningCount}</b></div>
          <div><small>{fa ? 'تسلط بلندمدت' : 'Mastered'}</small><b className="tabular ok">{masteredCount}</b></div>
        </div>
      </div>

      <div className="row between" style={{ marginTop: 10 }}>
        <div className="row" style={{ margin: 0 }}>
          <button className={'chip' + (mode === 'review' ? ' on' : '')} onClick={() => { setMode('review'); setShow(false); }}>
            <Orbit size={13} style={{ display: 'inline', verticalAlign: 'middle', marginInlineEnd: 4 }} />
            {fa ? 'مدار مرور هوشمند (SM-2)' : 'Smart Orbit (SM-2)'}
          </button>
          <button className={'chip' + (mode === 'cram' ? ' on' : '')} onClick={() => { setMode('cram'); setShow(false); }}>
            {fa ? 'مرور آزاد همه کارت‌ها' : 'Cram All'}
          </button>
          <button className={'chip' + (mode === 'match' ? ' on' : '')} onClick={() => setMode('match')}>
            <Gamepad2 size={13} style={{ display: 'inline', verticalAlign: 'middle', marginInlineEnd: 4 }} />
            {fa ? 'بازی تطبیق کهکشانی' : 'Cosmic Match Game'}
          </button>
        </div>
        <span className="muted sm">{fa ? 'میانبر: Space چرخش · ۱ تا ۴ امتیاز' : 'Space: flip · 1–4: grade'}</span>
      </div>

      {mode === 'match' ? (
        <GameArcade cards={scoped} system={system || f} />
      ) : (
        <>
          <div className="flash-3d-scene" onClick={() => cur && setShow((v) => !v)}>
            {cur ? (
              <div className={'flash-3d-card' + (show ? ' flipped' : '')}>
                <div className="flash-face flash-face-cosmic flash-front">
                  <div className="flash-cosmic-top">
                    <span className="flash-planet-id">
                      <i style={{ background: curHue }} />
                      {curSys?.[lang] || 'LUMI'} {cur.tag ? `· ${cur.tag}` : ''}
                    </span>
                    <span className="sm muted">
                      {fa ? 'روی کارت · کلیک یا Space' : 'Front · Click or Space'}
                    </span>
                  </div>

                  {curThumb && (
                    <div className="flash-mini-visual">
                      <img src={curThumb} alt="" referrerPolicy="no-referrer" />
                    </div>
                  )}

                  <div className="flash-text" dir="auto">{cur.front}</div>

                  {showHint && cur.hint && (
                    <div className="flash-hint" dir="auto">{fa ? 'سرنخ: ' : 'Hint: '}{cur.hint}</div>
                  )}

                  <div className="row center" style={{ marginTop: 'auto', marginBottom: 0 }} onClick={(e) => e.stopPropagation()}>
                    {cur.hint && (
                      <button type="button" className="btn sm" onClick={() => setShowHint((h) => !h)}>
                        <HelpCircle size={14} /> {fa ? 'نمایش سرنخ' : 'Hint'}
                      </button>
                    )}
                    <button type="button" className="btn sm" onClick={() => speakCard(cur.front)} aria-label="Speak card front">
                      <Volume2 size={14} /> {fa ? 'تلفظ' : 'Audio'}
                    </button>
                  </div>
                </div>

                <div className="flash-face flash-face-cosmic flash-back-3d">
                  <div className="flash-cosmic-top">
                    <span className="flash-planet-id">
                      <i style={{ background: curHue }} />
                      {fa ? 'پاسخ و تثبیت حافظه' : 'Answer & Memory Anchor'}
                    </span>
                    <span className="sm muted">SM-2 · {(cur.interval || 0)}d</span>
                  </div>

                  <div className="flash-text" dir="auto">{cur.back}</div>

                  {cur.mnemonic && (
                    <div className="flash-mnemonic" dir="auto">
                      <small>{fa ? 'کریستال رمز حافظه:' : 'Memory Anchor:'}</small> {cur.mnemonic}
                    </div>
                  )}
                  {cur.example && (
                    <div className="muted sm" dir="auto" style={{ maxWidth: '52ch' }}>
                      {fa ? 'کاربرد / مثال: ' : 'Example: '}{cur.example}
                    </div>
                  )}

                  <div className="row center" style={{ marginTop: 'auto', marginBottom: 0 }} onClick={(e) => e.stopPropagation()}>
                    <button
                      type="button"
                      className="btn sm"
                      onClick={() =>
                        openAIDock({
                          contextTitle: cur.front.slice(0, 40),
                          context: `Flashcard Q: ${cur.front}\nA: ${cur.back}`,
                          prompt: fa ? 'برای این فلش‌کارت یک رمز حافظه خلاقانه و یک مثال بالینی/عملی بساز.' : 'Create a memorable mnemonic and clinical example for this card.',
                          system: cur.system,
                          autoSend: true,
                        })
                      }
                    >
                      <Sparkles size={14} /> {fa ? 'رمز حافظه AI' : 'AI Mnemonic'}
                    </button>
                    <button type="button" className="btn sm" onClick={() => speakCard(cur.back)} aria-label="Speak card back">
                      <Volume2 size={14} />
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="flash-empty-cosmos">
                <Orbit size={36} color="#bfa4ff" />
                <div className="muted">{scoped.length ? t('noDue') : t('empty')}</div>
                {scoped.length > 0 && (
                  <button className="btn primary sm" onClick={() => setMode('cram')}>
                    <RotateCcw size={14} /> {fa ? 'شروع مرور آزاد همه کارت‌ها' : 'Cram all cards'}
                  </button>
                )}
              </div>
            )}
          </div>

          {cur && (
            show ? (
              <div className="flash-grade-grid">
                <button type="button" className="flash-grade-btn g-again" onClick={() => grade(1)}>
                  <b>1 · {t('again')}</b>
                  <small>{previewIntervals[1]}</small>
                </button>
                <button type="button" className="flash-grade-btn g-hard" onClick={() => grade(3)}>
                  <b>2 · {t('hard')}</b>
                  <small>{previewIntervals[3]}</small>
                </button>
                <button type="button" className="flash-grade-btn g-good" onClick={() => grade(4)}>
                  <b>3 · {t('good')}</b>
                  <small>{previewIntervals[4]}</small>
                </button>
                <button type="button" className="flash-grade-btn g-easy" onClick={() => grade(5)}>
                  <b>4 · {t('easy')}</b>
                  <small>{previewIntervals[5]}</small>
                </button>
              </div>
            ) : (
              <div className="row center" style={{ marginTop: 14 }}>
                <button type="button" className="btn primary" onClick={() => setShow(true)}>
                  {t('showAnswer')}
                </button>
              </div>
            )
          )}
        </>
      )}

      <div className="ai-builder-box glass-in" style={{ marginTop: 20 }}>
        <strong>
          <Sparkles size={15} style={{ display: 'inline', verticalAlign: 'middle', marginInlineEnd: 6 }} />
          {fa ? 'تولید خودکار ۸ فلش‌کارت کهکشانی (با سرنخ و رمز حافظه) توسط LUMI AI' : 'Auto-Generate 8 Cosmic Flashcards with AI'}
        </strong>
        <div className="row" style={{ marginBottom: 0 }}>
          <input
            dir="auto"
            style={{ flex: 1, minWidth: 200 }}
            value={genTopic}
            onChange={(e) => setGenTopic(e.target.value)}
            placeholder={fa ? 'مبحث موردنظر برای ساخت فلش‌کارت (مثلاً: داروهای شوک سپتیک، آناتومی عروقی لب)...' : 'Topic for flashcard deck...'}
          />
          <button className="btn primary" disabled={genBusy || !genTopic.trim()} onClick={generateDeck}>
            {genBusy ? (fa ? 'در حال ساخت و ذخیره...' : 'Generating...') : (fa ? 'ساخت و ذخیره در دسته' : 'Generate & Save')}
          </button>
        </div>
        {genErr && <div className="warn" style={{ marginBottom: 0 }}>{genErr}</div>}
      </div>

      <details className="glass-in">
        <summary>＋ {fa ? 'افزودن فلش‌کارت دستی' : 'Add flashcard manually'}</summary>
        <div className="grid2">
          <label>{t('flashFront')}<textarea dir="auto" rows={2} value={front} onChange={(e) => setFront(e.target.value)} /></label>
          <label>{t('flashBack')}<textarea dir="auto" rows={2} value={back} onChange={(e) => setBack(e.target.value)} /></label>
        </div>
        <label>{fa ? 'رمز حافظه (اختیاری)' : 'Mnemonic (optional)'}<input dir="auto" value={mnemonic} onChange={(e) => setMnemonic(e.target.value)} /></label>
        {!system && (
          <label>{t('subject')}
            <select value={s} onChange={(e) => setS(e.target.value)}>
              {SYSTEMS.map((x) => <option key={x.id} value={x.id}>{x[lang]}</option>)}
            </select>
          </label>
        )}
        <button className="btn primary" onClick={add}>{t('add')}</button>
      </details>

      <h3>{t('nav.flashcards')} ({scoped.length})</h3>
      <div className="flash-deck-grid">
        {scoped.slice(0, 60).map((c: any) => {
          const cardSys = sysById(c.system || 'medicine');
          const status = (c.interval || 0) >= 6 ? (fa ? 'مسلط' : 'Mastered') : (c.reps || 0) > 0 ? (fa ? 'در مرور' : 'Learning') : (fa ? 'جدید' : 'New');
          return (
            <div key={c.id} className="flash-deck-item">
              <div className="row between" style={{ margin: 0 }}>
                <small style={{ color: cardSys?.glow || '#bfa4ff' }}>{c.tag || cardSys?.[lang] || 'LUMI'}</small>
                <span className="row" style={{ margin: 0 }}>
                  <small className="muted">{status} · {c.due}</small>
                  <button className="chip" onClick={() => del('cards', c.id)} aria-label="Delete flashcard"><Trash2 size={12} /></button>
                </span>
              </div>
              <div dir="auto" style={{ fontSize: 13.5, lineHeight: 1.55 }}>{c.front}</div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
