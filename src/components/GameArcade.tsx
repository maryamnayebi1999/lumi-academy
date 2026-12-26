import { useEffect, useMemo, useState } from 'react';
import { Award, CheckCircle2, Gamepad2, RotateCcw, Sparkles, Timer, Trophy, XCircle } from 'lucide-react';
import { DECISION_QUESTS, DecisionQuest } from '../data/seedContent';
import { buildMatchBoard, computeLevelFromXP, isMatchPair, MatchTile } from '../lib/learning';
import { addXP, getXP, onXPChange } from '../lib/aiBus';
import { useI18n } from '../i18n';

interface GameCardInput {
  id: string;
  front: string;
  back: string;
  system?: string;
}

export function GameArcade({ cards, system = '' }: { cards: GameCardInput[]; system?: string }) {
  const { lang } = useI18n();
  const fa = lang === 'fa';
  const [mode, setMode] = useState<'match' | 'quest'>('quest');
  const [xp, setXp] = useState<number>(getXP);

  useEffect(() => onXPChange(setXp), []);
  const levelInfo = useMemo(() => computeLevelFromXP(xp), [xp]);

  return (
    <div className="arcade-wrap">
      <div className="arcade-head">
        <div>
          <h3 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
            <Gamepad2 size={18} />
            {fa ? 'آرکید بازی‌آموز LUMI' : 'LUMI Learning Arcade'}
          </h3>
          <span className="muted sm">
            {fa ? `سطح ${levelInfo.level} · ${xp} XP مجموع` : `Level ${levelInfo.level} · ${xp} Total XP`}
          </span>
        </div>
        <div className="row" style={{ margin: 0 }}>
          <button className={'chip' + (mode === 'quest' ? ' on' : '')} onClick={() => setMode('quest')}>
            {fa ? 'سناریوی تصمیم‌گیری (RPG)' : 'Decision Quest'}
          </button>
          <button className={'chip' + (mode === 'match' ? ' on' : '')} onClick={() => setMode('match')}>
            {fa ? 'بازی سرعتی تطبیق مفاهیم' : 'Concept Match'}
          </button>
        </div>
      </div>

      <div className="arcade-xp-bar">
        <i style={{ width: `${Math.round(levelInfo.progress * 100)}%` }} />
      </div>

      {mode === 'quest' ? (
        <DecisionQuestPlayer system={system} />
      ) : (
        <ConceptMatchGame cards={cards} system={system} />
      )}
    </div>
  );
}

