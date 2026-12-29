import { useEffect, useMemo, useRef, useState } from 'react';
import { ExternalLink, Sparkles } from 'lucide-react';
import { del, put, putMany, uid, useStore } from '../db/db';
import { normalizeSystemId, SYSTEMS } from '../data/galaxy';
import { READING_STATUS_META, ReadingStatus, SourceKind } from '../data/personalCurriculum';
import { useI18n } from '../i18n';
import { go } from '../lib/hooks';
import { today } from '../lib/util';
import { apiFetchJson } from '../lib/apiClient';
import { newSM2 } from '../lib/sm2';
import { LazyArea, LazyInput } from '../components/Lazy';
import { Markdown } from '../components/Markdown';
import { extractText, kindOf } from '../library/extract';

const SOURCE_KINDS: Array<{ id: SourceKind; fa: string; en: string }> = [
  { id: 'book', fa: 'کتاب', en: 'Book' },
  { id: 'article', fa: 'مقاله علمی', en: 'Article' },
  { id: 'guideline', fa: 'گایدلاین بالینی', en: 'Guideline' },
  { id: 'review', fa: 'مرور نظام‌مند', en: 'Systematic/Scoping Review' },
  { id: 'course', fa: 'دوره آموزشی', en: 'Course' },
  { id: 'video', fa: 'ویدیو', en: 'Video' },
  { id: 'protocol', fa: 'پروتکل', en: 'Protocol' },
  { id: 'note', fa: 'یادداشت', en: 'Note' },
  { id: 'pdf', fa: 'PDF', en: 'PDF' },
  { id: 'link', fa: 'وب‌سایت', en: 'Website' },
];

const cats = (lang: 'fa' | 'en') => [
  ...SYSTEMS.map((s) => ({ id: s.id, label: s[lang] })),
  { id: 'other', label: lang === 'fa' ? 'سایر' : 'Other' },
];

