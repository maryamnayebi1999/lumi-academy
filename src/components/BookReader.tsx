import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Bookmark,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clapperboard,
  Eraser,
  GitBranch,
  Globe,
  Highlighter,
  List,
  MousePointer2,
  PenTool,
  Plus,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  StickyNote,
  Trash2,
  WifiOff,
  X,
} from 'lucide-react';
import { del, put, uid, useStore } from '../db/db';
import { useOnlineStatus } from '../hooks/usePWAInstall';
import { useI18n } from '../i18n';
import { openAIDock } from '../lib/aiBus';
import { today } from '../lib/util';
import {
  BookPage,
  compactStrokePoints,
  InkPoint,
  InkStroke,
  paginateLessonIntoBook,
} from '../lib/bookPaginator';
import { buildRichMindMapFromLesson, MindMapNode } from '../lib/learning';
import { resolveLessonImage, SUBJECT_IMAGES } from '../data/seedContent';
import { Markdown, TextHighlight } from './Markdown';
import { MindMapView } from './MindMapView';
import { StoryCinemaPlayer } from './StoryCinemaPlayer';

type PaperTheme = 'ivory' | 'sepia' | 'night';
type ReaderMode = 'book' | 'mindmap' | 'cinema';
type ToolMode = 'read' | 'highlight' | 'pen';
type PenKind = 'pen' | 'highlighter' | 'eraser';
type StickyColor = 'amber' | 'mint' | 'rose' | 'sky';
type HlColor = 'amber' | 'mint' | 'violet' | 'rose';

const BOOK_INK_COLORS = [
  { hex: '#1e3a8a', fa: 'آبی خودنویس', en: 'Fountain Blue' },
  { hex: '#be123c', fa: 'قرمز تصحیح', en: 'Crimson Red' },
  { hex: '#1c1917', fa: 'مشکی مرکب', en: 'Ink Black' },
  { hex: '#047857', fa: 'سبز زمردی', en: 'Emerald' },
  { hex: '#d97706', fa: 'طلایی کهربایی', en: 'Amber' },
];

const HL_COLORS: Array<{ id: HlColor; hex: string; fa: string; en: string }> = [
  { id: 'amber', hex: '#fde047', fa: 'زرد', en: 'Yellow' },
  { id: 'mint', hex: '#6ee7b7', fa: 'سبز', en: 'Mint' },
  { id: 'violet', hex: '#c4b5fd', fa: 'یاسی', en: 'Violet' },
  { id: 'rose', hex: '#fda4af', fa: 'رز', en: 'Rose' },
];

const STICKY_COLORS: Array<{ id: StickyColor; bg: string; fa: string; en: string }> = [
  { id: 'amber', bg: '#fef08a', fa: 'زرد', en: 'Yellow' },
  { id: 'mint', bg: '#a7f3d0', fa: 'سبز', en: 'Mint' },
  { id: 'rose', bg: '#fecdd3', fa: 'رز', en: 'Rose' },
  { id: 'sky', bg: '#bae6fd', fa: 'آبی', en: 'Sky' },
];

interface PageInkCanvasProps {
  strokes: InkStroke[];
  active: boolean;
  tool: PenKind;
  color: string;
  width: number;
  onChangeStrokes: (next: InkStroke[]) => void;
}

function PageInkCanvas({ strokes, active, tool, color, width, onChangeStrokes }: PageInkCanvasProps) {
  const cvRef = useRef<HTMLCanvasElement>(null);
  const currentPts = useRef<InkPoint[]>([]);
  const drawing = useRef(false);

  const drawAll = useCallback((ctx: CanvasRenderingContext2D, w: number, h: number, list: InkStroke[], live?: InkStroke | null) => {
    ctx.clearRect(0, 0, w, h);
    const renderOne = (st: InkStroke) => {
      if (!st.points || st.points.length === 0) return;
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      if (st.tool === 'eraser') {
        ctx.globalCompositeOperation = 'destination-out';
        ctx.strokeStyle = 'rgba(0,0,0,1)';
        ctx.lineWidth = Math.max(14, st.width * 5.2);
      } else if (st.tool === 'highlighter') {
        ctx.globalCompositeOperation = 'multiply';
        ctx.globalAlpha = 0.34;
        ctx.strokeStyle = st.color;
        ctx.lineWidth = Math.max(12, st.width * 4.6);
      } else {
        ctx.globalCompositeOperation = 'source-over';
        ctx.globalAlpha = 0.92;
        ctx.strokeStyle = st.color;
        ctx.lineWidth = st.width;
      }
      ctx.beginPath();
      ctx.moveTo(st.points[0].x * w, st.points[0].y * h);
      if (st.points.length === 1) {
        ctx.lineTo(st.points[0].x * w + 0.5, st.points[0].y * h + 0.5);
      } else {
        for (let i = 1; i < st.points.length; i++) {
          const prev = st.points[i - 1];
          const cur = st.points[i];
          const mx = ((prev.x + cur.x) / 2) * w;
          const my = ((prev.y + cur.y) / 2) * h;
          ctx.quadraticCurveTo(prev.x * w, prev.y * h, mx, my);
        }
        const last = st.points[st.points.length - 1];
        ctx.lineTo(last.x * w, last.y * h);
      }
      ctx.stroke();
      ctx.restore();
    };
    list.forEach(renderOne);
    if (live) renderOne(live);
  }, []);

  const syncSize = useCallback(() => {
    const cv = cvRef.current;
    if (!cv || !cv.parentElement) return;
    const rect = cv.parentElement.getBoundingClientRect();
    const w = Math.max(100, Math.round(rect.width));
    const h = Math.max(100, Math.round(rect.height));
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    if (cv.width !== w * dpr || cv.height !== h * dpr) {
      cv.width = w * dpr;
      cv.height = h * dpr;
      cv.style.width = `${w}px`;
      cv.style.height = `${h}px`;
    }
    const ctx = cv.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawAll(ctx, w, h, strokes);
  }, [drawAll, strokes]);

  useEffect(() => {
    syncSize();
    const obs = new ResizeObserver(syncSize);
    if (cvRef.current?.parentElement) obs.observe(cvRef.current.parentElement);
    return () => obs.disconnect();
  }, [syncSize]);

  const toNorm = (e: React.PointerEvent<HTMLCanvasElement>): InkPoint => {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      x: Math.max(0, Math.min(1, (e.clientX - rect.left) / Math.max(1, rect.width))),
      y: Math.max(0, Math.min(1, (e.clientY - rect.top) / Math.max(1, rect.height))),
    };
  };

  const handleDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!active) return;
    e.preventDefault();
    e.stopPropagation();
    drawing.current = true;
    currentPts.current = [toNorm(e)];
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handleMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!active || !drawing.current || !cvRef.current) return;
    e.preventDefault();
    e.stopPropagation();
    currentPts.current.push(toNorm(e));
    const rect = cvRef.current.getBoundingClientRect();
    const ctx = cvRef.current.getContext('2d');
    if (!ctx) return;
    const pressure = e.pressure && e.pressure > 0 ? Math.max(0.65, Math.min(1.65, e.pressure * 1.35)) : 1;
    drawAll(ctx, rect.width, rect.height, strokes, {
      tool,
      color,
      width: width * pressure,
      points: currentPts.current,
    });
  };

  const handleUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawing.current) return;
    e.stopPropagation();
    drawing.current = false;
    const pts = compactStrokePoints(currentPts.current);
    currentPts.current = [];
    if (pts.length > 0) {
      onChangeStrokes([...strokes.slice(-140), { tool, color, width, points: pts }]);
    }
  };

  return (
    <canvas
      ref={cvRef}
      data-testid="book-ink-canvas"
      className={`book-ink-canvas${active ? ' active' : ''}`}
      onPointerDown={handleDown}
      onPointerMove={handleMove}
      onPointerUp={handleUp}
      onPointerCancel={handleUp}
    />
  );
}

