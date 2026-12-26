import { motion } from 'framer-motion';
import { ReactNode } from 'react';
import { useI18n } from '../i18n';
import { go } from '../lib/hooks';

export function ModuleWindow({ title, children, onClose }: { title: string; children: ReactNode; onClose?: () => void }) {
  const { t } = useI18n();
  return (
    <motion.section className="module glass" initial={{ opacity: 0, scale: 0.92, y: 40 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.94, y: 30 }} transition={{ type: 'spring', stiffness: 160, damping: 22 }} role="dialog" aria-label={title}>
      <div className="module-head"><h1>{title}</h1><button className="btn sm" onClick={onClose || (() => go(''))}>✕ {t('close')}</button></div>
      <div className="module-body">{children}</div>
    </motion.section>
  );
}