export default function LibraryPage({
  system = '',
  researchOnly = false,
}: {
  system?: string;
  researchOnly?: boolean;
}) {
  const { t, lang } = useI18n();
  const fa = lang === 'fa';
  const docs = useStore('docs');
  const lessons = useStore('lessons');

  const [q, setQ] = useState('');
  const [cat, setCat] = useState(system);
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [open, setOpen] = useState<string | null>(null);
  const [busy, setBusy] = useState('');
  const [err, setErr] = useState('');

  const [upCat, setUpCat] = useState(system || (researchOnly ? 'ai' : 'medicine'));
  const [upKind, setUpKind] = useState<SourceKind>(researchOnly ? 'article' : 'book');
  const [link, setLink] = useState('');
  const [linkTitle, setLinkTitle] = useState('');
  const [noteT, setNoteT] = useState('');
  const [noteB, setNoteB] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  const list = useMemo(() => {
    return docs
      .filter((d: any) => {
        const dCat = d.category === 'other' ? 'other' : normalizeSystemId(d.category);
        if (researchOnly && !['article', 'guideline', 'review', 'protocol'].includes(d.kind)) {
          return false;
        }
        if (cat && dCat !== cat) return false;
        const st: ReadingStatus = d.readingStatus || 'available';
        if (statusFilter && st !== statusFilter) return false;
        if (!q) return true;
        return (
          `${d.title || ''} ${d.author || ''} ${d.publisher || ''} ${(d.tags || []).join(' ')} ${d.text || ''}`
            .toLowerCase()
            .includes(q.toLowerCase())
        );
      })
      .sort((a: any, b: any) => String(b.added || '').localeCompare(String(a.added || '')));
  }, [docs, q, cat, statusFilter, researchOnly]);

  const cur: any = docs.find((d: any) => d.id === open);

  const baseDoc = {
    author: '',
    year: '',
    publisher: '',
    doiOrUrl: '',
    reliabilityLevel: 'reference' as const,
    readingStatus: 'available' as ReadingStatus,
    category: upCat,
    tags: [],
    added: today(),
    progress: 0,
    bookmark: false,
    notes: '',
    highlights: [],
    lessonIds: [],
  };

  const onFiles = async (files: FileList | null) => {
    if (!files) return;
    setErr('');
    for (const f of Array.from(files)) {
      const kind = kindOf(f);
      if (!kind) {
        setErr(`${f.name}: unsupported`);
        continue;
      }
      try {
        setBusy(f.name);
        const text = await extractText(f, kind, (p) => setBusy(`${f.name} ${Math.round(p * 100)}%`));
        await put('docs', {
          ...baseDoc,
          id: uid(),
          title: f.name.replace(/\.[^.]+$/, ''),
          kind: kind === 'pdf' ? 'pdf' : upKind,
          text,
          blob: f,
        });
      } catch (e: any) {
        setErr(`${f.name}: ${e?.message || 'error'}`);
      }
    }
    setBusy('');
  };

  const addLink = async () => {
    try {
      const u = new URL(link.trim());
      if (!/^https?:$/.test(u.protocol)) throw new Error('invalid');
      await put('docs', {
        ...baseDoc,
        id: uid(),
        title: linkTitle.trim() || u.hostname + u.pathname,
        kind: upKind === 'note' ? 'link' : upKind,
        url: u.href,
        doiOrUrl: u.href,
        text: '',
      });
      setLink('');
      setLinkTitle('');
    } catch {
      setErr(fa ? 'آدرس URL معتبر نیست.' : 'Invalid URL');
    }
  };

  const addNote = async () => {
    if (!noteT.trim()) return;
    await put('docs', {
      ...baseDoc,
      id: uid(),
      title: noteT.trim(),
      kind: 'note',
      text: noteB,
    });
    setNoteT('');
    setNoteB('');
  };

  if (cur) return <Viewer doc={cur} lessons={lessons} onBack={() => setOpen(null)} />;

  return (
    <div>
      <div className="glass-in row between" style={{ marginTop: 0 }}>
        <div>
          <b>{researchOnly ? (fa ? 'کتابخانه پژوهشی و گایدلاین‌ها' : 'Research & Guidelines Library') : (fa ? 'کتابخانه منابع و کتب من' : 'My Books & Verified Sources')}</b>
          <div className="muted sm">
            {fa
              ? 'وضعیت مطالعه هر منبع صادقانه تفکیک شده است (منبع «در دسترس» به معنای خوانده‌شده نیست).'
              : 'Reading statuses remain honest: available resources are never auto-marked finished.'}
          </div>
        </div>
        <button className="btn sm" onClick={() => go('articles')}>
          {fa ? 'مترجم مقالات علمی' : 'Article Translator'}
        </button>
      </div>

      <div className="row">
        <input dir="auto" placeholder={t('search')} value={q} onChange={(e) => setQ(e.target.value)} />
      </div>

      {!system && (
        <div className="row">
          <button className={'chip' + (!cat ? ' on' : '')} onClick={() => setCat('')}>{t('all')}</button>
          {cats(lang).map((c) => (
            <button key={c.id} className={'chip' + (cat === c.id ? ' on' : '')} onClick={() => setCat(c.id)}>
              {c.label}
            </button>
          ))}
        </div>
      )}

      <div className="row">
        <button className={'chip' + (!statusFilter ? ' on' : '')} onClick={() => setStatusFilter('')}>
          {fa ? 'همه وضعیت‌ها' : 'All Statuses'}
        </button>
        {(Object.keys(READING_STATUS_META) as ReadingStatus[]).map((st) => (
          <button
            key={st}
            className={'chip' + (statusFilter === st ? ' on' : '')}
            onClick={() => setStatusFilter(st)}
          >
            {fa ? READING_STATUS_META[st].fa : READING_STATUS_META[st].en}
          </button>
        ))}
      </div>

      <section
        className="glass-in lumi-upload-zone"
        onDragOver={(e) => {
          e.preventDefault();
          e.currentTarget.classList.add('drag');
        }}
        onDragLeave={(e) => e.currentTarget.classList.remove('drag')}
        onDrop={(e) => {
          e.preventDefault();
          e.currentTarget.classList.remove('drag');
          onFiles(e.dataTransfer.files);
        }}
      >
        <div className="row between" style={{ marginTop: 0, alignItems: 'center' }}>
          <div>
            <b style={{ fontSize: 15, color: '#ffe8b5' }}>
              ⬆ {fa ? 'آپلود کتاب، جزوه یا فایل آموزشی (PDF, DOCX, TXT, MD, تصویر)' : 'Upload Book or Study File (PDF, DOCX, TXT, MD, Image)'}
            </b>
            <div className="muted sm">
              {fa
                ? 'فایل را اینجا بکشید و رها کنید یا دکمه انتخاب را بزنید — متن به‌صورت خودکار استخراج و ذخیره می‌شود.'
                : 'Drag and drop files here or click Choose File to extract and save text locally.'}
            </div>
          </div>
          <button type="button" className="btn primary" onClick={() => fileRef.current?.click()}>
            ⬆ {fa ? 'انتخاب فایل / کتاب' : 'Choose File / Book'}
          </button>
        </div>
        <div className="grid2" style={{ marginTop: 10 }}>
          <label>
            {t('category')}
            <select value={upCat} onChange={(e) => setUpCat(e.target.value)}>
              {cats(lang).map((c) => (
                <option key={c.id} value={c.id}>{c.label}</option>
              ))}
            </select>
          </label>
          <label>
            {fa ? 'نوع منبع' : 'Source Type'}
            <select value={upKind} onChange={(e) => setUpKind(e.target.value as SourceKind)}>
              {SOURCE_KINDS.map((k) => (
                <option key={k.id} value={k.id}>{fa ? k.fa : k.en}</option>
              ))}
            </select>
          </label>
        </div>
        <input
          ref={fileRef}
          hidden
          multiple
          type="file"
          accept=".pdf,.docx,.txt,.md,.markdown,image/*"
          onChange={(e) => {
            onFiles(e.target.files);
            e.target.value = '';
          }}
        />
        <details style={{ marginTop: 10 }}>
          <summary className="sm muted">{fa ? '＋ یا افزودن لینک / یادداشت دستی' : '+ Or add web link / manual note'}</summary>
          <div className="row" style={{ marginTop: 8 }}>
            <input dir="auto" placeholder={fa ? 'عنوان لینک/منبع' : 'Source title'} value={linkTitle} onChange={(e) => setLinkTitle(e.target.value)} />
            <input dir="ltr" placeholder="https://..." value={link} onChange={(e) => setLink(e.target.value)} />
            <button type="button" className="btn" onClick={addLink}>{t('addLink')}</button>
          </div>
          <div className="row">
            <input dir="auto" placeholder={t('title')} value={noteT} onChange={(e) => setNoteT(e.target.value)} />
            <input dir="auto" placeholder={t('content')} value={noteB} onChange={(e) => setNoteB(e.target.value)} />
            <button type="button" className="btn" onClick={addNote}>{t('addNote')}</button>
          </div>
        </details>
        {busy && <div className="muted" style={{ marginTop: 6 }}>⏳ {busy}</div>}
        {err && <div className="warn" style={{ marginTop: 6 }}>{err}</div>}
      </section>

      {list.length === 0 && <p className="muted">{t('empty')}</p>}
      <div className="lib-grid">
        {list.map((d: any) => {
          const st: ReadingStatus = d.readingStatus || 'available';
          const stMeta = READING_STATUS_META[st];
          return (
            <button key={d.id} className="lib-card" onClick={() => setOpen(d.id)}>
              <span className="kind">
                {String(d.kind || 'source').toUpperCase()} · {fa ? stMeta.fa : stMeta.en}
                {d.bookmark ? ' ★' : ''}
              </span>
              <b dir="auto">{d.title}</b>
              <small className="muted">
                {[d.author, d.year, cats(lang).find((c) => c.id === normalizeSystemId(d.category))?.label]
                  .filter(Boolean)
                  .join(' · ')}
              </small>
              <div className="bar"><i style={{ width: (d.progress || 0) + '%' }} /></div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function Viewer({ doc, lessons, onBack }: { doc: any; lessons: any[]; onBack: () => void }) {
  const { t, lang } = useI18n();
  const fa = lang === 'fa';
  const [sel, setSel] = useState('');
  const [url, setUrl] = useState('');
  const [tags, setTags] = useState((doc.tags || []).join(', '));
  const [aiSummary, setAiSummary] = useState(doc.aiSummary || '');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');

  useEffect(() => {
    if (doc.blob instanceof Blob) {
      const u = URL.createObjectURL(doc.blob);
      setUrl(u);
      return () => URL.revokeObjectURL(u);
    }
  }, [doc.id]);

  const upd = (patch: any) => put('docs', { ...doc, ...patch });
  const grab = () => setSel(String(window.getSelection()?.toString() || '').trim().slice(0, 8000));
  const text = (doc.text || '').slice(0, 250000);

  const analyzeSource = async () => {
    if (!text.trim() || busy) return;
    setBusy(true);
    setMsg('');
    try {
      const res = await apiFetchJson<any>(
        '/api/ai/analyze-source',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            title: doc.title,
            text: text.slice(0, 14000),
            system: normalizeSystemId(doc.category),
            lang,
          }),
        },
        lang
      );
      if (!res.ok || !res.data) throw new Error(res.error || 'Analysis failed');
      const data = res.data;
      setAiSummary(data.summaryMarkdown);
      await upd({ aiSummary: data.summaryMarkdown, extractedChapters: data.chapters || [] });
      if (Array.isArray(data.flashcards) && data.flashcards.length) {
        await putMany(
          'cards',
          data.flashcards.map((c: any) => ({
            id: uid(),
            system: normalizeSystemId(doc.category),
            front: c.front,
            back: c.back,
            tag: doc.title.slice(0, 30),
            ...newSM2(),
            created: today(),
          }))
        );
        setMsg(fa ? `ساختار فصل‌ها و ${data.flashcards.length} فلش‌کارت ذخیره شد ✓` : 'Chapters & flashcards saved ✓');
      }
    } catch (e: any) {
      setMsg(e?.message || 'AI analysis failed');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <div className="row between">
        <div className="row" style={{ margin: 0 }}>
          <button className="btn sm" onClick={onBack}>← {fa ? 'فهرست منابع' : 'Sources'}</button>
          <button className="btn sm" onClick={() => upd({ bookmark: !doc.bookmark })}>
            {doc.bookmark ? '★' : '☆'} {t('bookmark')}
          </button>
          {url && doc.kind !== 'image' && (
            <a className="btn sm" href={url} target="_blank" rel="noopener noreferrer">
              ↗ {String(doc.kind || '').toUpperCase()}
            </a>
          )}
        </div>
        <div className="row" style={{ margin: 0 }}>
          {text.trim() && (
            <button className="btn sm primary" disabled={busy} onClick={analyzeSource}>
              <Sparkles size={13} /> {busy ? (fa ? 'در حال استخراج...' : 'Analyzing...') : (fa ? 'استخراج فصل و کارت (AI)' : 'Extract Chapters (AI)')}
            </button>
          )}
          <button
            className="btn sm danger"
            onClick={async () => {
              if (confirm(t('delete') + '?')) {
                await del('docs', doc.id);
                onBack();
              }
            }}
          >
            {t('delete')}
          </button>
        </div>
      </div>

      {msg && <div className="note-box">{msg}</div>}

      <div className="grid2">
        <label>{t('title')}<LazyInput dir="auto" value={doc.title || ''} onSave={(v) => upd({ title: v })} /></label>
        <label>{t('author')}<LazyInput dir="auto" value={doc.author || ''} onSave={(v) => upd({ author: v })} /></label>
        <label>{fa ? 'سال انتشار' : 'Year'}<LazyInput dir="ltr" value={doc.year || ''} onSave={(v) => upd({ year: v })} /></label>
        <label>{fa ? 'ناشر / مجله' : 'Journal / Publisher'}<LazyInput dir="auto" value={doc.publisher || ''} onSave={(v) => upd({ publisher: v })} /></label>
        <label>{fa ? 'DOI یا URL' : 'DOI / URL'}<LazyInput dir="ltr" value={doc.doiOrUrl || doc.url || ''} onSave={(v) => upd({ doiOrUrl: v, url: v })} /></label>
        <label>
          {fa ? 'وضعیت مطالعه' : 'Reading Status'}
          <select value={doc.readingStatus || 'available'} onChange={(e) => upd({ readingStatus: e.target.value })}>
            {(Object.keys(READING_STATUS_META) as ReadingStatus[]).map((st) => (
              <option key={st} value={st}>
                {fa ? READING_STATUS_META[st].fa : READING_STATUS_META[st].en}
              </option>
            ))}
          </select>
        </label>
        <label>
          {fa ? 'سطح اعتبار' : 'Reliability Level'}
          <select value={doc.reliabilityLevel || 'reference'} onChange={(e) => upd({ reliabilityLevel: e.target.value })}>
            <option value="high">{fa ? 'بالا (گایدلاین رسمی / Peer-Reviewed)' : 'High (Guideline / Peer-Reviewed)'}</option>
            <option value="moderate">{fa ? 'متوسط (مرجع آموزشی)' : 'Moderate (Educational)'}</option>
            <option value="reference">{fa ? 'یادداشت / مرجع عمومی' : 'General Reference'}</option>
          </select>
        </label>
        <label>
          {t('category')}
          <select value={normalizeSystemId(doc.category)} onChange={(e) => upd({ category: e.target.value })}>
            {cats(lang).map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
          </select>
        </label>
      </div>

      <label>
        {t('tags')}
        <input
          dir="auto"
          value={tags}
          onChange={(e) => setTags(e.target.value)}
          onBlur={() => upd({ tags: tags.split(',').map((x: string) => x.trim()).filter(Boolean) })}
        />
      </label>

      <label>
        {t('progressLabel')}: {Math.round(doc.progress || 0)}%
        <input
          type="range"
          min={0}
          max={100}
          value={doc.progress || 0}
          onChange={(e) => upd({ progress: Number(e.target.value) })}
        />
      </label>

      {(doc.url || doc.doiOrUrl) && (
        <p>
          <a href={doc.url || doc.doiOrUrl} target="_blank" rel="noopener noreferrer" style={{ color: '#9be3ff' }}>
            <ExternalLink size={13} style={{ display: 'inline', verticalAlign: 'middle' }} /> {doc.url || doc.doiOrUrl}
          </a>
        </p>
      )}

      {doc.kind === 'image' && url && <img src={url} alt={doc.title} className="preview-img" />}
      {doc.kind !== 'image' && (
        <div
          className="reader"
          dir="auto"
          onMouseUp={grab}
          onTouchEnd={() => setTimeout(grab, 300)}
          onScroll={(e) => {
            const el = e.currentTarget;
            const p = (el.scrollTop / Math.max(1, el.scrollHeight - el.clientHeight)) * 100;
            if (p > (doc.progress || 0) + 5) upd({ progress: Math.min(100, p) });
          }}
        >
          {text || t('empty')}
        </div>
      )}

      {aiSummary && (
        <div className="card-in" dir="auto">
          <h3 style={{ marginTop: 0 }}>{fa ? 'خلاصه و ساختار استخراج‌شده' : 'Extracted Structure & Summary'}</h3>
          <Markdown text={aiSummary} />
        </div>
      )}

      {sel && (
        <div className="sel-bar glass-in">
          <span dir="auto" className="muted">{sel.slice(0, 140)}…</span>
          <button
            className="btn sm"
            onClick={() => {
              upd({ highlights: [...(doc.highlights || []), { id: uid(), text: sel, date: today() }] });
              setSel('');
            }}
          >
            🖍 {t('highlight')}
          </button>
          <button
            className="btn sm primary"
            onClick={() => {
              sessionStorage.setItem('lumi.aiSeed', JSON.stringify({ text: sel, system: normalizeSystemId(doc.category) }));
              go('ai');
            }}
          >
            ✺ {t('sendAI')}
          </button>
        </div>
      )}

      <h3>{t('highlight')}</h3>
      <ul className="list">
        {(doc.highlights || []).map((h: any) => (
          <li key={h.id}>
            <span dir="auto" className="hl">{h.text}</span>
            <button className="chip" onClick={() => upd({ highlights: doc.highlights.filter((x: any) => x.id !== h.id) })}>✕</button>
          </li>
        ))}
      </ul>

      <label>{t('notes')}<LazyArea dir="auto" rows={4} value={doc.notes || ''} onSave={(v) => upd({ notes: v })} /></label>
      <label>
        {t('tab.lessons')}
        <select
          multiple
          value={doc.lessonIds || []}
          onChange={(e) => upd({ lessonIds: Array.from(e.target.selectedOptions).map((o) => o.value) })}
        >
          {lessons.map((l) => <option key={l.id} value={l.id}>{l.title}</option>)}
        </select>
      </label>
    </div>
  );
}
