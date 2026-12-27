import { motion } from 'framer-motion';
import { ReactNode } from 'react';
import { useI18n } from '../i18n';
import { go } from '../lib/hooks';

export function ModuleWindow({ title, children, onClose }: { title: string; children: ReactNode; onClose?: () => void }) {
  const { t } = useI18n();
  return (
    <motion.section
      className="module glass"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 8 }}
      transition={{ duration: 0.18, ease: 'easeOut' }}
      role="dialog"
      aria-label={title}
    >
      <div className="module-head">
        <h1>{title}</h1>
        <button className="btn sm" onClick={onClose || (() => go(''))}>✕ {t('close')}</button>
      </div>
      <div className="module-body">{children}</div>
    </motion.section>
  );
}