function DecisionQuestPlayer({ system }: { system: string }) {
  const { lang } = useI18n();
  const fa = lang === 'fa';
  const quests = useMemo(() => {
    const filtered = DECISION_QUESTS.filter((q) => !system || q.system === system);
    return filtered.length ? filtered : DECISION_QUESTS;
  }, [system]);

  const [questIdx, setQuestIdx] = useState(0);
  const quest: DecisionQuest = quests[questIdx % quests.length];
  const [stepIdx, setStepIdx] = useState(0);
  const [status, setStatus] = useState<'playing' | 'win' | 'fail'>('playing');
  const [lastOutcome, setLastOutcome] = useState<{ text: string; delta: number; optimal?: boolean } | null>(null);

  const step = quest.steps[stepIdx] || quest.steps[0];

  const resetQuest = (nextIdx = questIdx) => {
    setQuestIdx(nextIdx);
    setStepIdx(0);
    setStatus('playing');
    setLastOutcome(null);
  };

  const pickChoice = (c: DecisionQuest['steps'][number]['choices'][number]) => {
    addXP(c.xpDelta);
    setLastOutcome({ text: c.outcome, delta: c.xpDelta, optimal: c.isOptimal });
    if (c.nextStep === 'win') setStatus('win');
    else if (c.nextStep === 'fail') setStatus('fail');
    else setStepIdx(c.nextStep);
  };

  return (
    <div className="quest-card">
      {quest.imageUrl && (
        <div className="quest-banner">
          <img src={quest.imageUrl} alt={quest.title} referrerPolicy="no-referrer" />
          <div className="cinema-scrim" />
          <div className="quest-banner-text">
            <h4 dir="auto">{quest.title}</h4>
            <p dir="auto" className="muted sm">{quest.subtitle}</p>
          </div>
        </div>
      )}

      {status === 'playing' && (
        <div className="quest-body">
          {step.vitalsOrData && <div className="quest-vitals mono" dir="ltr">{step.vitalsOrData}</div>}
          <p dir="auto" className="quest-scene">{step.scene}</p>
          <p dir="auto"><strong>{step.prompt}</strong></p>

          {lastOutcome && (
            <div className={lastOutcome.optimal ? 'okbox' : 'warn'} dir="auto">
              {lastOutcome.text} ({lastOutcome.delta > 0 ? `+${lastOutcome.delta}` : lastOutcome.delta} XP)
            </div>
          )}

          <div className="quest-choices">
            {step.choices.map((c, i) => (
              <button key={i} className="opt" dir="auto" onClick={() => pickChoice(c)}>
                {c.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {status !== 'playing' && (
        <div className="quest-end">
          {status === 'win' ? <Trophy size={32} className="ok" /> : <XCircle size={32} style={{ color: '#ff8da5' }} />}
          <h4>{status === 'win' ? (fa ? 'مأموریت با موفقیت کامل شد!' : 'Mission Accomplished!') : (fa ? 'نیاز به بازبینی پروتکل' : 'Protocol Needs Review')}</h4>
          {lastOutcome && <p dir="auto" className="muted">{lastOutcome.text}</p>}
          <div className="row center">
            <button className="btn sm" onClick={() => resetQuest(questIdx)}>
              <RotateCcw size={14} /> {fa ? 'تلاش مجدد' : 'Retry'}
            </button>
            {quests.length > 1 && (
              <button className="btn primary sm" onClick={() => resetQuest((questIdx + 1) % quests.length)}>
                <Sparkles size={14} /> {fa ? 'سناریوی بعدی' : 'Next Quest'}
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function ConceptMatchGame({ cards, system }: { cards: GameCardInput[]; system: string }) {
  const { lang } = useI18n();
  const fa = lang === 'fa';
  const source = useMemo(() => {
    const filtered = cards.filter((c) => !system || c.system === system);
    return (filtered.length >= 3 ? filtered : cards).slice(0, 6);
  }, [cards, system]);

  const [tiles, setTiles] = useState<MatchTile[]>(() => buildMatchBoard(source, 5, 11));
  const [picked, setPicked] = useState<MatchTile | null>(null);
  const [wrongIds, setWrongIds] = useState<string[]>([]);
  const [moves, setMoves] = useState(0);
  const [combo, setCombo] = useState(0);
  const [elapsed, setElapsed] = useState(0);

  const allMatched = tiles.length > 0 && tiles.every((t) => t.matched);

  useEffect(() => {
    setTiles(buildMatchBoard(source, 5));
    setPicked(null);
    setMoves(0);
    setCombo(0);
    setElapsed(0);
  }, [source]);

  useEffect(() => {
    if (allMatched || !tiles.length) return;
    const id = setInterval(() => setElapsed((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [allMatched, tiles.length]);

  const clickTile = (t: MatchTile) => {
    if (t.matched || wrongIds.length) return;
    if (!picked) {
      setPicked(t);
      return;
    }
    if (picked.id === t.id) {
      setPicked(null);
      return;
    }
    setMoves((m) => m + 1);
    if (isMatchPair(picked, t)) {
      const nextCombo = combo + 1;
      setCombo(nextCombo);
      addXP(15 + nextCombo * 5);
      setTiles((prev) => prev.map((x) => (x.pairId === t.pairId ? { ...x, matched: true } : x)));
      setPicked(null);
    } else {
      setCombo(0);
      setWrongIds([picked.id, t.id]);
      setTimeout(() => {
        setWrongIds([]);
        setPicked(null);
      }, 650);
    }
  };

  if (!source.length) {
    return <p className="muted">{fa ? 'برای شروع بازی تطبیق، حداقل ۳ فلش‌کارت در کتابخانه لازم است.' : 'Add at least 3 flashcards to play Concept Match.'}</p>;
  }

  return (
    <div>
      <div className="row between" style={{ marginBottom: 10 }}>
        <div className="row" style={{ margin: 0 }}>
          <span className="mm-meta"><Timer size={13} style={{ display: 'inline', verticalAlign: 'middle' }} /> {elapsed}s</span>
          <span className="mm-meta">{fa ? `${moves} حرکت` : `${moves} moves`}</span>
          {combo > 1 && <span className="mm-meta ok">{fa ? `کمبو ×${combo}` : `Combo ×${combo}`}</span>}
        </div>
        <button className="btn sm" onClick={() => { setTiles(buildMatchBoard(source, 5)); setPicked(null); setMoves(0); setCombo(0); setElapsed(0); }}>
          <RotateCcw size={14} /> {fa ? 'شروع مجدد' : 'Restart'}
        </button>
      </div>

      {allMatched ? (
        <div className="quest-end">
          <Award size={36} className="ok" />
          <h4>{fa ? `آفرین! همه جفت‌ها در ${elapsed} ثانیه پیدا شدند` : `Cleared in ${elapsed}s!`}</h4>
          <p className="muted sm">{fa ? `تعداد حرکت‌ها: ${moves}` : `Moves: ${moves}`}</p>
        </div>
      ) : (
        <div className="match-grid">
          {tiles.map((t) => {
            const isSel = picked?.id === t.id;
            const isWrong = wrongIds.includes(t.id);
            return (
              <button
                key={t.id}
                type="button"
                disabled={t.matched}
                onClick={() => clickTile(t)}
                className={`match-tile${t.kind === 'front' ? ' front' : ' back'}${isSel ? ' sel' : ''}${t.matched ? ' matched' : ''}${isWrong ? ' wrong' : ''}`}
                dir="auto"
              >
                {t.matched && <CheckCircle2 size={14} className="ok" />}
                <span>{t.text.length > 90 ? t.text.slice(0, 90) + '…' : t.text}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
