import { MutableRefObject, useState } from 'react';
import { Ctrl } from '../galaxy/GalaxyScene';
import { SYSTEMS } from '../data/galaxy';
import { go } from '../lib/hooks';
import { useI18n } from '../i18n';
import { ChevronLeft, ChevronRight, Compass, Pause, Play } from 'lucide-react';

export function PlanetControls({
  ctrl,
  focus,
}: {
  ctrl: MutableRefObject<Ctrl>;
  focus: string | null;
}) {
  const { lang } = useI18n();
  const fa = lang === 'fa';
  const [paused, setPaused] = useState(ctrl.current.paused);
  const [speed, setSpeed] = useState(ctrl.current.speed);

  const idx = SYSTEMS.findIndex((s) => s.id === focus);

  const step = (d: number) => {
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

  return (
    <div className="celestial-dock glass" role="toolbar" aria-label="Celestial Orrery Selector">
      {/* Planetary Navigation Arrow Left */}
      <button
        type="button"
        className="dock-step-btn"
        onClick={() => step(-1)}
        title={fa ? 'سیاره قبلی' : 'Previous Planet'}
        aria-label="Previous Planet"
      >
        <ChevronRight className="w-4 h-4" />
      </button>

      {/* 8 Celestial Worlds with Dedicated Glowing Cards */}
      <div className="dock-planets-track">
        {SYSTEMS.map((s, i) => {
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
        title={fa ? 'سیاره بعدی' : 'Next Planet'}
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

