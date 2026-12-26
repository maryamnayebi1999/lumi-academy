import { ReactNode, useMemo, useRef, useState } from 'react';
import { Highlighter, Plus, Sparkles, StickyNote, Trash2 } from 'lucide-react';
import { del, put, uid, useStore } from '../db/db';
import { useI18n } from '../i18n';
import { openAIDock } from '../lib/aiBus';
import { today } from '../lib/util';
import { TextHighlight } from './Markdown';

type HlColor = 'amber' | 'mint' | 'violet';
type StickyColor = 'amber' | 'mint' | 'violet' | 'rose';

interface Props {
  targetType: 'lesson' | 'article';
  targetId: string;
  targetTitle: string;
  system?: string;
  children: (highlights: TextHighlight[]) => ReactNode;
}

export function LessonAnnotator({ targetType, targetId, targetTitle, system = 'medicine', children }: Props) {
  const { lang } = useI18n();
  const fa = lang === 'fa';
  const notes = useStore('notes');
  const readerRef = useRef<HTMLDivElement>(null);

  const [selText, setSelText] = useState('');
  const [showStickyForm, setShowStickyForm] = useState(false);
  const [stickyTitle, setStickyTitle] = useState('');
  const [stickyBody, setStickyBody] = useState('');
  const [stickyColor, setStickyColor] = useState<StickyColor>('amber');

  const highlights: TextHighlight[] = useMemo(
    () =>
      notes
        .filter((n: any) => n.kind === 'highlight' && n.sub === targetId)
        .map((n: any) => ({
          id: n.id,
          quote: n.fields?.quote || n.body || '',
          color: (n.fields?.color || 'amber') as HlColor,
        }))
        .filter((h) => h.quote.length >= 3),
    [notes, targetId]
  );

  const stickies = useMemo(
    () =>
      notes
        .filter((n: any) => n.kind === 'sticky' && n.sub === targetId)
        .sort((a: any, b: any) => (b.fields?.createdAt || 0) - (a.fields?.createdAt || 0)),
    [notes, targetId]
  );

  const checkSelection = () => {
    const sel = window.getSelection();
    if (!sel || sel.isCollapsed) {
      return;
    }
    const txt = sel.toString().trim().replace(/\s+/g, ' ');
    if (txt.length >= 3 && txt.length <= 280) {
      setSelText(txt);
    }
  };

  const saveHighlight = async (color: HlColor) => {
    if (!selText.trim()) return;
    await put('notes', {
      id: uid(),
      kind: 'highlight',
      system,
      sub: targetId,
      title: selText.slice(0, 48),
      body: selText,
      fields: {
        targetType,
        targetId,
        color,
        quote: selText,
        createdAt: Date.now(),
      },
      date: today(),
    });
    setSelText('');
    window.getSelection()?.removeAllRanges();
  };

  const attachQuoteToSticky = () => {
    if (selText.trim()) {
      setStickyBody((prev) => (prev ? `${prev}\n«${selText}»` : `«${selText}»\n`));
    }
    setShowStickyForm(true);
    setSelText('');
  };

  const saveSticky = async () => {
    if (!stickyBody.trim() && !stickyTitle.trim()) return;
    await put('notes', {
      id: uid(),
      kind: 'sticky',
      system,
      sub: targetId,
      title: stickyTitle.trim() || (fa ? 'نوت چسبان' : 'Sticky Note'),
      body: stickyBody.trim(),
      fields: {
        targetType,
        targetId,
        color: stickyColor,
        createdAt: Date.now(),
      },
      date: today(),
    });
    setStickyTitle('');
    setStickyBody('');
    setShowStickyForm(false);
  };

  return (
    <div>
      <div className="lumi-annot-bar">
        <div className="muted sm" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Highlighter size={15} color="#facc15" />
          <span>
            {fa
              ? `هایلایت (${highlights.length}) و نوت چسبان (${stickies.length}) — هر عبارتی از متن را انتخاب کنید`
              : `Highlights (${highlights.length}) & Sticky Notes (${stickies.length}) — select any text`}
          </span>
        </div>
        <div className="row" style={{ margin: 0 }}>
          <button className="btn sm" onClick={() => setShowStickyForm((v) => !v)}>
            <StickyNote size={14} /> {fa ? 'نوت چسبان جدید' : 'New Sticky Note'}
          </button>
        </div>
      </div>

      {showStickyForm && (
        <div className="glass-in">
          <div className="row between" style={{ marginTop: 0 }}>
            <b>{fa ? 'چسباندن یادداشت جدید به این درس' : 'Pin Sticky Note'}</b>
            <div className="row" style={{ margin: 0 }}>
              {(['amber', 'mint', 'violet', 'rose'] as StickyColor[]).map((c) => (
                <button
                  key={c}
                  type="button"
                  className={'chip' + (stickyColor === c ? ' on' : '')}
                  onClick={() => setStickyColor(c)}
                >
                  {c === 'amber' ? 'طلایی' : c === 'mint' ? 'سبز' : c === 'violet' ? 'یاسی' : 'رز'}
                </button>
              ))}
            </div>
          </div>
          <input
            dir="auto"
            value={stickyTitle}
            onChange={(e) => setStickyTitle(e.target.value)}
            placeholder={fa ? 'تیتر نوت (مثلاً: نکته بالینی مهم / دوز اورژانسی)' : 'Note title...'}
            style={{ marginBottom: 8 }}
          />
          <textarea
            dir="auto"
            rows={3}
            value={stickyBody}
            onChange={(e) => setStickyBody(e.target.value)}
            placeholder={fa ? 'متن یادداشت چسبان خود را بنویسید...' : 'Write your sticky note...'}
          />
          <div className="row" style={{ marginBottom: 0 }}>
            <button className="btn primary sm" onClick={saveSticky}>
              <Plus size={14} /> {fa ? 'چسباندن نوت' : 'Pin Note'}
            </button>
            <button className="btn sm" onClick={() => setShowStickyForm(false)}>
              {fa ? 'بستن' : 'Cancel'}
            </button>
          </div>
        </div>
      )}

      <div ref={readerRef} onMouseUp={checkSelection} onKeyUp={checkSelection} style={{ userSelect: 'text' }}>
        {children(highlights)}
      </div>

      {selText && (
        <div className="lumi-sel-popover">
          <span className="sm muted" style={{ maxWidth: 220, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            «{selText}»
          </span>
          <button className="btn sm" onClick={() => saveHighlight('amber')}>
            <Highlighter size={13} color="#facc15" /> {fa ? 'طلایی' : 'Gold'}
          </button>
          <button className="btn sm" onClick={() => saveHighlight('mint')}>
            <Highlighter size={13} color="#34d399" /> {fa ? 'سبز' : 'Mint'}
          </button>
          <button className="btn sm" onClick={() => saveHighlight('violet')}>
            <Highlighter size={13} color="#c084fc" /> {fa ? 'یاسی' : 'Violet'}
          </button>
          <button className="btn sm" onClick={attachQuoteToSticky}>
            <StickyNote size={13} /> {fa ? 'نوت چسبان' : 'Sticky'}
          </button>
          <button
            className="btn sm primary"
            onClick={() => {
              openAIDock({
                contextTitle: targetTitle,
                context: selText,
                prompt: fa ? `این بخش را دقیق و علمی توضیح بده: «${selText}»` : `Explain this clearly: "${selText}"`,
                system,
                autoSend: true,
              });
              setSelText('');
            }}
          >
            <Sparkles size={13} /> {fa ? 'توضیح LUMI AI' : 'Ask AI'}
          </button>
          <button className="btn sm" onClick={() => setSelText('')}>✕</button>
        </div>
      )}

      {stickies.length > 0 && (
        <section style={{ marginTop: 18 }}>
          <h3 style={{ marginBottom: 6 }}>
            <StickyNote size={15} style={{ display: 'inline', verticalAlign: 'middle', marginInlineEnd: 6 }} />
            {fa ? 'تخته نوت‌های چسبان من' : 'My Pinned Sticky Notes'}
          </h3>
          <div className="sticky-grid">
            {stickies.map((st: any) => (
              <div key={st.id} className={`sticky-note ${st.fields?.color || 'amber'}`}>
                <div className="row between" style={{ margin: 0 }}>
                  <b dir="auto" style={{ fontSize: 13.5 }}>{st.title}</b>
                  <button
                    type="button"
                    className="btn sm"
                    style={{ minHeight: 24, padding: '2px 6px' }}
                    onClick={() => del('notes', st.id)}
                    aria-label="Delete note"
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
                <p className="sticky-note-body" dir="auto">{st.body}</p>
                <small className="muted" style={{ fontSize: 11 }}>{st.date}</small>
              </div>
            ))}
          </div>
        </section>
      )}

      {highlights.length > 0 && (
        <details className="glass-in">
          <summary>
            {fa ? `هایلایت‌های ذخیره‌شده (${highlights.length})` : `Saved Highlights (${highlights.length})`}
          </summary>
          <ul className="list">
            {highlights.map((h) => (
              <li key={h.id}>
                <span className={`lumi-hl-${h.color}`} dir="auto">{h.quote}</span>
                <button className="chip" onClick={() => del('notes', h.id)}>✕</button>
              </li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}
