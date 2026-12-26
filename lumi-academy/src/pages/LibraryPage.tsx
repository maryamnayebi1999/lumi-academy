import { useEffect, useMemo, useRef, useState } from 'react';
import { del, put, uid, useStore } from '../db/db';
import { SYSTEMS } from '../data/galaxy';
import { useI18n } from '../i18n';
import { go } from '../lib/hooks';
import { today } from '../lib/util';
import { LazyArea, LazyInput } from '../components/Lazy';
import { extractText, kindOf } from '../library/extract';

const cats = (lang: 'fa' | 'en') => [...SYSTEMS.map((s) => ({ id: s.id, label: s[lang] })), { id: 'other', label: lang === 'fa' ? 'سایر' : 'Other' }];

export default function LibraryPage({ system = '' }: { system?: string }) {
  const { t, lang } = useI18n(); const docs = useStore('docs'); const lessons = useStore('lessons');
  const [q, setQ] = useState(''); const [cat, setCat] = useState(system); const [open, setOpen] = useState<string | null>(null); const [busy, setBusy] = useState(''); const [err, setErr] = useState('');
  const [upCat, setUpCat] = useState(system || 'medicine'); const [link, setLink] = useState(''); const [noteT, setNoteT] = useState(''); const [noteB, setNoteB] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);
  const list = useMemo(() => docs.filter((d: any) => (!cat || d.category === cat) && (!q || (d.title + ' ' + (d.tags || []).join(' ') + ' ' + (d.text || '')).toLowerCase().includes(q.toLowerCase()))).sort((a: any, b: any) => b.added.localeCompare(a.added)), [docs, q, cat]);
  const cur: any = docs.find((d: any) => d.id === open);

  const onFiles = async (files: FileList | null) => {
    if (!files) return; setErr('');
    for (const f of Array.from(files)) {
      const kind = kindOf(f); if (!kind) { setErr(`${f.name}: unsupported`); continue; }
      try {
        setBusy(f.name); const text = await extractText(f, kind, (p) => setBusy(`${f.name} ${Math.round(p * 100)}%`));
        await put('docs', { id: uid(), title: f.name.replace(/\.[^.]+$/, ''), author: '', category: upCat, tags: [], kind, text, blob: f, added: today(), progress: 0, bookmark: false, notes: '', highlights: [], lessonIds: [] });
      } catch (e: any) { setErr(`${f.name}: ${e?.message || 'error'}`); }
    }
    setBusy('');
  };
  const base = { author: '', category: upCat, tags: [], added: today(), progress: 0, bookmark: false, notes: '', highlights: [], lessonIds: [] };
  const addLink = async () => { try { const u = new URL(link.trim()); if (!/^https?:$/.test(u.protocol)) throw 0; await put('docs', { id: uid(), title: u.hostname + u.pathname, kind: 'link', url: u.href, text: '', ...base }); setLink(''); } catch { setErr('Invalid URL'); } };
  const addNote = async () => { if (!noteT.trim()) return; await put('docs', { id: uid(), title: noteT.trim(), kind: 'note', text: noteB, ...base }); setNoteT(''); setNoteB(''); };

  if (cur) return <Viewer doc={cur} lessons={lessons} onBack={() => setOpen(null)} />;
  return (
    <div>
      <div className="row"><input dir="auto" placeholder={t('search')} value={q} onChange={(e) => setQ(e.target.value)} /></div>
      {!system && <div className="row"><button className={'chip' + (!cat ? ' on' : '')} onClick={() => setCat('')}>{t('all')}</button>{cats(lang).map((c) => <button key={c.id} className={'chip' + (cat === c.id ? ' on' : '')} onClick={() => setCat(c.id)}>{c.label}</button>)}</div>}
      <div className="glass-in">
        <div className="row"><select value={upCat} onChange={(e) => setUpCat(e.target.value)}>{cats(lang).map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}</select>
          <button className="btn primary" onClick={() => fileRef.current?.click()}>⬆ {t('upload')} (PDF, DOCX, TXT, MD, image)</button></div>
        <input ref={fileRef} hidden multiple type="file" accept=".pdf,.docx,.txt,.md,.markdown,image/*" onChange={(e) => { onFiles(e.target.files); e.target.value = ''; }} />
        <div className="row"><input dir="ltr" placeholder="https://…" value={link} onChange={(e) => setLink(e.target.value)} /><button className="btn" onClick={addLink}>{t('addLink')}</button></div>
        <div className="row"><input dir="auto" placeholder={t('title')} value={noteT} onChange={(e) => setNoteT(e.target.value)} /><input dir="auto" placeholder={t('content')} value={noteB} onChange={(e) => setNoteB(e.target.value)} /><button className="btn" onClick={addNote}>{t('addNote')}</button></div>
        {busy && <div className="muted">⏳ {busy}</div>}{err && <div className="warn">{err}</div>}
      </div>
      {list.length === 0 && <p className="muted">{t('empty')}</p>}
      <div className="lib-grid">{list.map((d: any) => (
        <button key={d.id} className="lib-card" onClick={() => setOpen(d.id)}>
          <span className="kind">{d.kind.toUpperCase()}{d.bookmark ? ' ★' : ''}</span><b dir="auto">{d.title}</b>
          <small className="muted">{d.added} · {cats(lang).find((c) => c.id === d.category)?.label}</small>
          <div className="bar"><i style={{ width: d.progress + '%' }} /></div>
        </button>))}</div>
    </div>
  );
}

