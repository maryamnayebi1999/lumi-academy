import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Clock,
  Globe,
  Sparkles,
  Trash2,
  Trophy,
} from 'lucide-react';
import { del, put, putMany, uid, useStore } from '../db/db';
import { normalizeSystemId, SYSTEMS } from '../data/galaxy';
import { useI18n } from '../i18n';
import { today } from '../lib/util';
import { go } from '../lib/hooks';
import { AIResults } from '../components/AIResults';
import { evaluateFillBlank, evaluateOrderingAnswer, evaluateRubricChecklist } from '../lib/learning';
import { addXP, openAIDock } from '../lib/aiBus';
import { apiFetchJson } from '../lib/apiClient';

type Q = any;

export default function QuizPage({ system = '', sub = '' }: { system?: string; sub?: string }) {
  const { t, lang } = useI18n();
  const fa = lang === 'fa';
  const qs = useStore('questions');
  const mistakes = useStore('mistakes');
  const [f, setF] = useState(system);
  const [kindFilter, setKindFilter] = useState<string>('all');
  const [minutes, setMinutes] = useState(0);

  // Active exam state
  const [run, setRun] = useState<Q[] | null>(null);
  const [i, setI] = useState(0);
  const [pick, setPick] = useState<any>(null);
  const [revealed, setRevealed] = useState(false);
  const [score, setScore] = useState(0);
  const [wrong, setWrong] = useState<any[]>([]);
  const [done, setDone] = useState(false);
  const [left, setLeft] = useState(0);

  // Interactive practical states
  const [orderItems, setOrderItems] = useState<string[]>([]);
  const [checkedRubric, setCheckedRubric] = useState<number[]>([]);
  const [textAnswer, setTextAnswer] = useState('');
  const [aiGrade, setAiGrade] = useState<any>(null);
  const [gradingBusy, setGradingBusy] = useState(false);

  // AI Quiz generator state
  const [genTopic, setGenTopic] = useState('');
  const [genCount, setGenCount] = useState(5);
  const [genBusy, setGenBusy] = useState(false);
  const [genErr, setGenErr] = useState('');

  // Manual add state
  const [nq, setNq] = useState({ kind: 'mcq', question: '', options: '', answer: '', explanation: '' });

  const pool = useMemo(() => {
    const base = qs.filter((q: Q) => (!f || normalizeSystemId(q.system) === f) && (kindFilter === 'all' || q.kind === kindFilter));
    return sub ? base.filter((q: Q) => q.sub === sub) : base;
  }, [qs, f, sub, kindFilter]);

  const finished = useRef(false);

  const resetQuestionState = (q?: Q) => {
    setPick(null);
    setRevealed(false);
    setTextAnswer('');
    setCheckedRubric([]);
    setAiGrade(null);
    if (q?.kind === 'ordering' && Array.isArray(q.steps)) {
      const shuffled = [...q.steps].sort(() => Math.random() - 0.5);
      // Guarantee not already identical when possible
      if (shuffled.length > 1 && shuffled.every((s, idx) => s === q.steps[idx])) {
        [shuffled[0], shuffled[1]] = [shuffled[1], shuffled[0]];
      }
      setOrderItems(shuffled);
    } else {
      setOrderItems([]);
    }
  };

  const finish = async (sc: number, wr: any[], total: number) => {
    if (finished.current) return;
    finished.current = true;
    setDone(true);
    addXP(sc * 20);
    await put('results', { id: uid(), kind: 'quiz', date: today(), system: f || system, sub, score: sc, total, minutes });
    if (wr.length) {
      await putMany(
        'mistakes',
        wr.map((q) => ({ id: uid(), qid: q.id, question: q.question, system: q.system, sub: q.sub, date: today(), resolved: false }))
      );
    }
  };

  useEffect(() => {
    if (!run || done || !left) return;
    const id = setInterval(() => setLeft((l) => l - 1), 1000);
    return () => clearInterval(id);
  }, [run, done, left > 0]);

  useEffect(() => {
    if (run && !done && minutes > 0 && left === 0) finish(score, wrong, run.length);
  }, [left]);

  const start = (subset?: Q[]) => {
    const src = subset || pool;
    const sh = [...src].sort(() => Math.random() - 0.5).slice(0, 20);
    if (!sh.length) return;
    finished.current = false;
    setRun(sh);
    setI(0);
    setScore(0);
    setWrong([]);
    setDone(false);
    setLeft(minutes * 60);
    resetQuestionState(sh[0]);
  };

  const advance = (ok: boolean) => {
    const q = run![i];
    const ns = score + (ok ? 1 : 0);
    const nw = ok ? wrong : [...wrong, q];
    setScore(ns);
    setWrong(nw);
    if (i + 1 >= run!.length) {
      finish(ns, nw, run!.length);
    } else {
      const nextQ = run![i + 1];
      setI(i + 1);
      resetQuestionState(nextQ);
    }
  };

  const moveOrder = (idx: number, dir: -1 | 1) => {
    if (revealed) return;
    const target = idx + dir;
    if (target < 0 || target >= orderItems.length) return;
    const next = [...orderItems];
    [next[idx], next[target]] = [next[target], next[idx]];
    setOrderItems(next);
  };

  const gradeWithAI = async (q: Q) => {
    if (!textAnswer.trim() || gradingBusy) return;
    setGradingBusy(true);
    try {
      const res = await apiFetchJson<any>(
        '/api/ai/grade-answer',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            question: q.question,
            expectedAnswer: q.answer || q.explanation || '',
            userAnswer: textAnswer.trim(),
            rubric: q.rubric || [],
            lang,
          }),
        },
        lang
      );
      if (!res.ok || !res.data) throw new Error(res.error || 'AI grading failed');
      setAiGrade(res.data);
      setRevealed(true);
    } catch (err: any) {
      setAiGrade({ error: err?.message || 'AI grading failed' });
      setRevealed(true);
    } finally {
      setGradingBusy(false);
    }
  };

  const generateAIQuiz = async () => {
    if (!genTopic.trim() || genBusy) return;
    setGenBusy(true);
    setGenErr('');
    try {
      const res = await apiFetchJson<any>(
        '/api/ai/generate-quiz',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            topic: genTopic.trim(),
            system: system || f || 'medicine',
            count: genCount,
            lang,
          }),
        },
        lang
      );
      if (!res.ok || !res.data) throw new Error(res.error || 'Quiz generation failed');
      const data = res.data;
      const mapped = (data.questions || []).map((gq: any) => {
        const k = ['mcq', 'tf', 'short', 'ordering', 'osce', 'fill'].includes(gq.kind) ? gq.kind : 'mcq';
        return {
          id: uid(),
          system: system || f || 'medicine',
          sub,
          kind: k,
          difficulty: gq.difficulty || 'intermediate',
          question: gq.question,
          options: Array.isArray(gq.options) ? gq.options : [],
          answer: k === 'mcq' ? (typeof gq.answerIndex === 'number' ? gq.answerIndex : 0) : k === 'tf' ? Boolean(gq.answerBool) : gq.answerText || '',
          steps: Array.isArray(gq.steps) ? gq.steps : [],
          rubric: Array.isArray(gq.rubric) ? gq.rubric : [],
          explanation: gq.explanation || '',
          created: today(),
          source: 'gemini',
        };
      });
      await putMany('questions', mapped);
      setGenTopic('');
      start(mapped);
    } catch (err: any) {
      setGenErr(err?.message || 'Failed to generate quiz');
    } finally {
      setGenBusy(false);
    }
  };

  const addQ = async () => {
    if (!nq.question.trim()) return;
    const rawLines = nq.options.split('\n').map((x) => x.trim()).filter(Boolean);
    let answer: any = nq.answer;
    if (nq.kind === 'tf') answer = nq.answer === 'true';
    if (nq.kind === 'mcq') answer = Math.max(0, Number(nq.answer) || 0);
    await put('questions', {
      id: uid(),
      system: system || f || 'medicine',
      sub,
      kind: nq.kind,
      question: nq.question,
      options: nq.kind === 'mcq' ? rawLines : [],
      steps: nq.kind === 'ordering' ? rawLines : [],
      rubric: nq.kind === 'osce' ? rawLines : [],
      answer,
      explanation: nq.explanation,
      created: today(),
    });
    setNq({ ...nq, question: '', options: '', answer: '', explanation: '' });
  };

  const sendMistakes = () => {
    const open = mistakes.filter((m: any) => !m.resolved && (!system || m.system === system)).slice(0, 25);
    const text = open.map((m: any, idx: number) => `${idx + 1}. ${m.question}`).join('\n');
    openAIDock({
      contextTitle: fa ? 'تحلیل اشتباهات آزمون' : 'Mistake Analysis',
      context: text,
      prompt: fa ? 'این سؤالات را اشتباه جواب داده‌ام. نقاط ضعف اصلی من را شناسایی کن و برنامه مرور سریع با جدول بده.' : 'Analyze my weak areas from these missed questions and build a quick review plan.',
      system,
      autoSend: true,
    });
  };

  const kindLabel = (k: string) => {
    const map: Record<string, string> = {
      all: fa ? 'همه انواع' : 'All types',
      mcq: fa ? 'چهارگزینه‌ای' : 'MCQ',
      tf: fa ? 'صحیح / غلط' : 'True / False',
      ordering: fa ? 'مرتب‌سازی مراحل' : 'Ordering',
      osce: fa ? 'عملی / OSCE' : 'Practical OSCE',
      fill: fa ? 'جای‌خالی' : 'Fill blank',
      short: fa ? 'تشریحی کوتاه' : 'Short answer',
    };
    return map[k] || k;
  };

  if (run) {
    if (done) {
      const pct = Math.round((score / Math.max(1, run.length)) * 100);
      return (
        <div className="quiz-summary">
          <Trophy size={40} className="ok" />
          <h2>{t('score')}: {score}/{run.length} ({pct}%)</h2>
          <p className="muted">{fa ? `+${score * 20} امتیاز XP به پروفایل اضافه شد.` : `+${score * 20} XP earned.`}</p>
          <h3>{t('mistakes')}</h3>
          {wrong.length === 0 && <p className="ok">{fa ? 'بدون خطا! عملکرد فوق‌العاده!' : 'Perfect score!'}</p>}
          {wrong.map((q) => (
            <div key={q.id} className="card-in">
              <b dir="auto">{q.question}</b>
              <div dir="auto" className="muted">{q.explanation}</div>
            </div>
          ))}
          <div className="row center">
            <button className="btn primary" onClick={() => setRun(null)}>{t('close')}</button>
            <button className="btn" onClick={() => start(run)}>{fa ? 'تکرار همین آزمون' : 'Retake'}</button>
          </div>
        </div>
      );
    }

    const q = run[i];
    const orderEval = q.kind === 'ordering' ? evaluateOrderingAnswer(q.steps || [], orderItems) : null;
    const rubricEval = q.kind === 'osce' ? evaluateRubricChecklist((q.rubric || []).length, checkedRubric) : null;
    const fillEval = q.kind === 'fill' ? evaluateFillBlank(String(q.answer || ''), textAnswer) : null;

    return (
      <div className="quiz-runner">
        <div className="row between">
          <div className="row" style={{ margin: 0 }}>
            <span className="mm-meta">{i + 1} / {run.length}</span>
            <span className="mm-meta">{kindLabel(q.kind)}</span>
            {minutes > 0 && (
              <span className="mm-meta">
                <Clock size={13} style={{ display: 'inline', verticalAlign: 'middle' }} /> {Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}
              </span>
            )}
          </div>
          <div className="row" style={{ margin: 0 }}>
            <button
              className="btn sm"
              onClick={() =>
                openAIDock({
                  contextTitle: fa ? 'راهنمای سؤال' : 'Question Coach',
                  context: `Question: ${q.question}\nExplanation: ${q.explanation || ''}`,
                  prompt: fa ? 'بدون لو دادن مستقیم جواب در خط اول، به من سرنخ علمی بده و منطق بررسی این سؤال را بگو.' : 'Give me a structured scientific hint for this question.',
                  system: q.system,
                  autoSend: true,
                })
              }
            >
              <Sparkles size={14} /> {fa ? 'سرنخ AI' : 'AI Hint'}
            </button>
            <button
              className="btn sm"
              onClick={() =>
                openAIDock({
                  contextTitle: fa ? 'بررسی در اینترنت' : 'Web Verify',
                  context: q.question,
                  prompt: fa ? `این سؤال را بر اساس جدیدترین منابع و گایدلاین‌های اینترنت بررسی و تحلیل کن:\n${q.question}` : `Verify this question against latest web sources:\n${q.question}`,
                  system: q.system,
                  useWebSearch: true,
                  autoSend: true,
                })
              }
            >
              <Globe size={14} /> {fa ? 'بررسی وب' : 'Verify'}
            </button>
          </div>
        </div>

        <div className="arcade-xp-bar" style={{ marginBottom: 14 }}>
          <i style={{ width: `${Math.round(((i + (revealed ? 1 : 0)) / run.length) * 100)}%` }} />
        </div>

        <h3 dir="auto" className="quiz-question-title">{q.question}</h3>

        {(q.kind === 'mcq' || (q.kind === 'case' && q.options?.length > 0)) &&
          q.options.map((o: string, j: number) => (
            <button
              key={j}
              dir="auto"
              className={'opt' + (revealed ? (j === q.answer ? ' right' : j === pick ? ' wrong' : '') : pick === j ? ' sel' : '')}
              disabled={revealed}
              onClick={() => { setPick(j); setRevealed(true); }}
            >
              {String.fromCharCode(65 + j)}. {o}
            </button>
          ))}

        {q.kind === 'tf' &&
          [true, false].map((val) => (
            <button
              key={String(val)}
              className={'opt' + (revealed ? (val === q.answer ? ' right' : val === pick ? ' wrong' : '') : '')}
              disabled={revealed}
              onClick={() => { setPick(val); setRevealed(true); }}
            >
              {val ? 'درست / True' : 'نادرست / False'}
            </button>
          ))}

        {q.kind === 'ordering' && (
          <div>
            <p className="muted sm">{fa ? 'مراحل را با دکمه‌های بالا/پایین به ترتیب صحیح علمی مرتب کنید:' : 'Order steps correctly using arrows:'}</p>
            <div className="order-list">
              {orderItems.map((stepText, idx) => {
                const isExact = revealed && q.steps?.[idx] === stepText;
                return (
                  <div key={stepText} className={`order-item${revealed ? (isExact ? ' right' : ' wrong') : ''}`}>
                    <span className="order-num">{idx + 1}</span>
                    <span dir="auto" style={{ flex: 1 }}>{stepText}</span>
                    {!revealed && (
                      <span className="row" style={{ margin: 0 }}>
                        <button className="btn sm" disabled={idx === 0} onClick={() => moveOrder(idx, -1)} aria-label="Move up"><ArrowUp size={14} /></button>
                        <button className="btn sm" disabled={idx === orderItems.length - 1} onClick={() => moveOrder(idx, 1)} aria-label="Move down"><ArrowDown size={14} /></button>
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
            {!revealed && (
              <button className="btn primary" onClick={() => setRevealed(true)}>
                {fa ? 'بررسی ترتیب مراحل' : 'Check Sequence'}
              </button>
            )}
          </div>
        )}

        {q.kind === 'osce' && (
          <div>
            <p className="muted sm">{fa ? 'آزمون عملی (OSCE): هر اقدامی که در عمل انجام می‌دهی را تیک بزن:' : 'Practical OSCE checklist: check each step you perform:'}</p>
            <div className="rubric-list">
              {(q.rubric || []).map((item: string, idx: number) => {
                const on = checkedRubric.includes(idx);
                return (
                  <label key={idx} className={'rubric-item' + (on ? ' on' : '')}>
                    <input
                      type="checkbox"
                      checked={on}
                      disabled={revealed}
                      onChange={() =>
                        setCheckedRubric((prev) => (prev.includes(idx) ? prev.filter((x) => x !== idx) : [...prev, idx]))
                      }
                    />
                    <span dir="auto">{item}</span>
                  </label>
                );
              })}
            </div>
            <label>
              {fa ? 'یادداشت/توضیح اجرایی شما (اختیاری برای تصحیح با AI):' : 'Optional written execution note for AI grading:'}
              <textarea dir="auto" rows={3} value={textAnswer} onChange={(e) => setTextAnswer(e.target.value)} />
            </label>
            {!revealed && (
              <div className="row">
                <button className="btn primary" onClick={() => setRevealed(true)}>
                  {fa ? 'ثبت و ارزیابی چک‌لیست' : 'Evaluate Checklist'}
                </button>
                <button className="btn" disabled={gradingBusy || !textAnswer.trim()} onClick={() => gradeWithAI(q)}>
                  <Sparkles size={14} /> {gradingBusy ? (fa ? 'در حال تصحیح...' : 'Grading...') : (fa ? 'تصحیح با AI' : 'Grade with AI')}
                </button>
              </div>
            )}
          </div>
        )}

        {(q.kind === 'fill' || q.kind === 'short' || (q.kind === 'case' && !q.options?.length)) && (
          <div>
            <label>
              {fa ? 'پاسخ شما:' : 'Your answer:'}
              <textarea dir="auto" rows={q.kind === 'fill' ? 1 : 3} value={textAnswer} onChange={(e) => setTextAnswer(e.target.value)} disabled={revealed} />
            </label>
            {!revealed && (
              <div className="row">
                <button className="btn primary" onClick={() => setRevealed(true)}>{t('showAnswer')}</button>
                <button className="btn" disabled={gradingBusy || !textAnswer.trim()} onClick={() => gradeWithAI(q)}>
                  <Sparkles size={14} /> {gradingBusy ? (fa ? 'در حال ارزیابی...' : 'Grading...') : (fa ? 'ارزیابی هوشمند با AI' : 'AI Grade')}
                </button>
              </div>
            )}
          </div>
        )}

        {revealed && (
          <div className="card-in" style={{ marginTop: 14 }}>
            {q.kind === 'ordering' && orderEval && (
              <div className={orderEval.correct ? 'ok' : 'muted'} style={{ marginBottom: 8 }}>
                <CheckCircle2 size={15} style={{ display: 'inline', verticalAlign: 'middle', marginInlineEnd: 6 }} />
                {fa ? `تطابق ترتیب: ${Math.round(orderEval.ratio * 100)}%` : `Sequence match: ${Math.round(orderEval.ratio * 100)}%`}
              </div>
            )}
            {q.kind === 'osce' && rubricEval && (
              <div className={rubricEval.correct ? 'ok' : 'muted'} style={{ marginBottom: 8 }}>
                {fa ? `امتیاز چک‌لیست عملی: ${Math.round(rubricEval.ratio * 100)}% (حد قبولی ۷۰%)` : `OSCE checklist score: ${Math.round(rubricEval.ratio * 100)}%`}
              </div>
            )}
            {q.kind === 'fill' && fillEval && (
              <div className={fillEval.correct ? 'ok' : ''} style={{ marginBottom: 8 }}>
                {fillEval.correct ? (fa ? 'پاسخ دقیق است!' : 'Correct!') : (fa ? `پاسخ صحیح: ${q.answer}` : `Expected: ${q.answer}`)}
              </div>
            )}
            {aiGrade && (
              <div className={aiGrade.error ? 'warn' : 'okbox'} style={{ marginBottom: 10 }}>
                {aiGrade.error ? (
                  aiGrade.error
                ) : (
                  <div dir="auto">
                    <strong>{fa ? `نمره AI: ${aiGrade.score}/100` : `AI Score: ${aiGrade.score}/100`}</strong>
                    <p>{aiGrade.feedback}</p>
                    {aiGrade.improvedAnswer && <p className="muted sm"><b>{fa ? 'پاسخ نمونه:' : 'Model answer:'}</b> {aiGrade.improvedAnswer}</p>}
                  </div>
                )}
              </div>
            )}
            {(q.kind === 'short' || (q.kind === 'case' && !q.options?.length)) && (
              <div dir="auto" style={{ marginBottom: 6 }}><b>{t('answer')}:</b> {String(q.answer)}</div>
            )}
            {q.explanation && <div dir="auto"><b>{t('explanation')}:</b> {q.explanation}</div>}

            <div className="row" style={{ marginTop: 12 }}>
              {q.kind === 'short' || (q.kind === 'case' && !q.options?.length) ? (
                <>
                  <button className="btn primary" onClick={() => advance(true)}>{t('iWasRight')}</button>
                  <button className="btn" onClick={() => advance(false)}>{t('iWasWrong')}</button>
                </>
              ) : (
                <button
                  className="btn primary"
                  onClick={() => {
                    const isOk =
                      q.kind === 'ordering'
                        ? Boolean(orderEval?.correct)
                        : q.kind === 'osce'
                        ? Boolean(rubricEval?.correct)
                        : q.kind === 'fill'
                        ? Boolean(fillEval?.correct)
                        : pick === q.answer;
                    advance(isOk);
                  }}
                >
                  {i + 1 >= run.length ? t('finish') : t('next')}
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div>
      {!system && (
        <div className="row">
          <button className={'chip' + (!f ? ' on' : '')} onClick={() => setF('')}>{t('all')}</button>
          {SYSTEMS.map((x) => (
            <button key={x.id} className={'chip' + (f === x.id ? ' on' : '')} onClick={() => setF(x.id)}>{x[lang]}</button>
          ))}
        </div>
      )}

      <div className="row">
        {['all', 'mcq', 'tf', 'ordering', 'osce', 'fill', 'short'].map((k) => (
          <button key={k} className={'chip' + (kindFilter === k ? ' on' : '')} onClick={() => setKindFilter(k)}>
            {kindLabel(k)}
          </button>
        ))}
      </div>

      <div className="ai-builder-box glass-in">
        <strong>
          <Sparkles size={15} style={{ display: 'inline', verticalAlign: 'middle', marginInlineEnd: 6 }} />
          {fa ? 'تولید آزمون ترکیبی و عملی (MCQ + ترتیب + OSCE) با AI' : 'Generate Mixed & Practical Exam with AI'}
        </strong>
        <div className="row" style={{ marginBottom: 0 }}>
          <input
            dir="auto"
            style={{ flex: 1, minWidth: 200 }}
            value={genTopic}
            onChange={(e) => setGenTopic(e.target.value)}
            placeholder={fa ? 'مبحث آزمون (مثلاً: احیای قلبی ACLS، تزریق فیلر لب، React Hooks)...' : 'Exam topic...'}
          />
          <input
            type="number"
            min={3}
            max={10}
            value={genCount}
            onChange={(e) => setGenCount(Math.min(10, Math.max(3, Number(e.target.value) || 5)))}
            style={{ width: 68 }}
          />
          <button className="btn primary" disabled={genBusy || !genTopic.trim()} onClick={generateAIQuiz}>
            {genBusy ? (fa ? 'در حال طراحی...' : 'Building...') : (fa ? 'ساخت و شروع آزمون' : 'Generate & Start')}
          </button>
        </div>
        {genErr && <div className="warn" style={{ marginBottom: 0 }}>{genErr}</div>}
      </div>

      <div className="glass-in row between">
        <div>
          <strong>{pool.length} {fa ? 'سؤال آماده' : 'questions ready'}</strong>
          <div className="muted sm">{fa ? 'شامل چهارگزینه‌ای، مرتب‌سازی مراحل، جای‌خالی و آزمون عملی OSCE' : 'MCQ, ordering, fill-in-the-blank & OSCE practical checklists'}</div>
        </div>
        <div className="row" style={{ margin: 0 }}>
          <label style={{ margin: 0, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <span className="sm">{fa ? 'زمان (دقیقه):' : 'Timer (min):'}</span>
            <input type="number" min={0} value={minutes} onChange={(e) => setMinutes(Math.max(0, Number(e.target.value) || 0))} style={{ width: 68 }} />
          </label>
          <button className="btn primary" disabled={!pool.length} onClick={() => start()}>{t('startQuiz')}</button>
        </div>
      </div>

      <details className="glass-in">
        <summary>＋ {fa ? 'افزودن سؤال دستی' : 'Add manual question'}</summary>
        <div className="grid2">
          <label>Type
            <select value={nq.kind} onChange={(e) => setNq({ ...nq, kind: e.target.value })}>
              <option value="mcq">MCQ</option>
              <option value="tf">True/False</option>
              <option value="ordering">Ordering Steps</option>
              <option value="osce">OSCE Practical Rubric</option>
              <option value="fill">Fill in the Blank</option>
              <option value="short">Short Answer</option>
            </select>
          </label>
          <label>{t('answer')}{nq.kind === 'mcq' ? ' (0,1,2…)' : nq.kind === 'tf' ? ' (true/false)' : ''}
            <input dir="auto" value={nq.answer} onChange={(e) => setNq({ ...nq, answer: e.target.value })} />
          </label>
        </div>
        <label>{t('question')}<textarea dir="auto" rows={2} value={nq.question} onChange={(e) => setNq({ ...nq, question: e.target.value })} /></label>
        <label>{nq.kind === 'ordering' ? 'Steps in correct order (one per line)' : nq.kind === 'osce' ? 'Rubric checklist items (one per line)' : 'Options (one per line)'}<textarea dir="auto" rows={3} value={nq.options} onChange={(e) => setNq({ ...nq, options: e.target.value })} /></label>
        <label>{t('explanation')}<textarea dir="auto" rows={2} value={nq.explanation} onChange={(e) => setNq({ ...nq, explanation: e.target.value })} /></label>
        <button className="btn primary" onClick={addQ}>{t('add')}</button>
      </details>

      <h3>{t('mistakes')} ({mistakes.filter((m: any) => !m.resolved).length})</h3>
      <button className="btn" disabled={!mistakes.some((m: any) => !m.resolved)} onClick={sendMistakes}>
        <Sparkles size={15} /> {t('analyzeMistakes')}
      </button>
      <ul className="list">
        {mistakes.filter((m: any) => !m.resolved).slice(0, 20).map((m: any) => (
          <li key={m.id}>
            <span dir="auto">{m.question}</span>
            <button className="chip" onClick={() => put('mistakes', { ...m, resolved: true })}>✓</button>
          </li>
        ))}
      </ul>

      <h3>{fa ? 'بانک سؤالات' : 'Question Bank'}</h3>
      <ul className="list">
        {pool.slice(0, 40).map((q: Q) => (
          <li key={q.id}>
            <span dir="auto">
              <small className="muted">{kindLabel(q.kind)} · </small>
              {q.question}
            </span>
            <button className="chip" onClick={() => del('questions', q.id)} aria-label="Delete question"><Trash2 size={13} /></button>
          </li>
        ))}
      </ul>

      <AIResults action="mistakes" system={system} sub={sub} />
    </div>
  );
}
