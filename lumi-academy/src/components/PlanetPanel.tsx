import { motion } from 'framer-motion';
import { sysById } from '../data/galaxy';
import { useI18n } from '../i18n';
import { go } from '../lib/hooks';
import { Stats } from '../lib/stats';

export function PlanetPanel({ id, stats }: { id: string; stats: Stats }) {
  const { t, lang } = useI18n(); const s = sysById(id); if (!s) return null; const ps = stats.perSystem[id];
  return (
    <motion.aside className="planet-panel glass" initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 30 }} transition={{ duration: 0.5 }}>
      <div className="pp-head">
        <h2 style={{ color: s.glow }}>{s[lang]}</h2>
        <button className="btn sm" onClick={() => go('')}>← {t('back')}</button>
      </div>
      <div className="muted">{t('tab.lessons')}: {ps.done}/{ps.total} · <span className="bar inline"><i style={{ width: ps.progress * 100 + '%' }} /></span></div>
      {(id === 'medicine') && <div className="warn sm">{t('warnMedical')}</div>}
      {(id === 'aesthetic') && <div className="warn sm">{t('warnAesthetic')}</div>}
      <div className="sub-grid">
        {s.subs.map((x, i) => (
          <motion.button key={x.id} className="sub-chip" initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.15 + i * 0.03 }} onClick={() => go(`subject/${s.id}/${x.id}`)} style={{ ['--hue' as any]: s.glow }}>
            <span className="dot" />{x[lang]}
          </motion.button>))}
      </div>
    </motion.aside>
  );
}
