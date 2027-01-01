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
import { normalizeSystemId, sysById } from '../data/galaxy';
import {
  AESTHETIC_LESSON_15_SECTIONS,
  CurriculumTopic,
  MEDICAL_LESSON_18_SECTIONS,
  STATUS_META,
  TopicStatus,
} from '../data/personalCurriculum';
import { resolveLessonImage, SUBJECT_IMAGES } from '../data/seedContent';
import { useI18n } from '../i18n';
import { go } from '../lib/hooks';
import { today } from '../lib/util';
import { Markdown } from '../components/Markdown';
import { AIConnector } from '../ai/AIConnector';
import FlashcardsPage from './FlashcardsPage';
import QuizPage from './QuizPage';
import LibraryPage from './LibraryPage';
import { Calculators } from './Calculators';
import { AIResults } from '../components/AIResults';
import { MindMapView } from '../components/MindMapView';
import { BookReader } from '../components/BookReader';
import { GameArcade } from '../components/GameArcade';
import { AestheticAtlas } from '../components/AestheticAtlas';
import VisualAtlasPage from './VisualAtlasPage';
import { addXP, openAIDock } from '../lib/aiBus';
import { apiFetchJson } from '../lib/apiClient';
import { buildRichMindMapFromLesson } from '../lib/learning';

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
  medicine: ['lessons', 'images', 'mindmap', 'games', 'quiz', 'cards', 'case', 'note', 'calc', 'docs', 'ai', 'results'],
  aesthetic: ['lessons', 'images', 'catalog', 'mindmap', 'games', 'quiz', 'cards', 'product', 'protocol', 'note', 'docs', 'ai', 'results'],
  biomedical: ['lessons', 'images', 'mindmap', 'games', 'quiz', 'cards', 'protocol', 'article', 'pico', 'note', 'docs', 'ai', 'results'],
  ai: ['lessons', 'images', 'mindmap', 'games', 'quiz', 'cards', 'article', 'pico', 'snippet', 'project', 'note', 'docs', 'ai', 'results'],
  programming: ['lessons', 'images', 'mindmap', 'games', 'quiz', 'cards', 'snippet', 'project', 'note', 'docs', 'ai', 'results'],
  english: ['lessons', 'images', 'mindmap', 'games', 'quiz', 'cards', 'vocab', 'note', 'docs', 'ai', 'results'],
  spanish: ['lessons', 'images', 'mindmap', 'games', 'quiz', 'cards', 'vocab', 'note', 'docs', 'ai', 'results'],
  career: ['lessons', 'images', 'mindmap', 'games', 'quiz', 'cards', 'project', 'note', 'docs', 'ai', 'results'],
};

const SOURCES = [
  ['PubMed', 'https://pubmed.ncbi.nlm.nih.gov/'],
  ['PRISMA-ScR', 'https://www.prisma-statement.org/scoping'],
  ['Cochrane', 'https://www.cochranelibrary.com/'],
  ['Europe PMC', 'https://europepmc.org/'],
];

