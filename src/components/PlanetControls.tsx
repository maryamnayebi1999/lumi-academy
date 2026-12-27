import { MutableRefObject, useEffect, useRef, useState } from 'react';
import { Ctrl } from '../galaxy/GalaxyScene';
import { SYSTEMS } from '../data/galaxy';
import { go } from '../lib/hooks';
import { useI18n } from '../i18n';
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Compass,
  Move,
  Pause,
  Play,
  RotateCcw,
} from 'lucide-react';

interface DockPos {
  x: number;
  y: number;
}

function loadDockPos(): DockPos {
  try {
    const raw = localStorage.getItem('lumi.dock.pos');
    if (raw) {
      const p = JSON.parse(raw);
      if (typeof p?.x === 'number' && typeof p?.y === 'number') return p;
    }
  } catch {
    /* ignore */
  }
  return { x: 0, y: 0 };
}

export function PlanetControls({
  ctrl,
  focus,
  explore = false,
  onExitExplore,
}: {
  ctrl: MutableRefObject<Ctrl>;
  focus: string | null;
  explore?: boolean;
  onExitExplore?: () => void;
}) {
  const { lang } = useI18n();
  const fa = lang === 'fa';
  const [paused, setPaused] = useState(ctrl.current.paused);
  const [speed, setSpeed] = useState(ctrl.current.speed);
  const [minimized, setMinimized] = useState<boolean>(() => {
    try {
      return localStorage.getItem('lumi.dock.min') === '1';
    } catch {
      return false;
    }
  });
  const [pos, setPos] = useState<DockPos>(loadDockPos);
  const [dragging, setDragging] = useState(false);
  const dragOrigin = useRef<{ startX: number; startY: number; baseX: number; baseY: number } | null>(null);
  const dockRef = useRef<HTMLDivElement>(null);

  const idx = SYSTEMS.findIndex((s) => s.id === focus);

  useEffect(() => {
    try {
      localStorage.setItem('lumi.dock.min', minimized ? '1' : '0');
    } catch {
      /* ignore */
    }
  }, [minimized]);

  useEffect(() => {
    if (!dragging) return;
    const onMove = (e: PointerEvent) => {
      const o = dragOrigin.current;
      if (!o) return;
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const maxX = Math.max(80, vw * 0.42);
      const minY = -Math.max(80, vh - 150);
      const nextX = Math.max(-maxX, Math.min(maxX, o.baseX + (e.clientX - o.startX)));
      const nextY = Math.max(minY, Math.min(12, o.baseY + (e.clientY - o.startY)));
      setPos({ x: Math.round(nextX), y: Math.round(nextY) });
    };
    const onUp = () => {
      setDragging(false);
      dragOrigin.current = null;
      setPos((latest) => {
        try {
          localStorage.setItem('lumi.dock.pos', JSON.stringify(latest));
        } catch {
          /* ignore */
        }
        return latest;
      });
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };
  }, [dragging]);

  const startDrag = (e: React.PointerEvent) => {
    e.preventDefault();
    dragOrigin.current = { startX: e.clientX, startY: e.clientY, baseX: pos.x, baseY: pos.y };
    setDragging(true);
  };

  const resetPos = () => {
    const zero = { x: 0, y: 0 };
    setPos(zero);
    try {
      localStorage.setItem('lumi.dock.pos', JSON.stringify(zero));
    } catch {
      /* ignore */
    }
  };

  const step = (d: number) => {
    if (explore && !focus) {
      ctrl.current.vel = d * 1.45;
      return;
    }
    if (idx >= 0) {
      const nextIdx = (idx + d + SYSTEMS.length) % SYSTEMS.length;
      go('planet/' + SYSTEMS[nextIdx].id);
    } else {
      const nextIdx = d > 0 ? 0 : SYSTEMS.length - 1;
      go('planet/' + SYSTEMS[nextIdx].id);
    }
  };

  const togglePause = () => {
    ctrl.current.paused = !paused;
    setPaused(!paused);
  };

  const adjustSpeed = (factor: number) => {
    const v = Math.max(0.2, Math.min(3.5, speed * factor));
    ctrl.current.speed = v;
    setSpeed(v);
  };

  const dockStyle = {
    transform: `translate3d(${pos.x}px, ${pos.y}px, 0)`,
  };

  if (minimized) {
    return (
      <div
        ref={dockRef}
        className={`celestial-dock celestial-dock-min glass ${dragging ? 'dragging' : ''}`}
        style={dockStyle}
        role="toolbar"
        aria-label="Celestial Orrery Controls"
      >
        <button
          type="button"
          className="dock-tool-btn dock-drag-handle"
          onPointerDown={startDrag}
          title={fa ? 'کشیدن و جابه‌جایی منو' : 'Drag to move'}
          aria-label={fa ? 'جابه‌جایی منو' : 'Move dock'}
        >
          <Move className="w-3.5 h-3.5" />
        </button>

        {explore && !focus && (
          <>
            <button type="button" className="dock-step-btn sm" onClick={() => step(-1)} title={fa ? 'چرخش' : 'Spin'}>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
            <button type="button" className="dock-step-btn sm" onClick={() => step(1)} title={fa ? 'چرخش' : 'Spin'}>
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            {onExitExplore && (
              <button type="button" className="dock-tool-btn overview" onClick={onExitExplore}>
                <span className="dock-tool-label">{fa ? 'نمای اصلی' : 'Exit'}</span>
              </button>
            )}
          </>
        )}

        <button
          type="button"
          className="dock-tool-btn"
          onClick={togglePause}
          title={paused ? (fa ? 'ادامه چرخش' : 'Resume') : fa ? 'توقف مدارها' : 'Pause'}
        >
          {paused ? <Play className="w-3.5 h-3.5 text-amber-300" /> : <Pause className="w-3.5 h-3.5" />}
        </button>

        <div className="dock-speed-pills">
          <button type="button" className="dock-speed-btn" onClick={() => adjustSpeed(0.7)}>－</button>
          <span className="dock-speed-val">{speed.toFixed(1)}x</span>
          <button type="button" className="dock-speed-btn" onClick={() => adjustSpeed(1.4)}>＋</button>
        </div>

        {(pos.x !== 0 || pos.y !== 0) && (
          <button type="button" className="dock-tool-btn" onClick={resetPos} title={fa ? 'بازگشت به جای اول' : 'Reset position'}>
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        )}

        <button
          type="button"
          className="dock-tool-btn overview"
          onClick={() => setMinimized(false)}
          title={fa ? 'بازکردن فهرست سیارات' : 'Expand planets'}
        >
          <ChevronUp className="w-3.5 h-3.5" />
          <span className="dock-tool-label">{fa ? 'سیارات' : 'Planets'}</span>
        </button>
      </div>
    );
  }

  return (
    <div
      ref={dockRef}
      className={`celestial-dock glass ${dragging ? 'dragging' : ''}`}
      style={dockStyle}
      role="toolbar"
      aria-label="Celestial Orrery Selector"
      onPointerDown={startDrag}
      title={fa ? 'برای جابه‌جایی منو بکشید یا برای جمع‌کردن کلیک کنید' : 'Drag to move or click to minimize'}
    >
      <div className="dock-lead-actions">
        <button
          type="button"
          className="dock-tool-btn dock-drag-handle"
          onClick={(e) => {
            e.stopPropagation();
            setMinimized(true);
          }}
          title={fa ? 'کوچیک کردن منو' : 'Minimize dock'}
          aria-label={fa ? 'کوچیک کردن منو' : 'Minimize dock'}
        >
          <ChevronDown className="w-3.5 h-3.5" />
        </button>
        {(pos.x !== 0 || pos.y !== 0) && (
          <button
            type="button"
            className="dock-tool-btn"
            onClick={(e) => {
              e.stopPropagation();
              resetPos();
            }}
            title={fa ? 'بازگشت به جای اول' : 'Reset position'}
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Planetary Navigation Arrow Left */}
      <button
        type="button"
        className="dock-step-btn"
        onClick={() => step(-1)}
        title={fa ? 'سیاره قبلی / چرخش' : 'Previous / Spin'}
        aria-label="Previous Planet"
      >
        <ChevronRight className="w-4 h-4" />
      </button>

      {/* 8 Celestial Worlds with Dedicated Glowing Cards */}
      <div className="dock-planets-track">
        {SYSTEMS.map((s) => {
          const isFocused = focus === s.id;
          const label = fa ? s.fa : s.en;
          const subCountText = fa ? `${s.subs.length} شاخه` : `${s.subs.length} fields`;

          return (
            <button
              key={s.id}
              type="button"
              className={`dock-planet-card ${isFocused ? 'active' : ''}`}
              onClick={() => go(isFocused ? '' : 'planet/' + s.id)}
              style={
                {
                  '--p-glow': s.glow,
                  '--p-c1': s.colors[1],
                  '--p-c2': s.colors[0],
                } as any
              }
              title={`${label} (${subCountText})`}
            >
              <div className="dock-planet-orb">
                <div className="dock-planet-sphere" />
                {s.ring && <div className="dock-planet-ring" />}
              </div>
              <div className="dock-planet-info">
                <span className="dock-planet-name">{label}</span>
                <span className="dock-planet-subs">{subCountText}</span>
              </div>
              {isFocused && <div className="dock-planet-pip" />}
            </button>
          );
        })}
      </div>

      {/* Planetary Navigation Arrow Right */}
      <button
        type="button"
        className="dock-step-btn"
        onClick={() => step(1)}
        title={fa ? 'سیاره بعدی / چرخش' : 'Next / Spin'}
        aria-label="Next Planet"
      >
        <ChevronLeft className="w-4 h-4" />
      </button>

      {/* Global Celestial Tools: Orbit Pause, Reset Overview, Speed */}
      <div className="dock-tools-cluster">
        {focus && (
          <button
            type="button"
            className="dock-tool-btn overview"
            onClick={() => go('')}
            title={fa ? 'نمای کل کهکشان' : 'Full Galaxy View'}
          >
            <Compass className="w-3.5 h-3.5" />
            <span className="dock-tool-label">{fa ? 'کل کهکشان' : 'Galaxy'}</span>
          </button>
        )}

        {explore && !focus && onExitExplore && (
          <button
            type="button"
            className="dock-tool-btn overview"
            onClick={onExitExplore}
            title={fa ? 'خروج از نمای بزرگ‌نمایی' : 'Exit Explore View'}
          >
            <span className="dock-tool-label">{fa ? 'بستن ✕' : 'Exit ✕'}</span>
          </button>
        )}

        <button
          type="button"
          className="dock-tool-btn"
          onClick={togglePause}
          title={paused ? (fa ? 'ادامه چرخش مدارها' : 'Resume Orbits') : fa ? 'توقف موقت مدارها' : 'Pause Orbits'}
        >
          {paused ? <Play className="w-3.5 h-3.5 text-amber-300" /> : <Pause className="w-3.5 h-3.5" />}
        </button>

        <div className="dock-speed-pills">
          <button
            type="button"
            className="dock-speed-btn"
            onClick={() => adjustSpeed(0.7)}
            title={fa ? 'کاهش سرعت چرخش' : 'Slower'}
          >
            －
          </button>
          <span className="dock-speed-val">{speed.toFixed(1)}x</span>
          <button
            type="button"
            className="dock-speed-btn"
            onClick={() => adjustSpeed(1.4)}
            title={fa ? 'افزایش سرعت چرخش' : 'Faster'}
          >
            ＋
          </button>
        </div>
      </div>
    </div>
  );
}

