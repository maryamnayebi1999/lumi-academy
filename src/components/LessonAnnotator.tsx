import { ReactNode, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpenText,
  Eraser,
  Highlighter,
  MousePointer2,
  NotebookPen,
  PenTool,
  Plus,
  RotateCcw,
  Save,
  Sparkles,
  StickyNote,
  Trash2,
} from 'lucide-react';
import { del, put, uid, useStore } from '../db/db';
import { useI18n } from '../i18n';
import { openAIDock } from '../lib/aiBus';
import { today } from '../lib/util';
import { TextHighlight } from './Markdown';

type HlColor = 'amber' | 'mint' | 'violet' | 'rose';
type StickyColor = 'amber' | 'mint' | 'violet' | 'rose';
type AnnotMode = 'read' | 'marker' | 'draw';
type DrawTool = 'pen' | 'highlighter' | 'eraser';

interface Props {
  targetType: 'lesson' | 'article';
  targetId: string;
  targetTitle: string;
  system?: string;
  children: (highlights: TextHighlight[]) => ReactNode;
}

const INK_COLORS = [
  { id: 'gold', hex: '#fde047', labelFa: 'طلایی', labelEn: 'Gold' },
  { id: 'rose', hex: '#f472b6', labelFa: 'رز', labelEn: 'Rose' },
  { id: 'cyan', hex: '#38bdf8', labelFa: 'آبی', labelEn: 'Cyan' },
  { id: 'mint', hex: '#34d399', labelFa: 'سبز', labelEn: 'Mint' },
  { id: 'violet', hex: '#c084fc', labelFa: 'بنفش', labelEn: 'Violet' },
  { id: 'white', hex: '#f8fafc', labelFa: 'سفید', labelEn: 'White' },
];

const HL_META: Array<{ id: HlColor; hex: string; fa: string; en: string }> = [
  { id: 'amber', hex: '#facc15', fa: 'زرد ماژیکی', en: 'Yellow' },
  { id: 'mint', hex: '#34d399', fa: 'سبز ماژیکی', en: 'Mint' },
  { id: 'violet', hex: '#c084fc', fa: 'یاسی ماژیکی', en: 'Violet' },
  { id: 'rose', hex: '#f472b6', fa: 'صورتی ماژیکی', en: 'Pink' },
];

