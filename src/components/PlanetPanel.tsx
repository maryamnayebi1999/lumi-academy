import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { getSystemClusters, sysById } from '../data/galaxy';
import { useStore } from '../db/db';
import { useI18n } from '../i18n';
import { go } from '../lib/hooks';
import { Stats } from '../lib/stats';
import { ArrowLeft, BookOpen, CheckCircle, ChevronLeft, Search, Sparkles } from 'lucide-react';

export function PlanetPanel({ id, stats }: { id: string; stats: Stats }) {
  const { t, lang } = useI18n();
  const fa = lang === 'fa';
  const s = sysById(id);
  const curriculum = useStore('curriculum');
  const lessons = useStore('lessons');

  const [activeCluster, setActiveCluster] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');

  const clusters = useMemo(() => (s ? getSystemClusters(s.id) : []), [s]);

  if (!s) return null;

  const ps = stats.perSystem[s.id] || { done: 0, total: 0, progress: 0 };
  const sysTopics = curriculum.filter((c: any) => c.system === s.id);
  const requestedCount = sysTopics.filter((c: any) => c.status === 'requested').length;
  const inProgCount = sysTopics.filter((c: any) => c.status === 'in_progress' || c.status === 'started').length;

  // Filter subs based on active cluster and search query
  const filteredSubs = s.subs.filter((sub) => {
    if (activeCluster !== 'all') {
      const cluster = clusters.find((c) => c.id === activeCluster);
      if (cluster && !cluster.subIds.includes(sub.id)) return false;
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchFa = sub.fa.toLowerCase().includes(q);
      const matchEn = sub.en.toLowerCase().includes(q);
      return matchFa || matchEn;
    }
    return true;
  });

  return (
    <motion.aside
      className="planet-gateway-panel glass"
      initial={{ opacity: 0, x: fa ? -40 : 40 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: fa ? -40 : 40 }}
      transition={{ duration: 0.35, ease: 'easeOut' }}
      style={{ ['--gateway-glow' as any]: s.glow }}
    >
      {/* Gateway Header with Celestial Styling */}
      <div className="gateway-header">
        <div className="gateway-title-block">
          <div className="gateway-badge-row">
            <span className="gateway-status-badge">
              <Sparkles className="w-3.5 h-3.5 inline text-amber-300 me-1" />
              {fa ? 'دروازه ورود به آکادمی' : 'Academy Gateway'}
            </span>
            <span className="gateway-count-badge">
              {s.subs.length} {fa ? 'شاخه آموزشی' : 'Disciplines'}
            </span>
          </div>
          <h2 style={{ color: s.glow }} className="gateway-title">
            {s[lang]}
          </h2>
          <p className="gateway-subtitle" dir="auto">
            {fa ? s.subtitleFa : s.subtitleEn}
          </p>
        </div>
        <button
          type="button"
          className="gateway-close-btn"
          onClick={() => go('')}
          title={fa ? 'بازگشت به نمای کهکشان' : 'Back to Galaxy'}
        >
          <ArrowLeft className="w-4 h-4" />
        </button>
      </div>

      {/* Progress & Milestone Bar */}
      <div className="gateway-stats-strip">
        <div className="gateway-stat-item">
          <span className="gateway-stat-label">{t('tab.lessons')}</span>
          <b className="gateway-stat-val tabular" dir="ltr">{ps.done} / {ps.total}</b>
        </div>
        {sysTopics.length > 0 && (
          <div className="gateway-stat-item">
            <span className="gateway-stat-label">{fa ? 'در حال مطالعه' : 'Active'}</span>
            <b className="gateway-stat-val tabular">{inProgCount}</b>
          </div>
        )}
        <div className="gateway-stat-item progress-cell">
          <span className="gateway-stat-label">{fa ? 'پیشرفت مدار' : 'Mastery'}</span>
          <div className="gateway-progress-bar">
            <div
              className="gateway-progress-fill"
              style={{
                width: `${Math.round(ps.progress * 100)}%`,
                background: `linear-gradient(90deg, ${s.colors[0]}, ${s.glow})`,
              }}
            />
          </div>
          <span className="gateway-progress-pct tabular">{Math.round(ps.progress * 100)}%</span>
        </div>
      </div>

      {s.id === 'medicine' && <div className="gateway-notice warn">{t('warnMedical')}</div>}
      {s.id === 'aesthetic' && <div className="gateway-notice warn">{t('warnAesthetic')}</div>}

      {/* Search Input for Quick Finding */}
      <div className="gateway-search-wrap">
        <Search className="gateway-search-icon" />
        <input
          type="text"
          dir="auto"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder={fa ? `جستجو در میان ${s.subs.length} سرفصل و مبحث...` : `Search across ${s.subs.length} topics...`}
          className="gateway-search-input"
        />
        {searchQuery && (
          <button
            type="button"
            className="gateway-search-clear"
            onClick={() => setSearchQuery('')}
          >
            ✕
          </button>
        )}
      </div>

      {/* Cluster Navigation Tabs for Categorized View (eliminating clutter) */}
      {clusters.length > 0 && (
        <div className="gateway-clusters-tabs" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={activeCluster === 'all'}
            className={`gateway-cluster-tab ${activeCluster === 'all' ? 'active' : ''}`}
            onClick={() => setActiveCluster('all')}
          >
            {fa ? 'همه مباحث' : 'All Topics'} ({s.subs.length})
          </button>
          {clusters.map((c) => (
            <button
              key={c.id}
              type="button"
              role="tab"
              aria-selected={activeCluster === c.id}
              className={`gateway-cluster-tab ${activeCluster === c.id ? 'active' : ''}`}
              onClick={() => setActiveCluster(c.id)}
            >
              <span className="me-1">{c.icon}</span>
              {fa ? c.fa : c.en} ({c.subIds.length})
            </button>
          ))}
        </div>
      )}

      <div className="gateway-list-head">
        <strong>{fa ? 'سرفصل‌ها و زیرمجموعه‌ها' : 'Sub-disciplines & Sections'}</strong>
        <span className="tabular">{filteredSubs.length} {fa ? 'مورد قابل مشاهده' : 'items'}</span>
      </div>

      {/* Disciplines List — Clean, Spacious 2-Column Grid */}
      <div className="gateway-disciplines-list">
        {filteredSubs.length === 0 ? (
          <div className="gateway-empty-state">
            <p className="muted">{fa ? 'موردی با این عنوان یافت نشد.' : 'No disciplines match your search.'}</p>
          </div>
        ) : (
          filteredSubs.map((sub, i) => {
            const subLessons = lessons.filter((l: any) => l.system === s.id && l.sub === sub.id);
            const subDoneCount = subLessons.filter((l: any) => l.done).length;

            return (
              <motion.button
                key={sub.id}
                type="button"
                className="gateway-sub-card"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: Math.min(i * 0.02, 0.25) }}
                onClick={() => go(`subject/${s.id}/${sub.id}`)}
              >
                <div className="sub-card-orb">
                  <BookOpen className="w-4 h-4" />
                </div>
                <div className="sub-card-details">
                  <div className="sub-card-primary">
                    <span className="sub-card-title">{sub[lang]}</span>
                    {subLessons.length > 0 && (
                      <span className="sub-card-count tabular">
                        <bdi dir="ltr">{subDoneCount}/{subLessons.length}</bdi> {fa ? 'درس' : 'lessons'}
                      </span>
                    )}
                  </div>
                  <span className="sub-card-meta">
                    {lang === 'fa' ? sub.en : sub.fa}
                  </span>
                </div>
                <div className="sub-card-action">
                  <ChevronLeft className="w-4 h-4 sub-card-chevron" />
                </div>
              </motion.button>
            );
          })
        )}
      </div>
    </motion.aside>
  );
}

