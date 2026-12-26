import { MutableRefObject, useState } from 'react';
import { Ctrl } from '../galaxy/GalaxyScene';
import { SYSTEMS } from '../data/galaxy';
import { go } from '../lib/hooks';
import { useI18n } from '../i18n';

export function PlanetControls({ ctrl, focus }: { ctrl: MutableRefObject<Ctrl>; focus: string | null }) {
  const { lang } = useI18n(); const [paused, setPaused] = useState(ctrl.current.paused); const [speed, setSpeed] = useState(ctrl.current.speed);
  const idx = SYSTEMS.findIndex((s) => s.id === focus);
  const step = (d: number) => { if (idx >= 0) go('planet/' + SYSTEMS[(idx + d + SYSTEMS.length) % SYSTEMS.length].id); else ctrl.current.vel += d * 1.6; };
  return (
    <div className="pctrl glass" role="group" aria-label="Planet controls">
      <button className="pc-btn" onClick={() => step(-1)} aria-label="Previous">◀</button>
      <button className="pc-btn" onClick={() => step(1)} aria-label="Next">▶</button>
      <button className="pc-btn" onClick={() => { ctrl.current.paused = !paused; setPaused(!paused); }} aria-label="Pause">{paused ? '▶︎' : '⏸'}</button>
      <button className="pc-btn" onClick={() => { const v = Math.min(4, speed * 1.6); ctrl.current.speed = v; setSpeed(v); }} aria-label="Faster">＋</button>
      <button className="pc-btn" onClick={() => { const v = Math.max(0.2, speed / 1.6); ctrl.current.speed = v; setSpeed(v); }} aria-label="Slower">－</button>
      <div className="pc-dots">{SYSTEMS.map((s) => <button key={s.id} className={'pc-dot' + (focus === s.id ? ' on' : '')} title={s[lang]} aria-label={s[lang]} style={{ background: s.glow }} onClick={() => go(focus === s.id ? '' : 'planet/' + s.id)} />)}</div>
    </div>
  );
}
