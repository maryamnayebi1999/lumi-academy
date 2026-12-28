import { NAV } from '../data/galaxy';
import { useI18n } from '../i18n';
import { go } from '../lib/hooks';

export function OrbitNav({ active }: { active: string }) {
  const { t } = useI18n();
  // Arrange navigation orbs cleanly along outer left & right cosmic margins so the entire center stage
  // belongs exclusively to the golden astrolabe and non-overlapping 3D planets.
  const leftItems = NAV.slice(0, 5);
  const rightItems = NAV.slice(5);

  const renderOrb = (it: (typeof NAV)[number], xPct: number, yPct: number, idx: number) => (
    <button
      key={it.id}
      className={'orb-item' + (active === it.id ? ' on' : '')}
      style={{
        left: `${xPct}%`,
        top: `${yPct}%`,
        ['--hue' as any]: it.hue,
        animationDelay: `${idx * 0.32}s`,
      }}
      onClick={() => go(it.id)}
      aria-label={t('nav.' + it.id)}
      title={t('nav.' + it.id)}
    >
      <span className="orb-ball">{it.glyph}</span>
      <span className="orb-label">{t('nav.' + it.id)}</span>
    </button>
  );

  return (
    <nav className="orbit-nav" aria-label="Orbit navigation">
      <svg className="orbit-svg" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
        <ellipse cx="50" cy="48" rx="46" ry="42" className="o1" />
        <ellipse cx="50" cy="48" rx="39" ry="35" className="o2" />
      </svg>
      {leftItems.map((it, i) => {
        const y = 20 + i * 14.5;
        const x = i === 0 || i === 4 ? 7.5 : 5.2;
        return renderOrb(it, x, y, i);
      })}
      {rightItems.map((it, i) => {
        const y = 24 + i * 15.5;
        const x = i === 0 || i === rightItems.length - 1 ? 92.5 : 94.8;
        return renderOrb(it, x, y, i + leftItems.length);
      })}
    </nav>
  );
}
