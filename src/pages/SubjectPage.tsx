import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  Clapperboard,
  Gamepad2,
  Globe,
  GitBranch,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { del, put, uid, useStore } from '../db/db';
import { sysById } from '../data/galaxy';
import { SUBJECT_IMAGES } from '../data/seedContent';
import { useI18n } from '../i18n';
import { today } from '../lib/util';
import { Markdown } from '../components/Markdown';
import { AIConnector } from '../ai/AIConnector';
import FlashcardsPage from './FlashcardsPage';
import QuizPage from './QuizPage';
import LibraryPage from './LibraryPage';
import { Calculators } from './Calculators';
import { AIResults } from '../components/AIResults';
import { MindMapView } from '../components/MindMapView';
import { StoryCinemaPlayer } from '../components/StoryCinemaPlayer';
import { GameArcade } from '../components/GameArcade';
import { addXP, openAIDock } from '../lib/aiBus';
import { MindMapNode } from '../lib/learning';

type Field = { key: string; label: string; area?: boolean; type?: string };
const KINDS: Record<string, { fields: Field[]; title?: string }> = {
  note: { fields: [] },
  case: { fields: [{ key: 'diagnosis', label: 'Final diagnosis' }, { key: 'mistakes', label: 'Mistakes / pitfalls', area: true }] },
  product: { fields: [{ key: 'brand', label: 'Brand / manufacturer' }, { key: 'composition', label: 'Composition' }, { key: 'indications', label: 'Indications', area: true }, { key: 'contra', label: 'Contraindications', area: true }, { key: 'evidence', label: 'Evidence level / source' }] },
  protocol: { fields: [{ key: 'area', label: 'Area / depth / plane' }, { key: 'technique', label: 'Technique notes', area: true }, { key: 'safety', label: 'Safety & complications', area: true }, { key: 'source', label: 'Source (guideline / label)' }] },
  snippet: { fields: [{ key: 'lang', label: 'Language' }] },
  project: { fields: [{ key: 'status', label: 'Status (idea/doing/done)' }, { key: 'url', label: 'URL' }] },
  article: { fields: [{ key: 'authors', label: 'Authors' }, { key: 'year', label: 'Year' }, { key: 'journal', label: 'Journal' }, { key: 'doi', label: 'DOI / PMID (manually verified)' }, { key: 'design', label: 'Study design' }, { key: 'findings', label: 'Data extraction / findings', area: true }] },
  pico: { fields: [{ key: 'p', label: 'P — Population / Problem', area: true }, { key: 'i', label: 'I — Intervention / Exposure', area: true }, { key: 'c', label: 'C — Comparison', area: true }, { key: 'o', label: 'O — Outcome', area: true }, { key: 'question', label: 'Research question', area: true }] },
  vocab: { fields: [{ key: 'example', label: 'Example' }] },
};

const TABS: Record<string, string[]> = {
  medicine: ['lessons', 'mindmap', 'games', 'quiz', 'cards', 'case', 'note', 'calc', 'docs', 'ai', 'results'],
  aesthetic: ['lessons', 'mindmap', 'games', 'quiz', 'cards', 'product', 'protocol', 'note', 'docs', 'ai', 'results'],
  programming: ['lessons', 'mindmap', 'games', 'quiz', 'cards', 'snippet', 'project', 'note', 'docs', 'ai', 'results'],
  ai: ['lessons', 'mindmap', 'games', 'quiz', 'cards', 'snippet', 'project', 'note', 'docs', 'ai', 'results'],
  research: ['lessons', 'mindmap', 'games', 'quiz', 'cards', 'article', 'pico', 'project', 'note', 'docs', 'ai', 'results'],
  language: ['lessons', 'mindmap', 'games', 'quiz', 'cards', 'vocab', 'note', 'docs', 'ai', 'results'],
};

const SOURCES = [
  ['PubMed', 'https://pubmed.ncbi.nlm.nih.gov/'],
  ['Europe PMC', 'https://europepmc.org/'],
  ['Crossref', 'https://search.crossref.org/'],
  ['Google Scholar', 'https://scholar.google.com/'],
];