function SketchCanvas({
  savedDataUrl,
  tool,
  color,
  width,
  active,
  height,
  lined = false,
  onSave,
  clearSignal,
  undoSignal,
}: {
  savedDataUrl?: string;
  tool: DrawTool;
  color: string;
  width: number;
  active: boolean;
  height?: number;
  lined?: boolean;
  onSave: (dataUrl: string) => void;
  clearSignal: number;
  undoSignal: number;
}) {
  const cvRef = useRef<HTMLCanvasElement>(null);
  const drawingRef = useRef(false);
  const lastPt = useRef<{ x: number; y: number } | null>(null);
  const historyRef = useRef<string[]>([]);
  const dirtyTimer = useRef<number | null>(null);

  const resizeCanvas = useCallback(() => {
    const cv = cvRef.current;
    if (!cv || !cv.parentElement) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const rect = cv.parentElement.getBoundingClientRect();
    const targetW = Math.max(200, Math.round(rect.width));
    const targetH = Math.max(height || 260, Math.round(height || rect.height));
    if (cv.width === targetW * dpr && cv.height === targetH * dpr) return;

    const prev = cv.width > 0 && cv.height > 0 ? cv.toDataURL('image/png') : '';
    cv.width = targetW * dpr;
    cv.height = targetH * dpr;
    cv.style.width = `${targetW}px`;
    cv.style.height = `${targetH}px`;
    const ctx = cv.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const imgSrc = prev && prev.length > 200 ? prev : savedDataUrl;
    if (imgSrc) {
      const img = new Image();
      img.onload = () => ctx.drawImage(img, 0, 0, targetW, targetH);
      img.src = imgSrc;
    }
  }, [height, savedDataUrl]);

  useEffect(() => {
    resizeCanvas();
    const obs = new ResizeObserver(() => resizeCanvas());
    if (cvRef.current?.parentElement) obs.observe(cvRef.current.parentElement);
    return () => obs.disconnect();
  }, [resizeCanvas]);

  useEffect(() => {
    if (!savedDataUrl || !cvRef.current) return;
    const cv = cvRef.current;
    const ctx = cv.getContext('2d');
    if (!ctx) return;
    const img = new Image();
    img.onload = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      ctx.clearRect(0, 0, cv.width / dpr, cv.height / dpr);
      ctx.drawImage(img, 0, 0, cv.width / dpr, cv.height / dpr);
    };
    img.src = savedDataUrl;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [savedDataUrl ? savedDataUrl.slice(0, 64) : '']);

  const scheduleSave = () => {
    if (dirtyTimer.current) window.clearTimeout(dirtyTimer.current);
    dirtyTimer.current = window.setTimeout(() => {
      if (cvRef.current) onSave(cvRef.current.toDataURL('image/png'));
    }, 350);
  };

  useEffect(() => {
    if (clearSignal === 0 || !cvRef.current) return;
    const cv = cvRef.current;
    const ctx = cv.getContext('2d');
    if (!ctx) return;
    historyRef.current.push(cv.toDataURL('image/png'));
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    ctx.clearRect(0, 0, cv.width / dpr, cv.height / dpr);
    onSave('');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clearSignal]);

  useEffect(() => {
    if (undoSignal === 0 || !cvRef.current) return;
    const prev = historyRef.current.pop();
    if (prev === undefined) return;
    const cv = cvRef.current;
    const ctx = cv.getContext('2d');
    if (!ctx) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    ctx.clearRect(0, 0, cv.width / dpr, cv.height / dpr);
    if (prev) {
      const img = new Image();
      img.onload = () => ctx.drawImage(img, 0, 0, cv.width / dpr, cv.height / dpr);
      img.src = prev;
    }
    onSave(prev);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [undoSignal]);

  const getPt = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  };

  const handleDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!active) return;
    e.preventDefault();
    const cv = cvRef.current;
    if (!cv) return;
    historyRef.current.push(cv.toDataURL('image/png'));
    if (historyRef.current.length > 18) historyRef.current.shift();
    cv.setPointerCapture(e.pointerId);
    drawingRef.current = true;
    lastPt.current = getPt(e);
  };

  const handleMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!active || !drawingRef.current || !lastPt.current || !cvRef.current) return;
    e.preventDefault();
    const ctx = cvRef.current.getContext('2d');
    if (!ctx) return;
    const pt = getPt(e);
    const pressure = e.pressure && e.pressure > 0 ? Math.max(0.55, Math.min(1.8, e.pressure * 1.4)) : 1;

    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    if (tool === 'eraser') {
      ctx.globalCompositeOperation = 'destination-out';
      ctx.strokeStyle = 'rgba(0,0,0,1)';
      ctx.lineWidth = Math.max(12, width * 4.5);
    } else if (tool === 'highlighter') {
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = 0.28;
      ctx.strokeStyle = color;
      ctx.lineWidth = Math.max(14, width * 4.8);
    } else {
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = 0.96;
      ctx.strokeStyle = color;
      ctx.lineWidth = width * pressure;
    }
    ctx.beginPath();
    ctx.moveTo(lastPt.current.x, lastPt.current.y);
    ctx.lineTo(pt.x, pt.y);
    ctx.stroke();
    ctx.restore();
    lastPt.current = pt;
  };

  const handleUp = () => {
    if (!drawingRef.current) return;
    drawingRef.current = false;
    lastPt.current = null;
    scheduleSave();
  };

  return (
    <canvas
      ref={cvRef}
      data-testid={lined ? 'lumi-scratchpad-canvas' : 'lumi-overlay-canvas'}
      className={`lumi-draw-canvas${active ? ' active' : ''}${lined ? ' lined' : ''}`}
      onPointerDown={handleDown}
      onPointerMove={handleMove}
      onPointerUp={handleUp}
      onPointerCancel={handleUp}
    />
  );
}