function Records({ kind, system, sub }: { kind: string; system: string; sub: string }) {
  const { t } = useI18n();
  const all = useStore('notes');
  const cfg = KINDS[kind];
  const [d, setD] = useState<any>({ title: '', body: '', fields: {} });
  const [editing, setEditing] = useState<string | null>(null);
  const items = all.filter((n: any) => n.kind === kind && normalizeSystemId(n.system) === system && n.sub === sub);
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
  const curriculum = useStore('curriculum') as CurriculumTopic[];
  const items = all.filter((l: any) => normalizeSystemId(l.system) === system && l.sub === sub);
  const matchingTopics = curriculum.filter((c) => normalizeSystemId(c.system) === system && c.sub === sub);
  const topicById = useMemo(() => new Map(curriculum.map((c) => [c.id, c])), [curriculum]);

  const blank = { title: '', description: '', difficulty: 'intermediate', durationMin: 30, objectives: '', content: '', keyPoints: '', references: '' };
  const [d, setD] = useState<any>(blank);
  const [editing, setEditing] = useState<any>(null);
  const [viewId, setViewId] = useState<string | null>(null);
  const [lessonMode, setLessonMode] = useState<'read' | 'mindmap' | 'cinema'>('read');

  // AI Lesson Builder state
  const [aiTopic, setAiTopic] = useState('');
  const [aiWeb, setAiWeb] = useState(true);
  const [aiBusy, setAiBusy] = useState(false);
  const [deepenBusy, setDeepenBusy] = useState(false);
  const [aiErr, setAiErr] = useState('');
  const [mmBusy, setMmBusy] = useState(false);
  const [showBuilder, setShowBuilder] = useState(false);
  const [showCurriculum, setShowCurriculum] = useState(false);
  const [showGuide, setShowGuide] = useState(false);
  const [showManual, setShowManual] = useState(false);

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
      imageUrl: editing?.imageUrl || resolveLessonImage(system, sub, d.title),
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
      const res = await apiFetchJson<any>(
        '/api/ai/generate-lesson',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            topic: aiTopic.trim(),
            system,
            level: 'intermediate',
            lang,
            useWebSearch: aiWeb,
          }),
        },
        lang
      );
      if (!res.ok || !res.data?.lesson) throw new Error(res.error || (fa ? 'خطا در تولید درس با AI.' : 'AI lesson generation failed.'));
      const data = res.data;
      const gen = data.lesson;
      const newId = uid();
      const refs = Array.isArray(gen.references) ? gen.references : [];
      if (Array.isArray(data.sources)) {
        data.sources.slice(0, 4).forEach((s: any) => refs.push(`${s.title || s.url} — ${s.url}`));
      }
      const fetchedImages = Array.isArray(data.images) ? data.images : [];
      await put('lessons', {
        id: newId,
        system,
        sub,
        title: gen.title || aiTopic.trim(),
        description: gen.description || '',
        difficulty: gen.difficulty || 'intermediate',
        durationMin: Number(gen.durationMin) || 35,
        objectives: Array.isArray(gen.objectives) ? gen.objectives : [],
        content: gen.content || '',
        keyPoints: Array.isArray(gen.keyPoints) ? gen.keyPoints : [],
        references: refs,
        mindMap: gen.mindMap,
        slides: Array.isArray(gen.slides) ? gen.slides : [],
        imageUrl: resolveLessonImage(system, sub, gen.title || aiTopic) || fetchedImages[0]?.url,
        imageCaption: gen.title || aiTopic.trim(),
        galleryImages: fetchedImages,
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
      const res = await apiFetchJson<any>(
        '/api/ai/generate-mindmap',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            topic: topicOverride || lesson.title,
            notes: lesson.content?.slice(0, 3500) || '',
            lang,
          }),
        },
        lang
      );
      if (!res.ok || !res.data) throw new Error(res.error || 'Mind map generation failed');
      const data = res.data;
      await put('lessons', { ...lesson, mindMap: data.mindMap });
    } catch (err: any) {
      setAiErr(err?.message || 'Mind map generation failed');
    } finally {
      setMmBusy(false);
    }
  };

  const deepenLesson = async (lesson: any) => {
    if (deepenBusy) return;
    setDeepenBusy(true);
    setAiErr('');
    try {
      const res = await apiFetchJson<any>(
        '/api/ai/expand-lesson',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            title: lesson.title,
            content: lesson.content || '',
            system: lesson.system || system,
            lang,
          }),
        },
        lang
      );
      if (!res.ok || !res.data?.content) throw new Error(res.error || (fa ? 'خطا در توسعه درس.' : 'Failed to expand lesson.'));
      await put('lessons', {
        ...lesson,
        content: res.data.content,
        durationMin: Math.max(Number(lesson.durationMin) || 35, Number(res.data.durationMin) || 45),
      });
    } finally {
      setDeepenBusy(false);
    }
  };

  const v = all.find((l: any) => l.id === viewId);
  useEffect(() => {
    if (viewId && !v) setViewId(null);
  }, [viewId, v]);

  if (v) {
    return (
      <BookReader
        lesson={v}
        initialMode={lessonMode === 'mindmap' ? 'mindmap' : lessonMode === 'cinema' ? 'cinema' : 'book'}
        onClose={() => setViewId(null)}
        onEdit={() => {
          setEditing(v);
          setD({
            ...v,
            objectives: (v.objectives || []).join('\n'),
            keyPoints: (v.keyPoints || []).join('\n'),
            references: (v.references || []).join('\n'),
          });
          setViewId(null);
          setShowManual(true);
        }}
        onOpenQuiz={() => {
          setViewId(null);
          onOpenQuiz();
        }}
        onRegenerateMindMap={(topic) => regenerateMindMap(v, topic)}
        mmBusy={mmBusy}
        onDeepenLesson={() => deepenLesson(v)}
        deepenBusy={deepenBusy}
      />
    );
  }

  return (
    <div>
      {/* Quick Action Bar right above the Lessons Grid */}
      <div className="lessons-action-bar">
        <div className="lessons-count-title">
          <strong>{fa ? 'درس‌های این سرفصل' : 'Lessons'}</strong>
          <span className="sub-card-count tabular">{items.length}</span>
        </div>
        <div className="lessons-quick-pills">
          <button
            type="button"
            className={'btn sm' + (showBuilder ? ' primary' : '')}
            onClick={() => setShowBuilder((s) => !s)}
          >
            <Sparkles size={14} /> {fa ? 'ساخت درس با AI' : 'AI Lesson'}
          </button>
          {matchingTopics.length > 0 && (
            <button
              type="button"
              className={'btn sm' + (showCurriculum ? ' primary' : '')}
              onClick={() => setShowCurriculum((s) => !s)}
            >
              {fa ? `سرفصل‌های برنامه درسی (${matchingTopics.length})` : `Topics (${matchingTopics.length})`}
            </button>
          )}
          <button
            type="button"
            className={'btn sm' + (showManual || editing ? ' primary' : '')}
            onClick={() => setShowManual((s) => !s)}
          >
            <Plus size={14} /> {fa ? 'درس دستی' : 'Manual'}
          </button>
          {(system === 'medicine' || system === 'aesthetic') && (
            <button
              type="button"
              className={'btn sm' + (showGuide ? ' primary' : '')}
              onClick={() => setShowGuide((s) => !s)}
            >
              {system === 'medicine' ? (fa ? 'ساختار ۱۸‌بخشی' : '18-Part Format') : (fa ? 'ساختار ۱۵‌بخشی' : '15-Part Format')}
            </button>
          )}
        </div>
      </div>

      {showBuilder && (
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
              placeholder={fa ? 'مثلاً: گایدلاین دیابت ADA 2026، آناتومی عروقی صورت، یا کشت سلول...' : 'e.g., 2026 ADA diabetes, Facial vascular anatomy, Cell culture...'}
            />
            <button className="btn primary" disabled={aiBusy || !aiTopic.trim()} onClick={generateFullLesson}>
              {aiBusy ? (fa ? 'در حال نگارش و طراحی...' : 'Generating...') : (fa ? 'ساخت درس جدید' : 'Generate Lesson')}
            </button>
          </div>
          {aiErr && <div className="warn" style={{ marginBottom: 0 }}>{aiErr}</div>}
        </div>
      )}

      {(showManual || !!editing) && (
        <div className="glass-in">
          <div className="row between" style={{ marginTop: 0 }}>
            <strong>{t('lessonNew')} ({fa ? 'دستی' : 'manual'})</strong>
            <button type="button" className="btn sm" onClick={() => { setShowManual(false); setEditing(null); setD(blank); }}>{t('cancel')}</button>
          </div>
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
            {editing && <button className="btn" onClick={() => { setEditing(null); setD(blank); setShowManual(false); }}>{t('cancel')}</button>}
          </div>
        </div>
      )}

      {showGuide && (system === 'medicine' || system === 'aesthetic') && (
        <div className="glass-in">
          <strong>
            {system === 'medicine'
              ? (fa ? 'ساختار استاندارد ۱۸‌بخشی درس‌های پزشکی (سرپایی در برابر اورژانس)' : '18-Part Medical Lesson Structure')
              : (fa ? 'ساختار استاندارد ۱۵‌بخشی درس‌های پزشکی زیبایی' : '15-Part Aesthetic Teaching Format')}
          </strong>
          <ol className="hist" style={{ fontSize: 13 }}>
            {(system === 'medicine' ? MEDICAL_LESSON_18_SECTIONS : AESTHETIC_LESSON_15_SECTIONS).map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ol>
        </div>
      )}

      {showCurriculum && matchingTopics.length > 0 && (
        <div className="glass-in">
          <div className="row between" style={{ marginTop: 0 }}>
            <strong>{fa ? 'سرفصل‌های برنامه درسی شخصی و اتصالات بین‌رشته‌ای' : 'Curriculum Records & Interdisciplinary Cross-Links'}</strong>
            <button className="btn sm" onClick={() => go('history')}>{fa ? 'نمای کامل تاریخچه' : 'Full Audit'}</button>
          </div>
          {matchingTopics.map((tp) => {
            const st = STATUS_META[tp.status];
            return (
              <div key={tp.id} className="card-in" style={{ margin: '8px 0' }}>
                <div className="row between" style={{ marginTop: 0 }}>
                  <div>
                    <small style={{ color: st.color }}>{fa ? st.fa : st.en}{tp.isHistoricalRequest ? (fa ? ' · درخواستی قبلی' : ' · Historical request') : ''}</small>
                    <div style={{ fontWeight: 600 }} dir="auto">{fa ? tp.titleFa : tp.titleEn}</div>
                    <div className="muted sm" dir="auto">{tp.notes}</div>
                  </div>
                  <div className="row" style={{ margin: 0 }}>
                    <select
                      value={tp.status}
                      onChange={(e) => put('curriculum', { ...tp, status: e.target.value as TopicStatus, lastStudied: today() })}
                      style={{ width: 'auto', fontSize: 12, padding: '4px 8px' }}
                    >
                      {(Object.keys(STATUS_META) as TopicStatus[]).map((k) => (
                        <option key={k} value={k}>{fa ? STATUS_META[k].fa : STATUS_META[k].en}</option>
                      ))}
                    </select>
                    <button
                      className="btn sm"
                      onClick={() => {
                        setAiTopic(fa ? tp.titleFa : tp.titleEn);
                        setShowBuilder(true);
                      }}
                    >
                      {fa ? 'انتخاب برای ساخت درس' : 'Use Topic'}
                    </button>
                  </div>
                </div>
                {tp.connections?.length > 0 && (
                  <div className="row" style={{ marginBottom: 0 }}>
                    <small className="muted">{fa ? 'ارتباط با آکادمی‌های دیگر:' : 'Connected:'}</small>
                    {tp.connections.map((cid) => {
                      const target = topicById.get(cid);
                      if (!target) return null;
                      return (
                        <button key={cid} className="chip" onClick={() => go(`subject/${target.system}/${target.sub}`)}>
                          {fa ? target.titleFa.slice(0, 32) : target.titleEn.slice(0, 32)}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Lessons Showcase Grid IMMEDIATELY Visible Under Sub-section Header */}
      {items.length === 0 ? (
        <div className="glass-in" style={{ textAlign: 'center', padding: '24px 16px' }}>
          <p className="muted" style={{ margin: '0 0 12px' }}>
            {fa
              ? 'هنوز درسی برای این زیرمجموعه ثبت نشده است. درس‌های سایر زیرمجموعه‌ها اینجا نمایش داده نمی‌شوند تا محتوا قاطی نشود.'
              : 'No lessons in this subtopic yet. Lessons from other subtopics are kept separate.'}
          </p>
          <div className="row" style={{ justifyContent: 'center', margin: 0 }}>
            <button type="button" className="btn primary sm" onClick={() => setShowBuilder(true)}>
              <Sparkles size={14} /> {fa ? 'ساخت درس با AI' : 'Generate with AI'}
            </button>
            <button type="button" className="btn sm" onClick={() => setShowManual(true)}>
              <Plus size={14} /> {fa ? 'افزودن درس دستی' : 'Add Manually'}
            </button>
          </div>
        </div>
      ) : (
        <div className="lesson-showcase-grid">
          {items.map((l: any) => (
            <button key={l.id} type="button" className="lesson-card-rich" onClick={() => { setViewId(l.id); setLessonMode('read'); }}>
              <div className="lesson-card-img">
                <img src={l.imageUrl || resolveLessonImage(l.system, l.sub, l.title)} alt={l.title} referrerPolicy="no-referrer" />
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
      )}
    </div>
  );
}

export default function SubjectPage({ system, sub }: { system: string; sub: string }) {
  const { t, lang } = useI18n();
  const fa = lang === 'fa';
  const sys = sysById(system);
  const lessons = useStore('lessons');
  const cards = useStore('cards');

  const currentSub = sys?.subs.find((s) => s.id === sub) || { id: sub, fa: sub, en: sub };

  // Define 4 clean workspace categories
  type WorkspaceCategory = 'learning' | 'practice' | 'clinical' | 'ai';
  const [workspaceCat, setWorkspaceCat] = useState<WorkspaceCategory>('learning');
  const [subTab, setSubTab] = useState<string>('lessons');

  const [mmGenerating, setMmGenerating] = useState(false);
  const [mmError, setMmError] = useState('');

  const activeLesson = lessons.find(
    (l: any) => normalizeSystemId(l.system) === system && l.sub === sub && l.mindMap
  );

  const generateStandaloneMap = async (topic: string) => {
    setMmGenerating(true);
    setMmError('');
    try {
      const res = await apiFetchJson<any>(
        '/api/ai/generate-mindmap',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ topic, lang }),
        },
        lang
      );
      if (!res.ok || !res.data) throw new Error(res.error || 'Mind map generation failed');
      const data = res.data;
      if (activeLesson) {
        await put('lessons', { ...activeLesson, mindMap: data.mindMap });
      }
    } catch (err: any) {
      setMmError(err?.message || 'Mind map generation failed');
    } finally {
      setMmGenerating(false);
    }
  };

  // Determine available tools for each workspace category
  const toolsForCat = useMemo(() => {
    const list: { id: string; label: string; icon?: string }[] = [];
    if (workspaceCat === 'learning') {
      list.push({ id: 'lessons', label: fa ? 'درس‌های کامل و جدول‌بندی' : 'Comprehensive Lessons' });
      list.push({ id: 'images', label: fa ? 'اطلس تصاویر آموزشی' : 'Visual Atlas' });
      if (system === 'aesthetic') {
        list.push({ id: 'catalog', label: fa ? 'کاتالوگ محصولات زیبایی' : 'Aesthetic Catalog' });
      }
    } else if (workspaceCat === 'practice') {
      list.push({ id: 'cards', label: fa ? 'استودیوی فلش‌کارت سه‌بعدی' : 'Galactic Flashcards' });
      list.push({ id: 'quiz', label: fa ? 'آزمون و کوئیز هوشمند' : 'Smart Quiz' });
      list.push({ id: 'mindmap', label: fa ? 'مایندمپ مفهومی' : 'Concept Mind Map' });
    } else if (workspaceCat === 'clinical') {
      list.push({ id: 'games', label: fa ? 'بازی و سناریوی آموزشی' : 'Educational Arcade' });
      if (system === 'medicine') {
        list.push({ id: 'case', label: fa ? 'پرونده‌های بالینی' : 'Clinical Cases' });
        list.push({ id: 'calc', label: fa ? 'محاسبات پزشکی' : 'Calculators' });
      }
      if (system === 'aesthetic') {
        list.push({ id: 'product', label: fa ? 'مشخصات محصولات' : 'Product Specs' });
        list.push({ id: 'protocol', label: fa ? 'پروتکل‌های تزریق' : 'Protocols' });
      }
      if (system === 'biomedical' || system === 'ai') {
        list.push({ id: 'article', label: fa ? 'تحلیل مقالات' : 'Paper Extraction' });
        list.push({ id: 'pico', label: fa ? 'فرمولاسیون PICO' : 'PICO Research' });
      }
      if (system === 'programming') {
        list.push({ id: 'snippet', label: fa ? 'قطعه‌کدهای پایتون' : 'Code Snippets' });
        list.push({ id: 'project', label: fa ? 'پروژه‌های عملی' : 'Projects' });
      }
      if (system === 'english' || system === 'spanish') {
        list.push({ id: 'vocab', label: fa ? 'واژگان تخصصی' : 'Vocabulary' });
      }
      list.push({ id: 'note', label: fa ? 'یادداشت‌های من' : 'My Notes' });
    } else if (workspaceCat === 'ai') {
      list.push({ id: 'ai', label: fa ? 'دستیار خودکار LUMI AI' : 'LUMI AI Engine' });
      list.push({ id: 'results', label: fa ? 'نتایج و پیشنهادات AI' : 'AI Results' });
      list.push({ id: 'docs', label: fa ? 'کتابخانه و منابع معتبر' : 'Library & Evidence' });
    }
    return list;
  }, [workspaceCat, system, fa]);

  // Keep subTab synced with category
  const activeTool = toolsForCat.some((t) => t.id === subTab) ? subTab : toolsForCat[0]?.id || 'lessons';

  if (!sys) return <p>{t('empty')}</p>;

  return (
    <div className="subject-workspace">
      {/* Luxury Breadcrumb and Academy Header */}
      <div className="subject-top-bar">
        <div className="subject-breadcrumb">
          <button
            type="button"
            className="subject-back-link"
            onClick={() => go('planet/' + system)}
          >
            ← {fa ? sys.fa : sys.en}
          </button>
          <span className="subject-sep">/</span>
          <span className="subject-current-title">{currentSub[lang]}</span>
        </div>
        <div className="subject-actions-cluster">
          <button
            type="button"
            className="btn sm"
            onClick={() => {
              setWorkspaceCat('ai');
              setSubTab('docs');
            }}
          >
            {fa ? 'آپلود کتاب / فایل' : 'Upload File'}
          </button>
          <button
            type="button"
            className="subject-portal-btn"
            onClick={() => {
              setWorkspaceCat('ai');
              setSubTab('ai');
            }}
          >
            <Sparkles className="w-3.5 h-3.5 inline text-amber-300 me-1" />
            {fa ? 'درخواست هوشمند از LUMI AI' : 'Ask LUMI AI'}
          </button>
        </div>
      </div>

      {system === 'medicine' && <div className="warn sm">{t('warnMedical')}</div>}
      {system === 'aesthetic' && <div className="warn sm">{t('warnAesthetic')}</div>}

      {/* 4 Structured Workspace Pillars */}
      <div className="workspace-pillars-bar" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={workspaceCat === 'learning'}
          className={`workspace-pillar-tab ${workspaceCat === 'learning' ? 'active' : ''}`}
          onClick={() => {
            setWorkspaceCat('learning');
            setSubTab('lessons');
          }}
        >
          <BookOpen className="w-4 h-4 inline me-1.5" />
          {fa ? 'آموزش، درس‌ها و اطلس' : 'Curriculum & Atlas'}
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={workspaceCat === 'practice'}
          className={`workspace-pillar-tab ${workspaceCat === 'practice' ? 'active' : ''}`}
          onClick={() => {
            setWorkspaceCat('practice');
            setSubTab('cards');
          }}
        >
          <Sparkles className="w-4 h-4 inline me-1.5" />
          {fa ? 'فلش‌کارت و آزمون' : 'Flashcards & Quizzes'}
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={workspaceCat === 'clinical'}
          className={`workspace-pillar-tab ${workspaceCat === 'clinical' ? 'active' : ''}`}
          onClick={() => {
            setWorkspaceCat('clinical');
            setSubTab(system === 'medicine' ? 'case' : 'games');
          }}
        >
          <Gamepad2 className="w-4 h-4 inline me-1.5" />
          {fa ? 'پرونده‌ها، ابزارها و بازی' : 'Clinical & Practice'}
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={workspaceCat === 'ai'}
          className={`workspace-pillar-tab ${workspaceCat === 'ai' ? 'active' : ''}`}
          onClick={() => {
            setWorkspaceCat('ai');
            setSubTab('ai');
          }}
        >
          <Globe className="w-4 h-4 inline me-1.5" />
          {fa ? 'دستیار LUMI AI و منابع' : 'LUMI AI & Library'}
        </button>
      </div>

      {/* Secondary Tool Sub-Navigation (Crisp and Focused) */}
      <div className="workspace-subtools-bar">
        {toolsForCat.map((tool) => (
          <button
            key={tool.id}
            type="button"
            className={`workspace-tool-tab ${activeTool === tool.id ? 'active' : ''}`}
            onClick={() => setSubTab(tool.id)}
          >
            {tool.label}
          </button>
        ))}
      </div>

      {/* Content Canvas */}
      <div className="workspace-content-canvas">
        {activeTool === 'lessons' && <Lessons system={system} sub={sub} onOpenQuiz={() => { setWorkspaceCat('practice'); setSubTab('quiz'); }} />}
        {activeTool === 'images' && <VisualAtlasPage system={system} />}
        {activeTool === 'catalog' && system === 'aesthetic' && <AestheticAtlas />}
        {activeTool === 'cards' && <FlashcardsPage system={system} sub={sub} />}
        {activeTool === 'quiz' && <QuizPage system={system} sub={sub} />}
        {activeTool === 'mindmap' && (
          <div>
            {mmError && <div className="warn">{mmError}</div>}
            <MindMapView
              data={
                activeLesson?.mindMap?.children?.length
                  ? activeLesson.mindMap
                  : activeLesson
                  ? buildRichMindMapFromLesson(activeLesson, fa)
                  : {
                      id: 'sys-root',
                      label: currentSub[lang] || sys[lang],
                      detail: fa
                        ? `نقشه مفهومی جامع سرفصل ${currentSub.fa}. با افزودن درس یا تولید با AI، این نقشه با تمام فصل‌ها، مثال‌ها و نکات طلایی کامل می‌شود.`
                        : `Overview concept map for ${currentSub.en}. Add a lesson or generate with AI for deeper branches.`,
                      children: sys.subs.slice(0, 6).map((s) => ({
                        id: s.id,
                        label: s[lang],
                        detail: fa ? `شاخه فرعی ${s.fa} در مجموعه ${sys.fa}` : `Subtopic ${s.en} inside ${sys.en}`,
                        children: [
                          {
                            id: `${s.id}-core`,
                            label: fa ? 'مبانی و مکانیسم' : 'Core principles',
                            detail: fa ? `مرور تعاریف، ساختار و اصول پایه در ${s.fa}` : `Core theory and principles for ${s.en}`,
                          },
                          {
                            id: `${s.id}-apply`,
                            label: fa ? 'مثال و کاربرد عملی' : 'Practical examples',
                            detail: fa ? `سناریوها، پروتکل‌ها و خطاهای رایج در ${s.fa}` : `Scenarios, protocols, and pitfalls in ${s.en}`,
                          },
                        ],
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
        {activeTool === 'games' && <GameArcade cards={cards} system={system} />}
        {activeTool === 'calc' && <Calculators />}
        {activeTool === 'docs' && <LibraryPage system={system} />}
        {activeTool === 'results' && <AIResults system={system} sub={sub} />}
        {activeTool === 'ai' && (
          <AIConnector
            onResults={() => setSubTab('results')}
            system={system}
            sub={sub}
            action={system === 'english' || system === 'spanish' ? 'writing' : system === 'medicine' ? 'medicalcase' : 'lesson'}
          />
        )}
        {KINDS[activeTool] && <Records key={activeTool} kind={activeTool} system={system} sub={sub} />}
      </div>
    </div>
  );
}