function Records({ kind, system, sub }: { kind: string; system: string; sub: string }) {
  const { t } = useI18n();
  const all = useStore('notes');
  const cfg = KINDS[kind];
  const [d, setD] = useState<any>({ title: '', body: '', fields: {} });
  const [editing, setEditing] = useState<string | null>(null);
  const items = all.filter((n: any) => n.kind === kind && ((n.system === system && n.sub === sub) || !n.system));
  const save = async () => {
    if (!d.title.trim()) return;
    await put('notes', { id: editing || uid(), kind, system, sub, title: d.title, body: d.body, fields: d.fields, date: today() });
    setD({ title: '', body: '', fields: {} });
    setEditing(null);
  };
  return (
    <div>
      <div className="glass-in">
        <label>{t('title')}<input dir="auto" value={d.title} onChange={(e) => setD({ ...d, title: e.target.value })} /></label>
        {cfg.fields.map((f) => (
          <label key={f.key}>
            {f.label}
            {f.area
              ? <textarea dir="auto" rows={2} value={d.fields[f.key] || ''} onChange={(e) => setD({ ...d, fields: { ...d.fields, [f.key]: e.target.value } })} />
              : <input dir="auto" value={d.fields[f.key] || ''} onChange={(e) => setD({ ...d, fields: { ...d.fields, [f.key]: e.target.value } })} />}
          </label>
        ))}
        <label>{t('content')}<textarea dir={kind === 'snippet' ? 'ltr' : 'auto'} className={kind === 'snippet' ? 'mono' : ''} rows={kind === 'snippet' ? 8 : 4} value={d.body} onChange={(e) => setD({ ...d, body: e.target.value })} /></label>
        <div className="row">
          <button className="btn primary" onClick={save}>{editing ? t('save') : t('add')}</button>
          {editing && <button className="btn" onClick={() => { setEditing(null); setD({ title: '', body: '', fields: {} }); }}>{t('cancel')}</button>}
        </div>
      </div>
      {items.length === 0 && <p className="muted">{t('empty')}</p>}
      {items.map((n: any) => (
        <div key={n.id} className="card-in">
          <div className="row between">
            <b dir="auto">{n.title}</b>
            <span>
              {!n.system && <button className="chip" onClick={() => put('notes', { ...n, system, sub })}>↪ {t('moveHere')}</button>}
              <button className="chip" onClick={() => { setEditing(n.id); setD({ title: n.title, body: n.body, fields: n.fields || {} }); }}>{t('edit')}</button>
              <button className="chip" onClick={() => del('notes', n.id)}>✕</button>
            </span>
          </div>
          {cfg.fields.map((f) => (n.fields?.[f.key] ? <div key={f.key} dir="auto"><span className="muted">{f.label}: </span>{n.fields[f.key]}</div> : null))}
          {kind === 'snippet' ? <pre dir="ltr" className="md-pre">{n.body}</pre> : <Markdown text={n.body} />}
        </div>
      ))}
    </div>
  );
}

