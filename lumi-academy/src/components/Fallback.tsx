import { SYSTEMS } from '../data/galaxy';
import { useI18n } from '../i18n';
import { go } from '../lib/hooks';

export function FallbackGalaxy({ onSelect }: { onSelect: (id: string) => void }) {
  const { t, lang } = useI18n();
  return (
    <div className="fallback">
      <div className="warn sm">{t('noWebGL')}</div>
      <div className="fb-core" />
      <div className="fb-grid">{SYSTEMS.map((s, i) => (
        <button key={s.id} className="fb-planet" style={{ ['--c1' as any]: s.colors[1], ['--c2' as any]: s.colors[0], animationDelay: i * 0.4 + 's' }} onClick={() => { onSelect(s.id); go('planet/' + s.id); }}><span>{s[lang]}</span></button>))}
      </div>
    </div>
  );
}