export function LessonAnnotator({ targetType, targetId, targetTitle, system = 'medicine', children }: Props) {
  const { lang } = useI18n();
  const fa = lang === 'fa';
  const notes = useStore('notes');
  const readerRef = useRef<HTMLDivElement>(null);

  const [mode, setMode] = useState<AnnotMode>('read');
  const [markerColor, setMarkerColor] = useState<HlColor>('amber');
  const [drawTool, setDrawTool] = useState<DrawTool>('pen');
  const [inkColor, setInkColor] = useState<string>('#fde047');
  const [brushWidth, setBrushWidth] = useState<number>(3);
  const [overlayUndoSig, setOverlayUndoSig] = useState(0);
  const [overlayClearSig, setOverlayClearSig] = useState(0);
  const [padOpen, setPadOpen] = useState(false);
  const [padUndoSig, setPadUndoSig] = useState(0);
  const [padClearSig, setPadClearSig] = useState(0);
  const [savedBanner, setSavedBanner] = useState('');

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

  const overlayDoc: any = useMemo(
    () => notes.find((n: any) => n.kind === 'drawing' && n.sub === targetId && n.fields?.layer === 'overlay'),
    [notes, targetId]
  );

  const padDoc: any = useMemo(
    () => notes.find((n: any) => n.kind === 'drawing' && n.sub === targetId && n.fields?.layer === 'pad'),
    [notes, targetId]
  );

  const saveLayer = async (layer: 'overlay' | 'pad', dataUrl: string) => {
    const existing = layer === 'overlay' ? overlayDoc : padDoc;
    if (!dataUrl) {
      if (existing?.id) await del('notes', existing.id);
      return;
    }
    await put('notes', {
      id: existing?.id || uid(),
      kind: 'drawing',
      system,
      sub: targetId,
      title: `${layer === 'overlay' ? 'Ink Overlay' : 'Handwritten Pad'} — ${targetTitle.slice(0, 32)}`,
      body: '',
      fields: {
        targetType,
        targetId,
        layer,
        dataUrl,
        updatedAt: Date.now(),
      },
      date: today(),
    });
    setSavedBanner(fa ? 'ذخیره شد ✓' : 'Saved ✓');
    window.setTimeout(() => setSavedBanner(''), 1600);
  };

  const saveHighlightQuote = async (quote: string, color: HlColor) => {
    const clean = quote.trim().replace(/\s+/g, ' ');
    if (clean.length < 3) return;
    await put('notes', {
      id: uid(),
      kind: 'highlight',
      system,
      sub: targetId,
      title: clean.slice(0, 48),
      body: clean,
      fields: {
        targetType,
        targetId,
        color,
        quote: clean,
        createdAt: Date.now(),
      },
      date: today(),
    });
    setSelText('');
    window.getSelection()?.removeAllRanges();
    setSavedBanner(fa ? 'هایلایت شد ✓' : 'Highlighted ✓');
    window.setTimeout(() => setSavedBanner(''), 1400);
  };

  const checkSelection = () => {
    if (mode === 'draw') return;
    const sel = window.getSelection();
    if (!sel || sel.isCollapsed) return;
    const txt = sel.toString().trim().replace(/\s+/g, ' ');
    if (txt.length >= 3 && txt.length <= 320) {
      if (mode === 'marker') {
        // Instant fluorescent marker mode: highlight immediately on drag-release!
        saveHighlightQuote(txt, markerColor);
      } else {
        setSelText(txt);
      }
    }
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
    <div className="lumi-annot-root">
      {/* Main Study Mode Bar */}
      <div className="lumi-annot-bar">
        <div className="lumi-mode-pills">
          <button
            type="button"
            className={'lumi-mode-btn' + (mode === 'read' ? ' on' : '')}
            onClick={() => setMode('read')}
          >
            <MousePointer2 size={14} /> {fa ? 'خواندن / انتخاب' : 'Read'}
          </button>
          <button
            type="button"
            className={'lumi-mode-btn' + (mode === 'marker' ? ' on marker' : '')}
            onClick={() => setMode('marker')}
          >
            <Highlighter size={14} /> {fa ? 'ماژیک هایلایتر' : 'Marker'}
          </button>
          <button
            type="button"
            className={'lumi-mode-btn' + (mode === 'draw' ? ' on draw' : '')}
            onClick={() => setMode('draw')}
          >
            <PenTool size={14} /> {fa ? 'قلم روی متن' : 'Pen on Lesson'}
          </button>
          <button
            type="button"
            className={'lumi-mode-btn' + (padOpen ? ' on' : '')}
            onClick={() => setPadOpen((v) => !v)}
          >
            <NotebookPen size={14} /> {fa ? 'دفترچه قلم‌نوری' : 'Handwriting Pad'}
          </button>
        </div>

        <div className="row" style={{ margin: 0, gap: 6 }}>
          {savedBanner && <span className="lumi-saved-pill">{savedBanner}</span>}
          <button type="button" className="btn sm" onClick={() => setShowStickyForm((v) => !v)}>
            <StickyNote size={14} /> {fa ? 'نوت چسبان' : 'Sticky'} ({stickies.length})
          </button>
        </div>
      </div>

      {/* Sub-toolbar when Marker Mode is active */}
      {mode === 'marker' && (
        <div className="lumi-subtool-strip">
          <span className="sm muted">
            {fa ? 'رنگ ماژیک را انتخاب کنید و روی هر جمله‌ای بکشید تا فوری هایلایت شود:' : 'Pick a color and drag across text to highlight immediately:'}
          </span>
          <div className="row" style={{ margin: 0, gap: 6 }}>
            {HL_META.map((c) => (
              <button
                key={c.id}
                type="button"
                className={'lumi-swatch-btn' + (markerColor === c.id ? ' on' : '')}
                style={{ ['--sw' as any]: c.hex }}
                onClick={() => setMarkerColor(c.id)}
                title={fa ? c.fa : c.en}
              >
                <span className="dot" />
                {fa ? c.fa : c.en}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Sub-toolbar when Freehand Pen / Stylus Mode is active */}
      {mode === 'draw' && (
        <div className="lumi-subtool-strip">
          <div className="row" style={{ margin: 0, gap: 6 }}>
            <button
              type="button"
              className={'chip' + (drawTool === 'pen' ? ' on' : '')}
              onClick={() => setDrawTool('pen')}
            >
              <PenTool size={13} style={{ display: 'inline', verticalAlign: 'middle', marginInlineEnd: 4 }} />
              {fa ? 'قلم' : 'Pen'}
            </button>
            <button
              type="button"
              className={'chip' + (drawTool === 'highlighter' ? ' on' : '')}
              onClick={() => setDrawTool('highlighter')}
            >
              <Highlighter size={13} style={{ display: 'inline', verticalAlign: 'middle', marginInlineEnd: 4 }} />
              {fa ? 'ماژیک' : 'Marker'}
            </button>
            <button
              type="button"
              className={'chip' + (drawTool === 'eraser' ? ' on' : '')}
              onClick={() => setDrawTool('eraser')}
            >
              <Eraser size={13} style={{ display: 'inline', verticalAlign: 'middle', marginInlineEnd: 4 }} />
              {fa ? 'پاک‌کن' : 'Eraser'}
            </button>
          </div>

          <div className="row" style={{ margin: 0, gap: 5 }}>
            {INK_COLORS.map((c) => (
              <button
                key={c.id}
                type="button"
                aria-label={fa ? c.labelFa : c.labelEn}
                className={'lumi-ink-dot' + (inkColor === c.hex ? ' on' : '')}
                style={{ background: c.hex }}
                onClick={() => {
                  setInkColor(c.hex);
                  if (drawTool === 'eraser') setDrawTool('pen');
                }}
              />
            ))}
          </div>

          <div className="row" style={{ margin: 0, gap: 8 }}>
            <label className="sm muted" style={{ display: 'flex', alignItems: 'center', gap: 6, margin: 0 }}>
              {fa ? 'ضخامت' : 'Size'}
              <input
                type="range"
                min={1}
                max={8}
                step={1}
                value={brushWidth}
                onChange={(e) => setBrushWidth(Number(e.target.value))}
                style={{ width: 68 }}
              />
            </label>
            <button type="button" className="btn sm" onClick={() => setOverlayUndoSig((n) => n + 1)} title={fa ? 'بازگشت' : 'Undo'}>
              <RotateCcw size={13} />
            </button>
            <button type="button" className="btn sm danger" onClick={() => setOverlayClearSig((n) => n + 1)} title={fa ? 'پاک کردن همه خطوط' : 'Clear ink'}>
              <Trash2 size={13} />
            </button>
          </div>
        </div>
      )}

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
            <button type="button" className="btn primary sm" onClick={saveSticky}>
              <Plus size={14} /> {fa ? 'چسباندن نوت' : 'Pin Note'}
            </button>
            <button type="button" className="btn sm" onClick={() => setShowStickyForm(false)}>
              {fa ? 'بستن' : 'Cancel'}
            </button>
          </div>
        </div>
      )}

      {/* Dedicated Lined Handwritten Scratchpad (Apple Pencil / Stylus / Mouse) */}
      {padOpen && (
        <div className="lumi-scratchpad-card glass-in">
          <div className="row between" style={{ marginTop: 0, marginBottom: 8 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <NotebookPen size={16} color="#f5d38c" />
              <b>{fa ? 'دفترچه یادداشت دست‌نویس (پشتیبانی از قلم لمسی و Apple Pencil)' : 'Handwritten Note Pad (Stylus & Touch)'}</b>
            </div>
            <div className="row" style={{ margin: 0, gap: 6 }}>
              <button
                type="button"
                className={'chip' + (drawTool === 'pen' ? ' on' : '')}
                onClick={() => setDrawTool('pen')}
              >
                {fa ? 'قلم' : 'Pen'}
              </button>
              <button
                type="button"
                className={'chip' + (drawTool === 'highlighter' ? ' on' : '')}
                onClick={() => setDrawTool('highlighter')}
              >
                {fa ? 'ماژیک' : 'Marker'}
              </button>
              <button
                type="button"
                className={'chip' + (drawTool === 'eraser' ? ' on' : '')}
                onClick={() => setDrawTool('eraser')}
              >
                {fa ? 'پاک‌کن' : 'Eraser'}
              </button>
              {INK_COLORS.slice(0, 5).map((c) => (
                <button
                  key={c.id}
                  type="button"
                  aria-label={fa ? c.labelFa : c.labelEn}
                  className={'lumi-ink-dot' + (inkColor === c.hex ? ' on' : '')}
                  style={{ background: c.hex }}
                  onClick={() => {
                    setInkColor(c.hex);
                    if (drawTool === 'eraser') setDrawTool('pen');
                  }}
                />
              ))}
              <button type="button" className="btn sm" onClick={() => setPadUndoSig((n) => n + 1)} title={fa ? 'بازگشت' : 'Undo'}>
                <RotateCcw size={13} />
              </button>
              <button type="button" className="btn sm danger" onClick={() => setPadClearSig((n) => n + 1)} title={fa ? 'پاک کردن دفترچه' : 'Clear pad'}>
                <Trash2 size={13} />
              </button>
              <button type="button" className="btn sm primary" onClick={() => setPadOpen(false)}>
                <Save size={13} /> {fa ? 'ذخیره و بستن' : 'Done'}
              </button>
            </div>
          </div>
          <div className="lumi-scratchpad-stage">
            <SketchCanvas
              savedDataUrl={padDoc?.fields?.dataUrl}
              tool={drawTool}
              color={inkColor}
              width={brushWidth}
              active={true}
              height={280}
              lined={true}
              onSave={(dataUrl) => saveLayer('pad', dataUrl)}
              undoSignal={padUndoSig}
              clearSignal={padClearSig}
            />
          </div>
        </div>
      )}

      {/* Lesson Reader Body with Live Freehand Pen Overlay */}
      <div
        ref={readerRef}
        className={`lumi-reader-stage${mode === 'draw' ? ' draw-active' : mode === 'marker' ? ' marker-active' : ''}`}
        onMouseUp={checkSelection}
        onTouchEnd={checkSelection}
        onKeyUp={checkSelection}
      >
        {children(highlights)}
        <SketchCanvas
          savedDataUrl={overlayDoc?.fields?.dataUrl}
          tool={drawTool}
          color={inkColor}
          width={brushWidth}
          active={mode === 'draw'}
          onSave={(dataUrl) => saveLayer('overlay', dataUrl)}
          undoSignal={overlayUndoSig}
          clearSignal={overlayClearSig}
        />
      </div>

      {selText && mode === 'read' && (
        <div className="lumi-sel-popover">
          <span className="sm muted" style={{ maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            «{selText}»
          </span>
          {HL_META.map((c) => (
            <button key={c.id} type="button" className="btn sm" onClick={() => saveHighlightQuote(selText, c.id)}>
              <Highlighter size={13} color={c.hex} /> {fa ? c.fa.split(' ')[0] : c.en}
            </button>
          ))}
          <button type="button" className="btn sm" onClick={attachQuoteToSticky}>
            <StickyNote size={13} /> {fa ? 'نوت' : 'Sticky'}
          </button>
          <button
            type="button"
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
            <Sparkles size={13} /> {fa ? 'LUMI AI' : 'Ask AI'}
          </button>
          <button type="button" className="btn sm" onClick={() => setSelText('')}>✕</button>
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
        <details className="glass-in" style={{ marginTop: 12 }}>
          <summary>
            <BookOpenText size={14} style={{ display: 'inline', verticalAlign: 'middle', marginInlineEnd: 6 }} />
            {fa ? `هایلایت‌های ماژیکی ذخیره‌شده (${highlights.length})` : `Saved Highlights (${highlights.length})`}
          </summary>
          <ul className="list">
            {highlights.map((h) => (
              <li key={h.id}>
                <span className={`lumi-hl-${h.color}`} dir="auto">{h.quote}</span>
                <button type="button" className="chip" onClick={() => del('notes', h.id)}>✕</button>
              </li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}