function Viewer({ doc, lessons, onBack }: { doc: any; lessons: any[]; onBack: () => void }) {
  const { t, lang } = useI18n(); const [sel, setSel] = useState(''); const [url, setUrl] = useState(''); const [tags, setTags] = useState((doc.tags || []).join(', '));
  useEffect(() => { if (doc.blob instanceof Blob) { const u = URL.createObjectURL(doc.blob); setUrl(u); return () => URL.revokeObjectURL(u); } }, [doc.id]);
  const upd = (patch: any) => put('docs', { ...doc, ...patch });
  const grab = () => setSel(String(window.getSelection()?.toString() || '').trim().slice(0, 8000));
  const text = (doc.text || '').slice(0, 250000);
  return (
    <div>
      <div className="row"><button className="btn sm" onClick={onBack}>←</button><button className="btn sm" onClick={() => upd({ bookmark: !doc.bookmark })}>{doc.bookmark ? '★' : '☆'} {t('bookmark')}</button>
        {url && doc.kind !== 'image' && <a className="btn sm" href={url} target="_blank" rel="noopener noreferrer">↗ {doc.kind.toUpperCase()}</a>}
        <button className="btn sm danger" onClick={async () => { if (confirm(t('delete') + '?')) { await del('docs', doc.id); onBack(); } }}>{t('delete')}</button></div>
      <div className="grid2">
        <label>{t('title')}<LazyInput dir="auto" value={doc.title} onSave={(v) => upd({ title: v })} /></label>
        <label>{t('author')}<LazyInput dir="auto" value={doc.author} onSave={(v) => upd({ author: v })} /></label>
        <label>{t('category')}<select value={doc.category} onChange={(e) => upd({ category: e.target.value })}>{cats(lang).map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}</select></label>
        <label>{t('tags')}<input dir="auto" value={tags} onChange={(e) => setTags(e.target.value)} onBlur={() => upd({ tags: tags.split(',').map((x: string) => x.trim()).filter(Boolean) })} /></label>
      </div>
      <label>{t('progressLabel')}: {Math.round(doc.progress)}%<input type="range" min={0} max={100} value={doc.progress} onChange={(e) => upd({ progress: Number(e.target.value) })} /></label>
      {doc.kind === 'link' && <p><a href={doc.url} target="_blank" rel="noopener noreferrer">{doc.url}</a></p>}
      {doc.kind === 'image' && url && <img src={url} alt={doc.title} className="preview-img" />}
      {doc.kind !== 'image' && doc.kind !== 'link' && (
        <div className="reader" dir="auto" onMouseUp={grab} onTouchEnd={() => setTimeout(grab, 300)} onScroll={(e) => { const el = e.currentTarget; const p = (el.scrollTop / Math.max(1, el.scrollHeight - el.clientHeight)) * 100; if (p > doc.progress + 5) upd({ progress: Math.min(100, p) }); }}>{text || t('empty')}</div>)}
      {sel && <div className="sel-bar glass-in"><span dir="auto" className="muted">{sel.slice(0, 140)}…</span>
        <button className="btn sm" onClick={() => { upd({ highlights: [...(doc.highlights || []), { id: uid(), text: sel, date: today() }] }); setSel(''); }}>🖍 {t('highlight')}</button>
        <button className="btn sm primary" onClick={() => { sessionStorage.setItem('lumi.aiSeed', JSON.stringify({ text: sel, system: doc.category === 'other' ? '' : doc.category })); go('ai'); }}>✺ {t('sendAI')}</button></div>}
      <h3>{t('highlight')}</h3>
      <ul className="list">{(doc.highlights || []).map((h: any) => <li key={h.id}><span dir="auto" className="hl">{h.text}</span><button className="chip" onClick={() => upd({ highlights: doc.highlights.filter((x: any) => x.id !== h.id) })}>✕</button></li>)}</ul>
      <label>{t('notes')}<LazyArea dir="auto" rows={4} value={doc.notes} onSave={(v) => upd({ notes: v })} /></label>
      <label>{t('tab.lessons')}<select multiple value={doc.lessonIds || []} onChange={(e) => upd({ lessonIds: Array.from(e.target.selectedOptions).map((o) => o.value) })}>{lessons.map((l) => <option key={l.id} value={l.id}>{l.title}</option>)}</select></label>
    </div>
  );
}