interface BookReaderProps {
  lesson: any;
  initialMode?: ReaderMode;
  onClose: () => void;
  onEdit: () => void;
  onOpenQuiz: () => void;
  onRegenerateMindMap: (topicOverride?: string) => Promise<void>;
  mmBusy?: boolean;
  onDeepenLesson?: () => Promise<void>;
  deepenBusy?: boolean;
}

export function BookReader({
  lesson,
  initialMode = 'book',
  onClose,
  onEdit,
  onOpenQuiz,
  onRegenerateMindMap,
  mmBusy = false,
  onDeepenLesson,
  deepenBusy = false,
}: BookReaderProps) {
  const { t, lang } = useI18n();
  const fa = lang === 'fa';
  const isOnline = useOnlineStatus();
  const notes = useStore('notes');
  const [imgFailed, setImgFailed] = useState(false);

  const [mode, setMode] = useState<ReaderMode>(initialMode);
  const [paperTheme, setPaperTheme] = useState<PaperTheme>(() => {
    try {
      const saved = localStorage.getItem('lumi.book.theme');
      if (saved === 'ivory' || saved === 'sepia' || saved === 'night') return saved;
    } catch { /* ignore */ }
    return 'ivory';
  });
  const [fontSize, setFontSize] = useState<number>(() => {
    try {
      const n = Number(localStorage.getItem('lumi.book.fontSize'));
      if (n >= 13 && n <= 22) return n;
    } catch { /* ignore */ }
    return 15.5;
  });

  const [isSpread, setIsSpread] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 960 : false
  );

  useEffect(() => {
    const onResize = () => setIsSpread(window.innerWidth >= 960);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    try { localStorage.setItem('lumi.book.theme', paperTheme); } catch { /* ignore */ }
  }, [paperTheme]);

  useEffect(() => {
    try { localStorage.setItem('lumi.book.fontSize', String(fontSize)); } catch { /* ignore */ }
  }, [fontSize]);

  // Paginate lesson into balanced book pages
  const pageBudget = fontSize >= 18 ? 520 : fontSize <= 14 ? 780 : 650;
  const book = useMemo(
    () =>
      paginateLessonIntoBook(
        {
          title: lesson.title,
          description: lesson.description,
          content: lesson.content,
          objectives: lesson.objectives,
          keyPoints: lesson.keyPoints,
          references: lesson.references,
        },
        pageBudget
      ),
    [lesson.title, lesson.description, lesson.content, lesson.objectives, lesson.keyPoints, lesson.references, pageBudget]
  );

  const totalPages = book.pages.length;
  const bmKey = `lumi.book.bookmark.${lesson.id}`;
  const [bookmarkPage, setBookmarkPage] = useState<number | null>(() => {
    try {
      const v = localStorage.getItem(bmKey);
      return v !== null ? Number(v) : null;
    } catch {
      return null;
    }
  });

  const [pageIdx, setPageIdx] = useState<number>(() => {
    try {
      const v = localStorage.getItem(`lumi.book.last.${lesson.id}`);
      const n = v !== null ? Number(v) : 0;
      return Number.isFinite(n) && n >= 0 ? Math.min(n, Math.max(0, totalPages - 1)) : 0;
    } catch {
      return 0;
    }
  });

  // Clamp if font size change shrinks page count
  useEffect(() => {
    if (pageIdx >= totalPages) setPageIdx(Math.max(0, totalPages - 1));
  }, [pageIdx, totalPages]);

  useEffect(() => {
    try { localStorage.setItem(`lumi.book.last.${lesson.id}`, String(pageIdx)); } catch { /* ignore */ }
  }, [lesson.id, pageIdx]);

  // Hide global floating AI FAB while the full-screen book reader is open
  useEffect(() => {
    document.body.dataset.bookOpen = '1';
    return () => {
      delete document.body.dataset.bookOpen;
    };
  }, []);

  // Realistic Kindle 3D double-sided page-curl state
  const [flipAnim, setFlipAnim] = useState<{
    id: number;
    dir: 'next' | 'prev';
    fromStart: number;
    toStart: number;
  } | null>(null);
  const flipTimer = useRef<number | null>(null);
  const swipeStart = useRef<{ x: number; y: number } | null>(null);

  const [showToc, setShowToc] = useState(false);
  const [toolsOpen, setToolsOpen] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 960 : false
  );
  const [toolMode, setToolMode] = useState<ToolMode>('read');
  const [hlColor, setHlColor] = useState<HlColor>('amber');
  const [penKind, setPenKind] = useState<PenKind>('pen');
  const [inkColor, setInkColor] = useState<string>('#1e3a8a');
  const [brushWidth, setBrushWidth] = useState<number>(2.5);
  const [selText, setSelText] = useState('');
  const [savedToast, setSavedToast] = useState('');

  // Sticky Note form / editing
  const [stickyOpen, setStickyOpen] = useState(false);
  const [stickyTitle, setStickyTitle] = useState('');
  const [stickyBody, setStickyBody] = useState('');
  const [stickyColor, setStickyColor] = useState<StickyColor>('amber');
  const [draggingSticky, setDraggingSticky] = useState<{ id: string; startX: number; startY: number; origX: number; origY: number } | null>(null);
  const bookStageRef = useRef<HTMLDivElement>(null);

  const step = isSpread ? 2 : 1;
  const activeStart = isSpread ? Math.floor(pageIdx / 2) * 2 : pageIdx;
  const leftOrFirstPage = book.pages[activeStart];
  const secondPage = isSpread ? book.pages[activeStart + 1] : undefined;

  const canPrev = activeStart > 0;
  const canNext = activeStart + step < totalPages;

  const toast = (msg: string) => {
    setSavedToast(msg);
    window.setTimeout(() => setSavedToast(''), 1500);
  };

  const turnPage = useCallback(
    (dir: 'next' | 'prev') => {
      const delta = dir === 'next' ? step : -step;
      const target = Math.max(0, Math.min(totalPages - 1, activeStart + delta));
      const nextStart = isSpread ? Math.floor(target / 2) * 2 : target;
      if (nextStart === activeStart) return;
      if (flipTimer.current) window.clearTimeout(flipTimer.current);
      setFlipAnim({ id: Date.now(), dir, fromStart: activeStart, toStart: nextStart });
      setPageIdx(nextStart);
      setSelText('');
      flipTimer.current = window.setTimeout(() => setFlipAnim(null), 620);
    },
    [activeStart, isSpread, step, totalPages]
  );

  const jumpToPage = (target: number) => {
    const safe = Math.max(0, Math.min(totalPages - 1, target));
    const nextStart = isSpread ? Math.floor(safe / 2) * 2 : safe;
    if (nextStart !== activeStart) {
      if (flipTimer.current) window.clearTimeout(flipTimer.current);
      setFlipAnim({
        id: Date.now(),
        dir: nextStart >= activeStart ? 'next' : 'prev',
        fromStart: activeStart,
        toStart: nextStart,
      });
      setPageIdx(nextStart);
      flipTimer.current = window.setTimeout(() => setFlipAnim(null), 620);
    }
    setShowToc(false);
    setSelText('');
  };

  // Keyboard shortcuts (RTL-aware: in Persian, ArrowLeft turns to next page like a real Persian book!)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === 'Escape') {
        if (showToc) setShowToc(false);
        else if (stickyOpen) setStickyOpen(false);
        else onClose();
        return;
      }
      if (mode !== 'book') return;
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        turnPage(fa ? 'next' : 'prev');
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        turnPage(fa ? 'prev' : 'next');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [fa, mode, onClose, showToc, stickyOpen, turnPage]);

  // Persistent annotations from DB store
  const highlights: TextHighlight[] = useMemo(
    () =>
      notes
        .filter((n: any) => n.kind === 'highlight' && n.sub === lesson.id)
        .map((n: any) => ({
          id: n.id,
          quote: n.fields?.quote || n.body || '',
          color: (n.fields?.color || 'amber') as HlColor,
        }))
        .filter((h) => h.quote.length >= 2),
    [notes, lesson.id]
  );

  const visiblePageIndices = useMemo(
    () => (secondPage ? [leftOrFirstPage.index, secondPage.index] : leftOrFirstPage ? [leftOrFirstPage.index] : [0]),
    [leftOrFirstPage, secondPage]
  );

  const pageStickies = useMemo(
    () =>
      notes.filter((n: any) => {
        if (n.kind !== 'sticky' || n.sub !== lesson.id) return false;
        const p = typeof n.fields?.pageIndex === 'number' ? n.fields.pageIndex : 0;
        return visiblePageIndices.includes(p);
      }),
    [notes, lesson.id, visiblePageIndices]
  );

  const allStickiesCount = useMemo(
    () => notes.filter((n: any) => n.kind === 'sticky' && n.sub === lesson.id).length,
    [notes, lesson.id]
  );

  const getInkDoc = (pIdx: number): any =>
    notes.find((n: any) => n.kind === 'book-ink' && n.sub === lesson.id && n.fields?.pageIndex === pIdx);

  const savePageInk = async (pIdx: number, strokes: InkStroke[]) => {
    const existing = getInkDoc(pIdx);
    if (!strokes.length) {
      if (existing?.id) await del('notes', existing.id);
      return;
    }
    await put('notes', {
      id: existing?.id || `ink-${lesson.id}-p${pIdx}`,
      kind: 'book-ink',
      system: lesson.system,
      sub: lesson.id,
      title: `Ink p.${pIdx + 1}`,
      body: '',
      fields: {
        targetType: 'lesson',
        targetId: lesson.id,
        pageIndex: pIdx,
        strokes,
        updatedAt: Date.now(),
      },
      date: today(),
    });
    toast(fa ? 'خط‌کشی ذخیره شد ✓' : 'Ink saved ✓');
  };

  const saveHighlight = async (quote: string, color: HlColor) => {
    const clean = quote.trim().replace(/\s+/g, ' ');
    if (clean.length < 2) return;
    await put('notes', {
      id: uid(),
      kind: 'highlight',
      system: lesson.system,
      sub: lesson.id,
      title: clean.slice(0, 48),
      body: clean,
      fields: {
        targetType: 'lesson',
        targetId: lesson.id,
        color,
        quote: clean,
        pageIndex: activeStart,
        createdAt: Date.now(),
      },
      date: today(),
    });
    setSelText('');
    window.getSelection()?.removeAllRanges();
    toast(fa ? 'هایلایت شد ✓' : 'Highlighted ✓');
  };

  const handleTextSelect = () => {
    if (toolMode === 'pen') return;
    const sel = window.getSelection();
    if (!sel || sel.isCollapsed) return;
    const txt = sel.toString().trim().replace(/\s+/g, ' ');
    if (txt.length >= 2 && txt.length <= 360) {
      if (toolMode === 'highlight') {
        saveHighlight(txt, hlColor);
      } else {
        setSelText(txt);
      }
    }
  };

  const saveSticky = async () => {
    if (!stickyBody.trim() && !stickyTitle.trim()) return;
    await put('notes', {
      id: uid(),
      kind: 'sticky',
      system: lesson.system,
      sub: lesson.id,
      title: stickyTitle.trim() || (fa ? 'یادداشت چسبان' : 'Sticky Note'),
      body: stickyBody.trim(),
      fields: {
        targetType: 'lesson',
        targetId: lesson.id,
        color: stickyColor,
        pageIndex: activeStart,
        x: 68,
        y: 18 + (pageStickies.length % 4) * 14,
        createdAt: Date.now(),
      },
      date: today(),
    });
    setStickyTitle('');
    setStickyBody('');
    setStickyOpen(false);
    toast(fa ? 'استیکی نوت چسبانده شد ✓' : 'Sticky note pinned ✓');
  };

  // Drag sticky notes smoothly around the open book
  useEffect(() => {
    if (!draggingSticky) return;
    const onMove = (e: PointerEvent) => {
      const box = bookStageRef.current?.getBoundingClientRect();
      if (!box) return;
      const dxPct = ((e.clientX - draggingSticky.startX) / box.width) * 100;
      const dyPct = ((e.clientY - draggingSticky.startY) / box.height) * 100;
      const nx = Math.max(2, Math.min(82, draggingSticky.origX + dxPct));
      const ny = Math.max(6, Math.min(78, draggingSticky.origY + dyPct));
      const el = document.querySelector(`[data-sticky-id="${draggingSticky.id}"]`) as HTMLElement | null;
      if (el) {
        el.style.left = `${nx}%`;
        el.style.top = `${ny}%`;
      }
    };
    const onUp = async (e: PointerEvent) => {
      const box = bookStageRef.current?.getBoundingClientRect();
      const target = notes.find((n: any) => n.id === draggingSticky.id);
      setDraggingSticky(null);
      if (!box || !target) return;
      const dxPct = ((e.clientX - draggingSticky.startX) / box.width) * 100;
      const dyPct = ((e.clientY - draggingSticky.startY) / box.height) * 100;
      const nx = Math.max(2, Math.min(82, Math.round(draggingSticky.origX + dxPct)));
      const ny = Math.max(6, Math.min(78, Math.round(draggingSticky.origY + dyPct)));
      await put('notes', { ...target, fields: { ...(target.fields || {}), x: nx, y: ny } });
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
  }, [draggingSticky, notes]);

  const toggleBookmark = () => {
    const next = bookmarkPage === activeStart ? null : activeStart;
    setBookmarkPage(next);
    try {
      if (next === null) localStorage.removeItem(bmKey);
      else localStorage.setItem(bmKey, String(next));
    } catch { /* ignore */ }
    toast(next === null ? (fa ? 'نشانک برداشته شد' : 'Bookmark removed') : (fa ? 'صفحه نشان‌گذاری شد ✓' : 'Page bookmarked ✓'));
  };

  const progressRatio = totalPages > 1 ? Math.min(1, (activeStart + (secondPage ? 1 : 0)) / (totalPages - 1)) : 1;
  const startThickness = Math.max(4, Math.round(4 + progressRatio * 14));
  const endThickness = Math.max(4, Math.round(4 + (1 - progressRatio) * 14));

  const fallbackMindMap: MindMapNode = useMemo(
    () => lesson.mindMap?.children?.length ? lesson.mindMap : buildRichMindMapFromLesson(lesson, fa),
    [lesson, fa]
  );

  const slides = Array.isArray(lesson.slides) && lesson.slides.length > 0
    ? lesson.slides
    : [
        {
          title: lesson.title,
          narration: lesson.description || lesson.keyPoints?.[0] || '',
          bulletPoints: lesson.objectives?.length ? lesson.objectives : (lesson.keyPoints || []).slice(0, 4),
          imageUrl: lesson.imageUrl || SUBJECT_IMAGES[lesson.system] || undefined,
        },
      ];

  const fallbackLocalImg = SUBJECT_IMAGES[lesson.system] || SUBJECT_IMAGES.medicine;
  const coverImg = imgFailed
    ? fallbackLocalImg
    : lesson.imageUrl || resolveLessonImage(lesson.system, lesson.sub, lesson.title) || fallbackLocalImg;

  const renderPageContent = (page: BookPage | undefined, readOnly = false) => {
    if (!page) {
      return (
        <div className={`book-page book-theme-${paperTheme} book-blank-end`}>
          <div className="book-end-ornament" aria-hidden>❦</div>
          <p className="muted" style={{ fontSize: 13 }}>{fa ? 'پایان فصل کتاب' : 'End of Chapter'}</p>
        </div>
      );
    }
    const inkDoc = getInkDoc(page.index);
    const strokes: InkStroke[] = Array.isArray(inkDoc?.fields?.strokes) ? inkDoc.fields.strokes : [];

    return (
      <div
        className={`book-page book-theme-${paperTheme}`}
        onMouseUp={readOnly ? undefined : handleTextSelect}
        onTouchEnd={readOnly ? undefined : handleTextSelect}
      >
        <div className="book-page-header">
          <span className="book-running-title" dir="auto">{lesson.title.slice(0, 46)}</span>
          {page.chapterTitle !== lesson.title && (
            <span className="book-running-chapter" dir="auto">{page.chapterTitle.slice(0, 32)}</span>
          )}
        </div>

        <div className="book-page-body" style={{ fontSize: `${fontSize}px` }}>
          {page.kind === 'cover' ? (
            <div className="book-cover-inner">
              <div className="book-cover-frame">
                {coverImg && (
                  <div className="book-cover-art">
                    <img
                      src={coverImg}
                      alt={lesson.title}
                      referrerPolicy="no-referrer"
                      onError={() => { if (!imgFailed) setImgFailed(true); }}
                    />
                  </div>
                )}
                <div className="book-cover-kicker">
                  {t(lesson.difficulty)} · {lesson.durationMin} {t('min')} · {totalPages} {fa ? 'صفحه' : 'pages'}
                </div>
                <h1 className="book-cover-title" dir="auto">{lesson.title}</h1>
                {lesson.description && (
                  <p className="book-cover-desc" dir="auto">{lesson.description}</p>
                )}
                {lesson.objectives?.length > 0 && (
                  <div className="book-cover-objectives">
                    <h3 dir="auto">{t('objectives')}</h3>
                    <ul>
                      {lesson.objectives.slice(0, 6).map((obj: string, i: number) => (
                        <li key={i} dir="auto">{obj}</li>
                      ))}
                    </ul>
                  </div>
                )}
                <div className="book-cover-ornament" aria-hidden>✦ ── ❦ ── ✦</div>
              </div>
            </div>
          ) : page.kind === 'summary' ? (
            <div className="book-summary-inner">
              <div className="book-chapter-eyebrow">{fa ? 'پایان فصل · مرور سریع' : 'Chapter Summary'}</div>
              {lesson.keyPoints?.length > 0 && (
                <section className="book-summary-sec">
                  <h3>{t('keyPoints')}</h3>
                  <Markdown text={lesson.keyPoints.map((x: string) => '- ' + x).join('\n')} highlights={highlights} />
                </section>
              )}
              {lesson.references?.length > 0 && (
                <section className="book-summary-sec">
                  <h3>{t('references')}</h3>
                  <Markdown text={lesson.references.map((x: string) => '- ' + x).join('\n')} highlights={highlights} />
                </section>
              )}
              <div className="book-end-mark" dir="auto">
                {fa ? 'پایان این فصل — موفق باشید' : 'End of Chapter'}
              </div>
            </div>
          ) : (
            <>
              {coverImg && (page.index === 1 || page.index % 2 === 1) && !page.markdown.includes('![') && (
                <div className="book-content-inline-art" style={{ marginBottom: 14, borderRadius: 10, overflow: 'hidden', border: '1px solid rgba(140,102,54,0.22)', boxShadow: '0 6px 18px rgba(0,0,0,0.12)' }}>
                  <img src={coverImg} alt={page.chapterTitle} style={{ width: '100%', height: '145px', objectFit: 'cover', display: 'block' }} referrerPolicy="no-referrer" />
                </div>
              )}
              <Markdown
                text={page.markdown}
                highlights={highlights}
                allowCode={lesson.system === 'programming' || lesson.system === 'ai'}
                fallbackImage={fallbackLocalImg}
              />
            </>
          )}
        </div>

        <div className="book-page-footer">
          <span className="tabular book-page-num">
            {fa ? `صفحه ${page.index + 1} از ${totalPages}` : `Page ${page.index + 1} of ${totalPages}`}
          </span>
          {strokes.length > 0 && (
            <span className="book-ink-indicator">
              <PenTool size={11} /> {strokes.length}
            </span>
          )}
        </div>

        {/* Freehand Margin / Page Ink Canvas Layer */}
        {!readOnly && (
          <PageInkCanvas
            strokes={strokes}
            active={toolMode === 'pen'}
            tool={penKind}
            color={inkColor}
            width={brushWidth}
            onChangeStrokes={(next) => savePageInk(page.index, next)}
          />
        )}
      </div>
    );
  };

  // Compute underlying pages + double-sided 3D flipping sheet during Kindle curl animation
  let underFirstPage: BookPage | undefined = leftOrFirstPage;
  let underSecondPage: BookPage | undefined = secondPage;
  let sheetClass = '';
  let sheetFront: BookPage | undefined;
  let sheetBack: BookPage | undefined;

  if (flipAnim) {
    if (isSpread) {
      if (flipAnim.dir === 'next') {
        underFirstPage = book.pages[flipAnim.fromStart];
        underSecondPage = book.pages[flipAnim.toStart + 1];
        sheetClass = fa ? 'flip-rtl-next' : 'flip-ltr-next';
        sheetFront = book.pages[flipAnim.fromStart + 1];
        sheetBack = book.pages[flipAnim.toStart];
      } else {
        underFirstPage = book.pages[flipAnim.toStart];
        underSecondPage = book.pages[flipAnim.fromStart + 1];
        sheetClass = fa ? 'flip-rtl-prev' : 'flip-ltr-prev';
        sheetFront = book.pages[flipAnim.fromStart];
        sheetBack = book.pages[flipAnim.toStart + 1];
      }
    } else {
      underFirstPage = book.pages[flipAnim.toStart];
      sheetClass = `mob-${fa ? 'rtl' : 'ltr'}-${flipAnim.dir}`;
      sheetFront = book.pages[flipAnim.fromStart];
    }
  }

  const readerTree = (
    <div
      className={`book-overlay book-desk-${paperTheme}`}
      dir={fa ? 'rtl' : 'ltr'}
      role="dialog"
      aria-modal="true"
      aria-label={lesson.title}
      data-testid="open-book-reader"
    >
      {/* Ultra-Compact Top Book Toolbar */}
      <header className="book-topbar">
        <div className="book-topbar-group">
          <button type="button" className="book-tb-btn book-tb-icon-sm" onClick={onClose} title={fa ? 'بستن کتاب' : 'Close book'} aria-label={fa ? 'بستن کتاب' : 'Close book'}>
            <X size={15} /> <span className="book-hide-sm">{fa ? 'بستن' : 'Close'}</span>
          </button>
          <button
            type="button"
            className={'book-tb-btn book-tb-icon-sm' + (showToc ? ' on' : '')}
            onClick={() => setShowToc((v) => !v)}
            title={fa ? 'فهرست' : 'Contents'}
            aria-label={fa ? 'فهرست' : 'Contents'}
          >
            <List size={14} /> <span className="book-hide-sm">{fa ? 'فهرست' : 'Contents'}</span>
          </button>
          <button
            type="button"
            className={'book-tb-btn book-tb-icon-sm' + (bookmarkPage === activeStart ? ' bm-on' : '')}
            onClick={toggleBookmark}
            title={fa ? 'نشان‌گذاری صفحه' : 'Bookmark page'}
            aria-label={fa ? 'نشان‌گذاری صفحه' : 'Bookmark page'}
          >
            <Bookmark size={14} fill={bookmarkPage === activeStart ? 'currentColor' : 'none'} />
          </button>
        </div>

        <div className="book-mode-tabs">
          <button type="button" className={'book-mode-tab' + (mode === 'book' ? ' on' : '')} onClick={() => setMode('book')}>
            <BookOpen size={13} /> <span>{fa ? 'کتاب' : 'Book'}</span>
          </button>
          <button type="button" className={'book-mode-tab' + (mode === 'mindmap' ? ' on' : '')} onClick={() => setMode('mindmap')}>
            <GitBranch size={13} /> <span>{fa ? 'مایندمپ' : 'Map'}</span>
          </button>
          <button type="button" className={'book-mode-tab' + (mode === 'cinema' ? ' on' : '')} onClick={() => setMode('cinema')}>
            <Clapperboard size={13} /> <span>{fa ? 'داستانی' : 'Story'}</span>
          </button>
        </div>

        <div className="book-topbar-group">
          {!isOnline && (
            <span className="book-offline-tag" title={fa ? 'کتاب به‌صورت آفلاین در دسترس است' : 'Available offline'}>
              <WifiOff size={12} /> <span className="book-hide-sm">{fa ? 'آفلاین' : 'Offline'}</span>
            </span>
          )}
          {mode === 'book' && (
            <button
              type="button"
              className={'book-tb-btn book-tb-icon-sm' + (toolsOpen || toolMode !== 'read' ? ' on' : '')}
              onClick={() => setToolsOpen((v) => !v)}
              title={fa ? 'ابزارهای قلم، هایلایت و فونت' : 'Annotation & font tools'}
              aria-label={fa ? 'ابزارها' : 'Tools'}
            >
              <SlidersHorizontal size={14} /> <span className="book-hide-sm">{fa ? 'ابزار' : 'Tools'}</span>
            </button>
          )}
          <button
            type="button"
            className={'book-tb-btn book-tb-icon-sm' + (lesson.done ? ' done' : '')}
            onClick={() => {
              const nextDone = !lesson.done;
              put('lessons', { ...lesson, done: nextDone, doneAt: nextDone ? today() : undefined });
            }}
            title={lesson.done ? (fa ? 'تمام شد' : 'Done') : (fa ? 'تکمیل' : 'Finish')}
            aria-label={lesson.done ? (fa ? 'تمام شد' : 'Done') : (fa ? 'تکمیل' : 'Finish')}
          >
            <CheckCircle2 size={14} /> <span className="book-hide-sm">{lesson.done ? (fa ? 'تمام شد' : 'Done') : (fa ? 'تکمیل' : 'Finish')}</span>
          </button>
          <button
            type="button"
            className="book-tb-btn book-tb-icon-sm"
            onClick={() =>
              openAIDock({
                contextTitle: lesson.title,
                context: `${lesson.title}\n${lesson.content?.slice(0, 3500) || ''}`,
                prompt: fa ? `درباره این صفحه از کتاب «${lesson.title}» سؤال دارم:` : `Question about "${lesson.title}":`,
                system: lesson.system,
              })
            }
            title="AI"
            aria-label="AI"
          >
            <Sparkles size={14} /> <span className="book-hide-sm">AI</span>
          </button>
          <button
            type="button"
            className="book-tb-btn book-hide-sm"
            onClick={() =>
              openAIDock({
                contextTitle: lesson.title,
                context: lesson.title,
                prompt: fa ? `آخرین یافته‌ها و گایدلاین‌های جدید درباره «${lesson.title}» را جستجو و خلاصه کن.` : `Search latest evidence on "${lesson.title}".`,
                system: lesson.system,
                useWebSearch: true,
                autoSend: true,
              })
            }
            title={fa ? 'بروزرسانی با وب' : 'Web update'}
          >
            <Globe size={14} />
          </button>
          <button type="button" className="book-tb-btn book-hide-sm" onClick={onEdit}>
            {t('edit')}
          </button>
        </div>
      </header>

      {/* Collapsible Single-Line Annotation Tools Strip (compact, zero wrapping) */}
      {mode === 'book' && toolsOpen && (
        <div className="book-tools-strip">
          <div className="book-tool-group">
            <button
              type="button"
              className={'book-tool-btn' + (toolMode === 'read' ? ' on' : '')}
              onClick={() => setToolMode('read')}
            >
              <MousePointer2 size={14} /> {fa ? 'خواندن' : 'Read'}
            </button>
            <button
              type="button"
              className={'book-tool-btn' + (toolMode === 'highlight' ? ' on hl' : '')}
              onClick={() => setToolMode('highlight')}
            >
              <Highlighter size={14} /> {fa ? 'هایلایت' : 'Highlight'}
            </button>
            <button
              type="button"
              className={'book-tool-btn' + (toolMode === 'pen' ? ' on pen' : '')}
              onClick={() => setToolMode('pen')}
            >
              <PenTool size={14} /> {fa ? 'قلم حاشیه' : 'Margin Pen'}
            </button>
            <button
              type="button"
              className={'book-tool-btn' + (stickyOpen ? ' on' : '')}
              onClick={() => setStickyOpen((v) => !v)}
            >
              <StickyNote size={14} /> {fa ? 'استیکی نوت' : 'Sticky'} ({allStickiesCount})
            </button>
          </div>

          {toolMode === 'highlight' && (
            <div className="book-tool-group">
              {HL_COLORS.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  className={'book-swatch' + (hlColor === c.id ? ' on' : '')}
                  style={{ background: c.hex }}
                  title={fa ? c.fa : c.en}
                  onClick={() => setHlColor(c.id)}
                />
              ))}
              <span className="book-tool-hint">{fa ? 'متن را بکشید' : 'Drag text'}</span>
            </div>
          )}

          {toolMode === 'pen' && (
            <div className="book-tool-group">
              <button type="button" className={'book-mini-chip' + (penKind === 'pen' ? ' on' : '')} onClick={() => setPenKind('pen')}>
                {fa ? 'خودکار' : 'Pen'}
              </button>
              <button type="button" className={'book-mini-chip' + (penKind === 'highlighter' ? ' on' : '')} onClick={() => setPenKind('highlighter')}>
                {fa ? 'ماژیک' : 'Marker'}
              </button>
              <button type="button" className={'book-mini-chip' + (penKind === 'eraser' ? ' on' : '')} onClick={() => setPenKind('eraser')}>
                <Eraser size={12} />
              </button>
              {BOOK_INK_COLORS.map((c) => (
                <button
                  key={c.hex}
                  type="button"
                  className={'book-swatch' + (inkColor === c.hex ? ' on' : '')}
                  style={{ background: c.hex }}
                  title={fa ? c.fa : c.en}
                  onClick={() => { setInkColor(c.hex); if (penKind === 'eraser') setPenKind('pen'); }}
                />
              ))}
              <input
                type="range"
                min={1.5}
                max={6}
                step={0.5}
                value={brushWidth}
                onChange={(e) => setBrushWidth(Number(e.target.value))}
                style={{ width: 54 }}
                aria-label="Brush size"
              />
              <button
                type="button"
                className="book-mini-chip"
                title={fa ? 'بازگشت خط آخر' : 'Undo stroke'}
                onClick={() => {
                  const pIdx = activeStart;
                  const existing = getInkDoc(pIdx);
                  const list: InkStroke[] = existing?.fields?.strokes || [];
                  if (list.length > 0) savePageInk(pIdx, list.slice(0, -1));
                }}
              >
                <RotateCcw size={12} />
              </button>
              <button
                type="button"
                className="book-mini-chip"
                title={fa ? 'پاک کردن جوهر صفحه' : 'Clear page ink'}
                onClick={() => visiblePageIndices.forEach((pi) => savePageInk(pi, []))}
              >
                <Trash2 size={12} />
              </button>
            </div>
          )}

          <div className="book-tool-group">
            {onDeepenLesson && (
              <button
                type="button"
                className="book-tool-btn"
                disabled={deepenBusy}
                onClick={() => {
                  onDeepenLesson().then(() => {
                    toast(fa ? 'درس مفصل‌تر شد ✓' : 'Chapter deepened ✓');
                  }).catch((err: any) => {
                    toast(err?.message || (fa ? 'خطا در توسعه درس' : 'Expand failed'));
                  });
                }}
                title={fa ? 'بازنویسی و مفصل‌تر کردن کل درس با هوش مصنوعی' : 'Expand and deepen entire chapter with AI'}
              >
                <Sparkles size={14} /> {deepenBusy ? (fa ? 'در حال تکمیل...' : 'Deepening...') : (fa ? 'مفصل‌تر کردن درس (AI)' : 'Deepen (AI)')}
              </button>
            )}
            {savedToast && <span className="book-saved-toast">{savedToast}</span>}
            <div className="book-paper-pills">
              {(['ivory', 'sepia', 'night'] as PaperTheme[]).map((th) => (
                <button
                  key={th}
                  type="button"
                  className={'book-paper-dot ' + th + (paperTheme === th ? ' on' : '')}
                  onClick={() => setPaperTheme(th)}
                  title={th === 'ivory' ? (fa ? 'کاغذ عاجی' : 'Ivory') : th === 'sepia' ? (fa ? 'سپیا' : 'Sepia') : (fa ? 'شب' : 'Night')}
                />
              ))}
            </div>
            <button type="button" className="book-mini-chip" onClick={() => setFontSize((s) => Math.max(13, s - 1))}>A-</button>
            <button type="button" className="book-mini-chip" onClick={() => setFontSize((s) => Math.min(21, s + 1))}>A+</button>
          </div>
        </div>
      )}

      {/* Main Reader Body */}
      <main className="book-main">
        {/* Slide-over Table of Contents */}
        {showToc && (
          <aside className="book-toc-drawer">
            <div className="row between" style={{ marginTop: 0 }}>
              <strong>{fa ? 'فهرست فصل‌های کتاب' : 'Table of Contents'}</strong>
              <button type="button" className="book-mini-chip" onClick={() => setShowToc(false)}>✕</button>
            </div>
            <div className="book-toc-list">
              {book.chapters.map((ch, idx) => (
                <button
                  key={`${ch.pageIndex}-${idx}`}
                  type="button"
                  className={'book-toc-item' + (visiblePageIndices.includes(ch.pageIndex) ? ' on' : '')}
                  onClick={() => jumpToPage(ch.pageIndex)}
                >
                  <span dir="auto">{ch.title}</span>
                  <span className="tabular">{ch.pageIndex + 1}</span>
                </button>
              ))}
            </div>
            {highlights.length > 0 && (
              <div className="book-toc-section">
                <small>{fa ? `هایلایت‌ها (${highlights.length})` : `Highlights (${highlights.length})`}</small>
                {highlights.slice(0, 12).map((h) => (
                  <div key={h.id} className="book-toc-hl">
                    <span className={`lumi-hl-${h.color}`} dir="auto">{h.quote.slice(0, 64)}</span>
                    <button type="button" onClick={() => del('notes', h.id)} aria-label="Delete highlight">×</button>
                  </div>
                ))}
              </div>
            )}
            <div style={{ marginTop: 'auto', paddingTop: 12 }}>
              <button type="button" className="btn sm" style={{ width: '100%' }} onClick={onOpenQuiz}>
                {fa ? 'آزمون این فصل' : 'Take Chapter Quiz'}
              </button>
            </div>
          </aside>
        )}

        {mode === 'book' && (
          <div className="book-desk-area">
            {/* Previous / Next Navigation Arrows flanking the Open Book (RTL: right=Prev, left=Next) */}
            <button
              type="button"
              className="book-edge-nav book-edge-start"
              disabled={!canPrev}
              onClick={() => turnPage('prev')}
              aria-label={fa ? 'صفحه قبل' : 'Previous page'}
            >
              {fa ? <ChevronRight size={26} /> : <ChevronLeft size={26} />}
            </button>

            <div
              ref={bookStageRef}
              className={`book-volume${isSpread ? ' spread' : ' single'}`}
              style={{
                ['--stack-start' as any]: `${startThickness}px`,
                ['--stack-end' as any]: `${endThickness}px`,
              }}
              onTouchStart={(e) => {
                if (toolMode === 'pen' || e.touches.length !== 1) return;
                swipeStart.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
              }}
              onTouchEnd={(e) => {
                if (toolMode === 'pen' || !swipeStart.current) return;
                const dx = e.changedTouches[0].clientX - swipeStart.current.x;
                const dy = Math.abs(e.changedTouches[0].clientY - swipeStart.current.y);
                swipeStart.current = null;
                if (Math.abs(dx) > 58 && dy < 65) {
                  if (fa) turnPage(dx > 0 ? 'next' : 'prev');
                  else turnPage(dx < 0 ? 'next' : 'prev');
                }
              }}
            >
              {/* Satin Bookmark Ribbon */}
              {bookmarkPage !== null && visiblePageIndices.includes(bookmarkPage) && (
                <div className="book-ribbon" aria-hidden />
              )}

              {/* Stacked Paper Edges (Left, Right, Bottom Bevel) + Spine Headbands */}
              <div className="book-paper-stack book-stack-start" aria-hidden />
              <div className="book-paper-stack book-stack-end" aria-hidden />
              <div className="book-bottom-bevel" aria-hidden />
              {isSpread && (
                <>
                  <div className="book-headband book-headband-top" aria-hidden />
                  <div className="book-headband book-headband-bottom" aria-hidden />
                </>
              )}

              {/* Real Hardcover Open Book Spread */}
              <div className="book-spread-inner">
                {renderPageContent(underFirstPage, Boolean(flipAnim))}
                {isSpread && <div className="book-spine-gutter" aria-hidden />}
                {isSpread && renderPageContent(underSecondPage, Boolean(flipAnim))}

                {/* Interactive Paper Corner Peel Triggers */}
                {toolMode === 'read' && canPrev && (
                  <button
                    type="button"
                    className="book-corner-peel peel-start"
                    onClick={() => turnPage('prev')}
                    aria-label={fa ? 'ورق زدن به صفحه قبل' : 'Flip to previous page'}
                    title={fa ? 'صفحه قبل' : 'Previous page'}
                  />
                )}
                {toolMode === 'read' && canNext && (
                  <button
                    type="button"
                    className="book-corner-peel peel-end"
                    onClick={() => turnPage('next')}
                    aria-label={fa ? 'ورق زدن به صفحه بعد' : 'Flip to next page'}
                    title={fa ? 'صفحه بعد' : 'Next page'}
                  />
                )}

                {/* Kindle-Style Double-Sided 3D Curved Flipping Page Sheet (Desktop 2-Page Spread) */}
                {flipAnim && isSpread && (
                  <>
                    <div key={`sh-${flipAnim.id}`} className={`book-flip-cast ${sheetClass}`} aria-hidden />
                    <div key={flipAnim.id} className={`book-flip-sheet ${sheetClass}`} aria-hidden>
                      <div className="book-flip-face book-flip-front">
                        {renderPageContent(sheetFront, true)}
                        <div className="book-curl-sheen" />
                      </div>
                      <div className="book-flip-face book-flip-back">
                        {renderPageContent(sheetBack, true)}
                        <div className="book-curl-sheen back" />
                      </div>
                    </div>
                  </>
                )}

                {/* Kindle-Style 3D Curved Peel Transition (Mobile Single Page) */}
                {flipAnim && !isSpread && (
                  <div key={flipAnim.id} className={`book-mobile-flip ${sheetClass}`} aria-hidden>
                    {renderPageContent(sheetFront, true)}
                    <div className="book-curl-sheen" />
                  </div>
                )}
              </div>

              {/* Pinned Draggable Sticky Notes right on the Open Book Page */}
              {pageStickies.map((st: any) => {
                const c = st.fields?.color || 'amber';
                const x = typeof st.fields?.x === 'number' ? st.fields.x : 68;
                const y = typeof st.fields?.y === 'number' ? st.fields.y : 20;
                return (
                  <div
                    key={st.id}
                    data-sticky-id={st.id}
                    className={`book-sticky-note bs-${c}`}
                    style={{ '--st-x': `${x}%`, '--st-y': `${y}%` } as React.CSSProperties}
                  >
                    <div
                      className="book-sticky-handle"
                      onPointerDown={(e) => {
                        e.stopPropagation();
                        setDraggingSticky({ id: st.id, startX: e.clientX, startY: e.clientY, origX: x, origY: y });
                      }}
                    >
                      <span dir="auto">{st.title}</span>
                      <button
                        type="button"
                        aria-label="Delete sticky"
                        onPointerDown={(e) => e.stopPropagation()}
                        onClick={() => del('notes', st.id)}
                      >
                        ×
                      </button>
                    </div>
                    <p dir="auto">{st.body}</p>
                  </div>
                );
              })}

              {/* Add Sticky Note Floating Form */}
              {stickyOpen && (
                <div className="book-sticky-composer" onClick={(e) => e.stopPropagation()}>
                  <div className="row between" style={{ margin: '0 0 8px' }}>
                    <strong>{fa ? `استیکی نوت جدید (صفحه ${activeStart + 1})` : `New Sticky (p.${activeStart + 1})`}</strong>
                    <button type="button" className="book-mini-chip" onClick={() => setStickyOpen(false)}>✕</button>
                  </div>
                  <div className="row" style={{ margin: '0 0 8px', gap: 6 }}>
                    {STICKY_COLORS.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        className={'book-swatch' + (stickyColor === c.id ? ' on' : '')}
                        style={{ background: c.bg }}
                        title={fa ? c.fa : c.en}
                        onClick={() => setStickyColor(c.id)}
                      />
                    ))}
                  </div>
                  <input
                    dir="auto"
                    placeholder={fa ? 'تیتر کوتاه (مثلاً: نکته طلایی)...' : 'Short title...'}
                    value={stickyTitle}
                    onChange={(e) => setStickyTitle(e.target.value)}
                  />
                  <textarea
                    dir="auto"
                    rows={3}
                    placeholder={fa ? 'متن یادداشت خود را بنویسید...' : 'Write your note...'}
                    value={stickyBody}
                    onChange={(e) => setStickyBody(e.target.value)}
                  />
                  <button type="button" className="btn primary sm" style={{ width: '100%' }} onClick={saveSticky}>
                    <Plus size={14} /> {fa ? 'چسباندن روی این صفحه' : 'Pin to Page'}
                  </button>
                </div>
              )}
            </div>

            <button
              type="button"
              className="book-edge-nav book-edge-end"
              disabled={!canNext}
              onClick={() => turnPage('next')}
              aria-label={fa ? 'صفحه بعد' : 'Next page'}
            >
              {fa ? <ChevronLeft size={26} /> : <ChevronRight size={26} />}
            </button>
          </div>
        )}

        {mode === 'mindmap' && (
          <div className="book-alt-stage">
            <MindMapView
              data={fallbackMindMap}
              system={lesson.system}
              generating={mmBusy}
              onChange={(nextTree) => put('lessons', { ...lesson, mindMap: nextTree })}
              onGenerateAI={onRegenerateMindMap}
            />
          </div>
        )}

        {mode === 'cinema' && (
          <div className="book-alt-stage">
            <StoryCinemaPlayer
              title={lesson.title}
              slides={slides}
              fallbackImage={coverImg || SUBJECT_IMAGES[lesson.system]}
            />
          </div>
        )}
      </main>

      {/* Bottom Reading Progress Scrubber */}
      {mode === 'book' && (
        <footer className="book-bottom-bar">
          <button
            type="button"
            className="book-tb-btn"
            disabled={!canPrev}
            onClick={() => turnPage('prev')}
          >
            {fa ? 'صفحه قبل →' : '← Prev'}
          </button>
          <div className="book-scrubber">
            <input
              type="range"
              min={0}
              max={Math.max(0, totalPages - 1)}
              value={activeStart}
              onChange={(e) => jumpToPage(Number(e.target.value))}
              aria-label={fa ? 'پرش به صفحه' : 'Jump to page'}
            />
            <div className="book-scrubber-meta tabular">
              {fa
                ? `صفحه ${activeStart + 1}${secondPage ? `–${secondPage.index + 1}` : ''} از ${totalPages} · ${Math.round(progressRatio * 100)}%`
                : `Page ${activeStart + 1}${secondPage ? `–${secondPage.index + 1}` : ''} of ${totalPages} · ${Math.round(progressRatio * 100)}%`}
            </div>
          </div>
          <button
            type="button"
            className="book-tb-btn"
            disabled={!canNext}
            onClick={() => turnPage('next')}
          >
            {fa ? '← صفحه بعد' : 'Next →'}
          </button>
        </footer>
      )}

      {/* Selection Popover for Instant Highlight / Sticky / AI */}
      {selText && mode === 'book' && toolMode === 'read' && (
        <div className="book-sel-popover">
          {HL_COLORS.map((c) => (
            <button
              key={c.id}
              type="button"
              className="book-swatch"
              style={{ background: c.hex }}
              title={fa ? `هایلایت ${c.fa}` : `Highlight ${c.en}`}
              onClick={() => saveHighlight(selText, c.id)}
            />
          ))}
          <button
            type="button"
            className="book-mini-chip"
            onClick={() => {
              setStickyBody(`«${selText}»\n`);
              setStickyOpen(true);
              setSelText('');
            }}
          >
            <StickyNote size={13} /> {fa ? 'نوت' : 'Note'}
          </button>
          <button
            type="button"
            className="book-mini-chip"
            onClick={() => {
              openAIDock({
                contextTitle: lesson.title,
                context: selText,
                prompt: fa ? `این جمله را کامل و با مثال توضیح بده: «${selText}»` : `Explain clearly with an example: "${selText}"`,
                system: lesson.system,
                autoSend: true,
              });
              setSelText('');
            }}
          >
            <Sparkles size={13} /> AI
          </button>
          <button type="button" className="book-mini-chip" onClick={() => setSelText('')}>×</button>
        </div>
      )}
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(readerTree, document.body) : readerTree;
}
