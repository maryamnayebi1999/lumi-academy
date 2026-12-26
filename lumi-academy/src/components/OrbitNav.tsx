import { NAV } from '../data/galaxy';
import { useI18n } from '../i18n';
import { go } from '../lib/hooks';

export function OrbitNav({ active }: { active: string }) {
  const { t } = useI18n();
  const n = NAV.length; const start = -18; const end = 198; // degrees, bottom arc (y-down)
  return (
    <nav className="orbit-nav" aria-label="Orbit navigation">
      <svg className="orbit-svg" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
        <ellipse cx="50" cy="44" rx="47" ry="48" className="o1" />
        <ellipse cx="50" cy="44" rx="40" ry="40" className="o2" />
      </svg>
      {NAV.map((it, i) => {
        const a = ((start + ((end - start) * i) / (n - 1)) * Math.PI) / 180; const inner = i % 2 === 1; const rx = inner ? 40 : 47, ry = inner ? 40 : 48;
        const x = 50 + rx * Math.cos(a), y = 44 + ry * Math.sin(a);
        return (
          <button key={it.id} className={'orb-item' + (active === it.id ? ' on' : '')} style={{ left: x + '%', top: y + '%', ['--hue' as any]: it.hue, animationDelay: i * 0.35 + 's' }} onClick={() => go(it.id)} aria-label={t('nav.' + it.id)} title={t('nav.' + it.id)}>
            <span className="orb-ball">{it.glyph}</span>
            <span className="orb-label">{t('nav.' + it.id)}</span>
          </button>
        );
      })}
    </nav>
  );
}