function Lessons({ system, sub, onOpenQuiz }: { system: string; sub: string; onOpenQuiz: () => void }) {
  const { t, lang } = useI18n();
  const fa = lang === 'fa';
  const all = useStore('lessons');
  const exactItems = all.filter((l: any) => l.system === system && l.sub === sub);
  const sysItems = all.filter((l: any) => l.system === system);
  const items = exactItems.length > 0 ? exactItems : sysItems.length > 0 ? sysItems : all.filter((l: any) => !l.system);
  const exploreMore = items.length < 3 ? all.filter((l: any) => !items.some((x: any) => x.id === l.id)).slice(0, 6) : [];

  const blank = { title: '', description: '', difficulty: 'intermediate', durationMin: 30, objectives: '', content: '', keyPoints: '', references: '' };
  const [d, setD] = useState<any>(blank);
  const [editing, setEditing] = useState<any>(null);
  const [viewId, setViewId] = useState<string | null>(null);
  const [lessonMode, setLessonMode] = useState<'read' | 'mindmap' | 'cinema'>('read');

  // AI Lesson Builder state
  const [aiTopic, setAiTopic] = useState('');
  const [aiWeb, setAiWeb] = useState(true);
  const [aiBusy, setAiBusy] = useState(false);
  const [aiErr, setAiErr] = useState('');
  const [mmBusy, setMmBusy] = useState(false);

  const lines = (s: string) => s.split('\n').map((x) => x.trim()).filter(Boolean);
  const save = async () => {
    if (!d.title.trim()) return;
    await put('lessons', {
      ...(editing || {}),
      id: editing?.id || uid(),
      system,
      sub,
      title: d.title,
      description: d.description,
      difficulty: d.difficulty,
      durationMin: Number(d.durationMin) || 30,
      objectives: lines(d.objectives),
      content: d.content,
      keyPoints: lines(d.keyPoints),
      references: lines(d.references),
      imageUrl: editing?.imageUrl || SUBJECT_IMAGES[system] || '',
      done: editing?.done || false,
      created: editing?.created || today(),
    });
    setD(blank);
    setEditing(null);
  };

  const generateFullLesson = async () => {
    if (!aiTopic.trim() || aiBusy) return;
    setAiBusy(true);
    setAiErr('');
    try {
      const resp = await fetch('/api/ai/generate-lesson', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          topic: aiTopic.trim(),
          system,
          level: 'intermediate',
          lang,
          useWebSearch: aiWeb,
        }),
      });
      const data = await resp.json().catch(() => ({}));
      if (!resp.ok) throw new Error(data?.error || `HTTP ${resp.status}`);
      const gen = data.lesson;
      const newId = uid();
      const refs = Array.isArray(gen.references) ? gen.references : [];
      if (Array.isArray(data.sources)) {
        data.sources.slice(0, 4).forEach((s: any) => refs.push(`${s.title || s.url} — ${s.url}`));
      }
      await put('lessons', {
        id: newId,
        system,
        sub,
        title: gen.title || aiTopic.trim(),
        description: gen.description || '',
        difficulty: gen.difficulty || 'intermediate',
        durationMin: Number(gen.durationMin) || 25,
        objectives: Array.isArray(gen.objectives) ? gen.objectives : [],
        content: gen.content || '',
        keyPoints: Array.isArray(gen.keyPoints) ? gen.keyPoints : [],
        references: refs,
        mindMap: gen.mindMap,
        slides: Array.isArray(gen.slides) ? gen.slides : [],
        imageUrl: SUBJECT_IMAGES[system] || '',
        imageCaption: gen.title || aiTopic.trim(),
        done: false,
        created: today(),
        source: 'gemini',
      });
      addXP(40);
      setAiTopic('');
      setViewId(newId);
      setLessonMode('read');
    } catch (err: any) {
      setAiErr(err?.message || (fa ? 'خطا در تولید درس با AI.' : 'AI lesson generation failed.'));
    } finally {
      setAiBusy(false);
    }
  };

  const regenerateMindMap = async (lesson: any, topicOverride?: string) => {
    setMmBusy(true);
    setAiErr('');
    try {
      const resp = await fetch('/api/ai/generate-mindmap', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          topic: topicOverride || lesson.title,
          notes: lesson.content?.slice(0, 3500) || '',
          lang,
        }),
      });
      const data = await resp.json().catch(() => ({}));
      if (!resp.ok) throw new Error(data?.error || `HTTP ${resp.status}`);
      await put('lessons', { ...lesson, mindMap: data.mindMap });
    } catch (err: any) {
      setAiErr(err?.message || 'Mind map generation failed');
    } finally {
      setMmBusy(false);
    }
  };

  const v = all.find((l: any) => l.id === viewId);
  useEffect(() => {
    if (viewId && !v) setViewId(null);
  }, [viewId, v]);

  if (v) {
    const fallbackMindMap: MindMapNode = v.mindMap || {
      id: v.id + '-root',
      label: v.title,
      detail: v.description || '',
      children: (v.keyPoints || []).map((kp: string, idx: number) => ({
        id: `${v.id}-kp-${idx}`,
        label: kp.length > 34 ? kp.slice(0, 34) + '…' : kp,
        detail: kp,
      })),
    };

    const slides = Array.isArray(v.slides) && v.slides.length > 0
      ? v.slides
      : [
          {
            title: v.title,
            narration: v.description || v.keyPoints?.[0] || '',
            bulletPoints: v.objectives?.length ? v.objectives : (v.keyPoints || []).slice(0, 3),
            imageUrl: v.imageUrl || SUBJECT_IMAGES[v.system] || undefined,
          },
        ];

    return (
      <div className="lesson-reader">
        <div className="row between">
          <div className="row" style={{ margin: 0 }}>
            <button className="btn sm" onClick={() => setViewId(null)}>
              <ArrowLeft size={15} /> {fa ? 'لیست درس‌ها' : 'Lessons'}
            </button>
            <button
              className={'btn sm' + (v.done ? ' primary' : '')}
              onClick={() => {
                const nextDone = !v.done;
                if (nextDone) addXP(50);
                put('lessons', { ...v, done: nextDone, doneAt: nextDone ? today() : undefined });
              }}
            >
              <CheckCircle2 size={15} /> {v.done ? (fa ? 'تکمیل شده' : 'Completed') : t('markDone')}
            </button>
          </div>
          <div className="row" style={{ margin: 0 }}>
            <button
              className="btn sm"
              onClick={() =>
                openAIDock({
                  contextTitle: v.title,
                  context: `${v.title}\n${v.content?.slice(0, 3500) || ''}`,
                  prompt: fa ? `درباره درس «${v.title}» سؤال دارم:` : `Question about "${v.title}":`,
                  system: v.system,
                })
              }
            >
              <Sparkles size={14} /> {fa ? 'پرسش از AI' : 'Ask AI'}
            </button>
            <button
              className="btn sm"
              onClick={() =>
                openAIDock({
                  contextTitle: v.title,
                  context: `${v.title}\n${v.description || ''}`,
                  prompt: fa ? `آخرین گایدلاین‌ها، پیشرفت‌ها و منابع اینترنتی درباره «${v.title}» را جستجو و خلاصه کن.` : `Search latest guidelines and web evidence for "${v.title}".`,
                  system: v.system,
                  useWebSearch: true,
                  autoSend: true,
                })
              }
            >
              <Globe size={14} /> {fa ? 'بروزرسانی وب' : 'Web update'}
            </button>
            <button className="btn sm danger" onClick={() => { del('lessons', v.id); setViewId(null); }} aria-label="Delete lesson">
              <Trash2 size={14} />
            </button>
          </div>
        </div>

        {lessonMode === 'read' ? (
          <header className="lesson-hero">
            {(v.imageUrl || SUBJECT_IMAGES[v.system]) && (
              <div className="lesson-hero-media">
                <img src={v.imageUrl || SUBJECT_IMAGES[v.system]} alt={v.title} referrerPolicy="no-referrer" />
                <div className="cinema-scrim" />
                <div className="lesson-hero-overlay">
                  <span className="lesson-kicker">
                    {t(v.difficulty)} · {v.durationMin} {t('min')}
                    {v.done ? (fa ? ' · تکمیل‌شده' : ' · Done') : ''}
                  </span>
                  <h2 dir="auto">{v.title}</h2>
                  <p dir="auto">{v.description}</p>
                </div>
              </div>
            )}
          </header>
        ) : (
          <div className="lesson-compact-head">
            <h2 dir="auto">{v.title}</h2>
            <span className="lesson-kicker">{t(v.difficulty)} · {v.durationMin} {t('min')}</span>
          </div>
        )}

        {aiErr && <div className="warn">{aiErr}</div>}

        <div className="lesson-mode-bar">
          <button className={'chip' + (lessonMode === 'read' ? ' on' : '')} onClick={() => setLessonMode('read')}>
            <BookOpen size={14} style={{ display: 'inline', verticalAlign: 'middle', marginInlineEnd: 4 }} />
            {fa ? 'درس کامل و جدول‌ها' : 'Lesson & Tables'}
          </button>
          <button className={'chip' + (lessonMode === 'mindmap' ? ' on' : '')} onClick={() => setLessonMode('mindmap')}>
            <GitBranch size={14} style={{ display: 'inline', verticalAlign: 'middle', marginInlineEnd: 4 }} />
            {fa ? 'مایندمپ گرافیکی' : 'Graphical Mind Map'}
          </button>
          <button className={'chip' + (lessonMode === 'cinema' ? ' on' : '')} onClick={() => setLessonMode('cinema')}>
            <Clapperboard size={14} style={{ display: 'inline', verticalAlign: 'middle', marginInlineEnd: 4 }} />
            {fa ? 'آموزش فیلمی / داستانی' : 'Cinema Story Mode'}
          </button>
          <button className="chip" onClick={onOpenQuiz}>
            <Gamepad2 size={14} style={{ display: 'inline', verticalAlign: 'middle', marginInlineEnd: 4 }} />
            {fa ? 'رفتن به آزمون' : 'Take Quiz'}
          </button>
        </div>

        {lessonMode === 'read' && (
          <div className="lesson-body-rich">
            {v.objectives?.length > 0 && (
              <section className="glass-in">
                <h3 style={{ marginTop: 0 }}>{t('objectives')}</h3>
                <Markdown text={v.objectives.map((x: string) => '- ' + x).join('\n')} />
              </section>
            )}
            <Markdown text={v.content} />
            {v.keyPoints?.length > 0 && (
              <section className="card-in">
                <h3 style={{ marginTop: 0 }}>{t('keyPoints')}</h3>
                <Markdown text={v.keyPoints.map((x: string) => '- ' + x).join('\n')} />
              </section>
            )}
            {v.references?.length > 0 && (
              <section className="glass-in">
                <h3 style={{ marginTop: 0 }}>{t('references')}</h3>
                <Markdown text={v.references.map((x: string) => '- ' + x).join('\n')} />
              </section>
            )}
            <div className="row" style={{ marginTop: 18 }}>
              <button className="btn primary" onClick={() => setLessonMode('mindmap')}>
                <GitBranch size={16} /> {fa ? 'مشاهده مایندمپ این درس' : 'Open Lesson Mind Map'}
              </button>
              <button className="btn" onClick={() => setLessonMode('cinema')}>
                <Clapperboard size={16} /> {fa ? 'مرور به صورت داستانی و صوتی' : 'Play Story Mode'}
              </button>
              <button
                className="btn"
                onClick={() => {
                  setEditing(v);
                  setD({
                    ...v,
                    objectives: (v.objectives || []).join('\n'),
                    keyPoints: (v.keyPoints || []).join('\n'),
                    references: (v.references || []).join('\n'),
                  });
                  setViewId(null);
                }}
              >
                {t('edit')}
              </button>
            </div>
          </div>
        )}

        {lessonMode === 'mindmap' && (
          <MindMapView
            data={fallbackMindMap}
            system={v.system}
            generating={mmBusy}
            onChange={(nextTree) => put('lessons', { ...v, mindMap: nextTree })}
            onGenerateAI={(topic) => regenerateMindMap(v, topic)}
          />
        )}

        {lessonMode === 'cinema' && (
          <StoryCinemaPlayer
            title={v.title}
            slides={slides}
            fallbackImage={v.imageUrl || SUBJECT_IMAGES[v.system]}
          />
        )}
      </div>
    );
  }

  return (
    <div>
      <div className="ai-builder-box glass-in">
        <div className="row between" style={{ marginTop: 0 }}>
          <strong>
            <Sparkles size={16} style={{ display: 'inline', verticalAlign: 'middle', marginInlineEnd: 6 }} />
            {fa ? 'ساخت خودکار درس کامل + جدول + مایندمپ + استوری‌بورد با AI' : 'AI Full Lesson Generator (Tables + Mind Map + Storyboard)'}
          </strong>
          <label className="chk">
            <input type="checkbox" checked={aiWeb} onChange={(e) => setAiWeb(e.target.checked)} />
            <span>{fa ? 'جستجوی زنده وب' : 'Live Web Search'}</span>
          </label>
        </div>
        <div className="row" style={{ marginBottom: 0 }}>
          <input
            dir="auto"
            style={{ flex: 1, minWidth: 220 }}
            value={aiTopic}
            onChange={(e) => setAiTopic(e.target.value)}
            placeholder={fa ? 'مثلاً: مدیریت آنافیلاکسی، MD Codes گونه، یا الگوریتم Attention...' : 'e.g., Anaphylaxis management, MD Codes cheek, Transformer attention...'}
          />
          <button className="btn primary" disabled={aiBusy || !aiTopic.trim()} onClick={generateFullLesson}>
            {aiBusy ? (fa ? 'در حال نگارش و طراحی...' : 'Generating...') : (fa ? 'ساخت درس جدید' : 'Generate Lesson')}
          </button>
        </div>
        {aiErr && <div className="warn" style={{ marginBottom: 0 }}>{aiErr}</div>}
      </div>

      <details className="glass-in" open={!!editing}>
        <summary><Plus size={14} style={{ display: 'inline', verticalAlign: 'middle' }} /> {t('lessonNew')} ({fa ? 'دستی' : 'manual'})</summary>
        <label>{t('title')}<input dir="auto" value={d.title} onChange={(e) => setD({ ...d, title: e.target.value })} /></label>
        <label>{t('description')}<input dir="auto" value={d.description} onChange={(e) => setD({ ...d, description: e.target.value })} /></label>
        <div className="grid2">
          <label>{t('difficulty')}<select value={d.difficulty} onChange={(e) => setD({ ...d, difficulty: e.target.value })}>{['beginner', 'intermediate', 'advanced'].map((x) => <option key={x} value={x}>{t(x)}</option>)}</select></label>
          <label>{t('duration')}<input type="number" value={d.durationMin} onChange={(e) => setD({ ...d, durationMin: e.target.value })} /></label>
        </div>
        <label>{t('objectives')}<textarea dir="auto" rows={3} value={d.objectives} onChange={(e) => setD({ ...d, objectives: e.target.value })} /></label>
        <label>{t('content')} (Markdown)<textarea dir="auto" rows={10} className="mono" value={d.content} onChange={(e) => setD({ ...d, content: e.target.value })} /></label>
        <label>{t('keyPoints')}<textarea dir="auto" rows={3} value={d.keyPoints} onChange={(e) => setD({ ...d, keyPoints: e.target.value })} /></label>
        <label>{t('references')}<textarea dir="auto" rows={3} value={d.references} onChange={(e) => setD({ ...d, references: e.target.value })} /></label>
        <div className="row">
          <button className="btn primary" onClick={save}>{t('save')}</button>
          {editing && <button className="btn" onClick={() => { setEditing(null); setD(blank); }}>{t('cancel')}</button>}
        </div>
      </details>

      {items.length === 0 && <p className="muted">{t('empty')}</p>}
      <div className="lesson-showcase-grid">
        {items.map((l: any) => (
          <button key={l.id} type="button" className="lesson-card-rich" onClick={() => { setViewId(l.id); setLessonMode('read'); }}>
            <div className="lesson-card-img">
              <img src={l.imageUrl || SUBJECT_IMAGES[l.system]} alt={l.title} referrerPolicy="no-referrer" />
              <div className="cinema-scrim" />
              <span className="lesson-card-meta">
                {t(l.difficulty)} · {l.durationMin} {t('min')}
                {l.done ? ' · ✓' : ''}
              </span>
            </div>
            <div className="lesson-card-content">
              <b dir="auto">{l.title}</b>
              <p dir="auto" className="muted sm">{l.description}</p>
              <span className="lesson-card-features">
                {fa ? 'جدول‌بندی · مایندمپ گرافیکی · حالت داستانی' : 'Tables · Mind Map · Story Mode'}
              </span>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}

export default function SubjectPage({ system, sub }: { system: string; sub: string }) {
  const { t, lang } = useI18n();
  const fa = lang === 'fa';
  const sys = sysById(system);
  const lessons = useStore('lessons');
  const cards = useStore('cards');
  const tabs = useMemo(() => TABS[system] || ['lessons', 'mindmap', 'games', 'quiz', 'cards', 'note', 'docs', 'ai', 'results'], [system]);
  const [tab, setTab] = useState('lessons');
  const [mmGenerating, setMmGenerating] = useState(false);
  const [mmError, setMmError] = useState('');

  if (!sys) return <p>{t('empty')}</p>;

  const activeLesson =
    lessons.find((l: any) => l.system === system && l.sub === sub && l.mindMap) ||
    lessons.find((l: any) => l.system === system && l.mindMap) ||
    lessons.find((l: any) => l.mindMap);

  const label = (x: string) => {
    if (x === 'mindmap') return fa ? 'مایندمپ' : 'Mind Map';
    if (x === 'games') return fa ? 'بازی و داستان' : 'Play & Story';
    return t('tab.' + x);
  };

  const generateStandaloneMap = async (topic: string) => {
    setMmGenerating(true);
    setMmError('');
    try {
      const resp = await fetch('/api/ai/generate-mindmap', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ topic, lang }),
      });
      const data = await resp.json().catch(() => ({}));
      if (!resp.ok) throw new Error(data?.error || `HTTP ${resp.status}`);
      if (activeLesson) {
        await put('lessons', { ...activeLesson, mindMap: data.mindMap });
      }
    } catch (err: any) {
      setMmError(err?.message || 'Mind map generation failed');
    } finally {
      setMmGenerating(false);
    }
  };

  return (
    <div>
      {system === 'medicine' && <div className="warn sm">{t('warnMedical')}</div>}
      {system === 'aesthetic' && <><div className="warn sm">{t('warnAesthetic')}</div></>}
      {system === 'research' && (
        <div className="row">
          {SOURCES.map(([n, u]) => (
            <a key={n} className="chip" href={u} target="_blank" rel="noopener noreferrer">↗ {n}</a>
          ))}
        </div>
      )}
      <div className="tabs">
        {tabs.map((x) => (
          <button key={x} className={'chip' + (tab === x ? ' on' : '')} onClick={() => setTab(x)}>
            {label(x)}
          </button>
        ))}
      </div>

      {tab === 'lessons' && <Lessons system={system} sub={sub} onOpenQuiz={() => setTab('quiz')} />}
      {tab === 'mindmap' && (
        <div>
          {mmError && <div className="warn">{mmError}</div>}
          <MindMapView
            data={
              activeLesson?.mindMap || {
                id: 'sys-root',
                label: sys[lang],
                detail: fa ? 'نقشه مفهومی کلان این کهکشان' : 'Overview concept map',
                children: sys.subs.slice(0, 6).map((s) => ({
                  id: s.id,
                  label: s[lang],
                  detail: fa ? `سرفصل تخصصی ${s.fa}` : `Core topic: ${s.en}`,
                })),
              }
            }
            system={system}
            generating={mmGenerating}
            onChange={activeLesson ? (nextTree) => put('lessons', { ...activeLesson, mindMap: nextTree }) : undefined}
            onGenerateAI={generateStandaloneMap}
          />
        </div>
      )}
      {tab === 'games' && <GameArcade cards={cards} system={system} />}
      {tab === 'calc' && <Calculators />}
      {tab === 'cards' && <FlashcardsPage system={system} sub={sub} />}
      {tab === 'quiz' && <QuizPage system={system} sub={sub} />}
      {tab === 'docs' && <LibraryPage system={system} />}
      {tab === 'results' && <AIResults system={system} sub={sub} />}
      {tab === 'ai' && (
        <AIConnector
          onResults={() => setTab('results')}
          system={system}
          sub={sub}
          action={system === 'language' ? 'writing' : system === 'medicine' ? 'medicalcase' : 'lesson'}
        />
      )}
      {KINDS[tab] && <Records key={tab} kind={tab} system={system} sub={sub} />}
    </div>
  );
}
