import { useMemo, useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { getSystemClusters, normalizeSystemId, SubCluster, sysById } from '../data/galaxy';
import { useStore } from '../db/db';
import { useI18n } from '../i18n';
import { go } from '../lib/hooks';
import { Stats } from '../lib/stats';
import {
  ArrowLeft,
  BookOpen,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Compass,
  Layers,
  Search,
  Sparkles,
} from 'lucide-react';

export function PlanetPanel({ id, stats }: { id: string; stats: Stats }) {
  const { lang } = useI18n();
  const fa = lang === 'fa';
  const s = sysById(id);
  const curriculum = useStore('curriculum');
  const lessons = useStore('lessons');

  // Screen responsiveness detection
  const [isMobile, setIsMobile] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth <= 860 : false
  );

  useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth <= 860);
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Desktop collapsible drawer state
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(true);

  // Mobile view switcher: 'menu' (Categories/Stats) or 'tree' (Longitudinal Axis)
  const [mobileTab, setMobileTab] = useState<'menu' | 'tree'>('menu');

  // Filtering states
  const [activeCluster, setActiveCluster] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Resolve clusters (predefined or dynamically structured groups)
  const clusters: SubCluster[] = useMemo(() => {
    if (!s) return [];
    const predefined = getSystemClusters(s.id);
    if (predefined && predefined.length > 0) return predefined;

    const chunkSize = Math.max(2, Math.ceil(s.subs.length / 3));
    const generated: SubCluster[] = [];
    for (let i = 0; i < s.subs.length; i += chunkSize) {
      const chunk = s.subs.slice(i, i + chunkSize);
      const clusterIdx = Math.floor(i / chunkSize) + 1;
      generated.push({
        id: `${s.id}-c${clusterIdx}`,
        fa: `سرفصل‌های بخش ${clusterIdx}: ${chunk[0]?.fa || ''}`,
        en: `Core Module ${clusterIdx}: ${chunk[0]?.en || ''}`,
        icon: clusterIdx === 1 ? '✦' : clusterIdx === 2 ? '◈' : '❖',
        subIds: chunk.map((c) => c.id),
      });
    }
    return generated;
  }, [s]);

  // Clusters with their corresponding filtered subtopics
  const clustersWithSubs = useMemo(() => {
    if (!s) return [];
    const q = searchQuery.trim().toLowerCase();

    return clusters
      .filter((cluster) => activeCluster === 'all' || cluster.id === activeCluster)
      .map((cluster) => {
        const clusterSubs = s.subs.filter((sub) => {
          if (!cluster.subIds.includes(sub.id)) return false;
          if (q) {
            return sub.fa.toLowerCase().includes(q) || sub.en.toLowerCase().includes(q);
          }
          return true;
        });
        return {
          ...cluster,
          subs: clusterSubs,
        };
      })
      .filter((cluster) => cluster.subs.length > 0);
  }, [clusters, s, activeCluster, searchQuery]);

  if (!s) return null;

  const ps = stats.perSystem[s.id] || { done: 0, total: 0, progress: 0 };
  const sysTopics = curriculum.filter((c: any) => c.system === s.id);
  const inProgCount = sysTopics.filter(
    (c: any) => c.status === 'in_progress' || c.status === 'started'
  ).length;

  const totalVisibleSubs = clustersWithSubs.reduce((acc, c) => acc + c.subs.length, 0);

  // Toggle cluster accordion open/closed
  const handleClusterClick = (clusterId: string) => {
    if (activeCluster === clusterId) {
      // If already active, toggle back to 'all'
      setActiveCluster('all');
    } else {
      setActiveCluster(clusterId);
    }
  };

  // Helper to open a specific subtopic
  const handleOpenSubtopic = (subId: string) => {
    go(`subject/${s.id}/${subId}`);
  };

  return (
    <motion.aside
      className="planet-gateway-panel glass"
      initial={{ opacity: 0, scale: 0.96 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.96 }}
      transition={{ duration: 0.32, ease: 'easeOut' }}
      style={{ ['--gateway-glow' as any]: s.glow }}
    >
      {/* Top Mobile View Segmented Switcher (Visible on Mobile <= 860px) */}
      {isMobile && (
        <div className="gateway-mobile-tab-bar" dir="rtl">
          <button
            type="button"
            className={`mobile-tab-btn ${mobileTab === 'menu' ? 'active' : ''}`}
            onClick={() => setMobileTab('menu')}
          >
            <Layers className="w-4 h-4" />
            <span>{fa ? 'دسته‌بندی‌ها و اطلاعات' : 'Categories & Info'}</span>
            <span className="mobile-tab-pill">{clusters.length}</span>
          </button>
          <button
            type="button"
            className={`mobile-tab-btn ${mobileTab === 'tree' ? 'active' : ''}`}
            onClick={() => setMobileTab('tree')}
          >
            <Compass className="w-4 h-4" />
            <span>{fa ? 'محور طولی سرفصل‌ها' : 'Longitudinal Spine'}</span>
            <span className="mobile-tab-pill">{totalVisibleSubs}</span>
          </button>
        </div>
      )}

      <div className={`gateway-split-layout ${isMobile ? 'mobile-mode' : ''}`}>
        {/* ===================================================================
            LEFT SIDE (سمت چپ پنل):
            Longitudinal Axis Connected Tree of Category Clusters & Subtopics
            =================================================================== */}
        {(!isMobile || mobileTab === 'tree') && (
          <section className="gateway-left-tree-column" dir="rtl">
            {/* Header of the Longitudinal Axis */}
            <div className="longitudinal-tree-header">
              <div className="tree-header-info">
                <div className="tree-header-badge">
                  <Compass className="w-3.5 h-3.5 inline text-amber-300 me-1" />
                  <span>{fa ? 'محور طولی یادگیری و سرفصل‌ها' : 'Longitudinal Learning Axis'}</span>
                </div>
                <h3 className="tree-header-title">
                  {fa ? `سرفصل‌ها و مباحث تخصصی ${s.fa}` : `${s.en} Sub-disciplines`}
                </h3>
                <p className="tree-header-sub">
                  {fa
                    ? `تمام سربرگ‌ها، زیرمجموعه‌ها و سرفصل‌ها روی این محور پیوسته به یکدیگر متصل شده‌اند (${totalVisibleSubs} شاخه فعال).`
                    : `All modules and chapters are linked seamlessly along this continuous longitudinal spine.`}
                </p>
              </div>

              <div className="tree-header-actions">
                {activeCluster !== 'all' && (
                  <button
                    type="button"
                    className="chip on"
                    onClick={() => setActiveCluster('all')}
                    title={fa ? 'مشاهده همه سرفصل‌ها' : 'Show all'}
                  >
                    ✕ {fa ? 'نمایش همه شاخه‌ها' : 'Reset Filter'}
                  </button>
                )}
                {isMobile && (
                  <button
                    type="button"
                    className="gateway-close-btn"
                    onClick={() => go('')}
                    title={fa ? 'خروج به نمای کهکشان' : 'Exit to Galaxy'}
                  >
                    <ArrowLeft className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>

            {/* Connected Longitudinal Axis Container */}
            <div className="longitudinal-scroll-viewport">
              {clustersWithSubs.length === 0 ? (
                <div className="gateway-empty-state">
                  <p className="muted">
                    {fa ? 'هیچ مبحثی مطابق با جستجوی شما یافت نشد.' : 'No topics match your search.'}
                  </p>
                  <button
                    type="button"
                    className="btn sm"
                    onClick={() => {
                      setSearchQuery('');
                      setActiveCluster('all');
                    }}
                  >
                    {fa ? 'پاک کردن جستجو' : 'Clear Search'}
                  </button>
                </div>
              ) : (
                <div className="longitudinal-axis-canvas">
                  {/* Continuous Vertical Glowing Spine Line */}
                  <div className="longitudinal-spine-beam" />

                  {/* Clusters & Connected Subtopics along the Spine */}
                  {clustersWithSubs.map((cluster, cIdx) => (
                    <div key={cluster.id} className="axis-cluster-block">
                      {/* Category Header Milestone Node on the Axis */}
                      <div className="axis-cluster-milestone">
                        <div className="axis-milestone-orb" style={{ borderColor: s.glow }}>
                          <span className="milestone-icon">{cluster.icon}</span>
                        </div>
                        <div className="axis-milestone-card">
                          <div className="axis-milestone-meta">
                            <span className="milestone-badge">
                              {fa ? `سربرگ تخصصی ${cIdx + 1}` : `Chapter ${cIdx + 1}`}
                            </span>
                            <span className="milestone-count tabular">
                              {cluster.subs.length} {fa ? 'زیرمجموعه' : 'topics'}
                            </span>
                          </div>
                          <h4 className="axis-milestone-title">{cluster[lang]}</h4>
                          <span className="axis-milestone-en">
                            {lang === 'fa' ? cluster.en : cluster.fa}
                          </span>
                        </div>
                      </div>

                      {/* Connected Subtopics branching from this Axis Milestone */}
                      <div className="axis-subtopics-branch-list">
                        {cluster.subs.map((sub) => {
                          const subLessons = lessons.filter(
                            (l: any) => normalizeSystemId(l.system) === s.id && l.sub === sub.id
                          );
                          const subDoneCount = subLessons.filter((l: any) => l.done).length;

                          return (
                            <div key={sub.id} className="axis-subtopic-row">
                              {/* Physical connecting horizontal stem from spine to card */}
                              <div className="axis-stem-connector">
                                <span className="axis-node-pip" style={{ background: s.glow }} />
                                <span className="axis-stem-line" />
                              </div>

                              {/* Subtopic / Chapter Card */}
                              <motion.button
                                type="button"
                                className="axis-sub-card"
                                whileHover={{ x: -4 }}
                                transition={{ duration: 0.15 }}
                                onClick={() => handleOpenSubtopic(sub.id)}
                              >
                                <div className="sub-card-orb">
                                  <BookOpen className="w-4 h-4 text-amber-300" />
                                </div>
                                <div className="sub-card-details">
                                  <div className="sub-card-primary">
                                    <span className="sub-card-title">{sub[lang]}</span>
                                    {subLessons.length > 0 && (
                                      <span className="sub-card-count tabular">
                                        <bdi dir="ltr">{subDoneCount}/{subLessons.length}</bdi>{' '}
                                        {fa ? 'درس' : 'lessons'}
                                      </span>
                                    )}
                                  </div>
                                  <span className="sub-card-meta">
                                    {lang === 'fa' ? sub.en : sub.fa}
                                  </span>
                                </div>
                                <div className="sub-card-action">
                                  <span className="open-pill-label">{fa ? 'ورود' : 'Open'}</span>
                                  <ChevronLeft className="w-4 h-4 sub-card-chevron" />
                                </div>
                              </motion.button>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>
        )}

        {/* ===================================================================
            RIGHT SIDE (سمت راست پنل):
            Animated, Collapsible, Clean Sidebar Menu (Header, Stats, Search, Tabs)
            With Direct-Open Accordions for each Chapter & Subtopics
            =================================================================== */}
        {(!isMobile || mobileTab === 'menu') && (
          <AnimatePresence initial={false} mode="wait">
            {sidebarOpen || isMobile ? (
              <motion.aside
                key="sidebar-expanded"
                className={`gateway-right-menu-column ${isMobile ? 'full-mobile' : ''}`}
                initial={isMobile ? { opacity: 0 } : { width: 0, opacity: 0 }}
                animate={isMobile ? { opacity: 1 } : { width: 340, opacity: 1 }}
                exit={isMobile ? { opacity: 0 } : { width: 0, opacity: 0 }}
                transition={{ duration: 0.28, ease: 'easeInOut' }}
                dir="rtl"
              >
                <div className="right-menu-scrollable">
                  {/* Top Control Bar with Close and Minimize actions */}
                  <div className="right-menu-top-bar">
                    {!isMobile && (
                      <button
                        type="button"
                        className="menu-action-btn"
                        onClick={() => setSidebarOpen(false)}
                        title={fa ? 'جمع کردن منو به سمت راست' : 'Collapse menu'}
                        aria-label={fa ? 'جمع کردن منو' : 'Collapse menu'}
                      >
                        <ChevronRight className="w-4 h-4" />
                        <span className="text-xs">{fa ? 'جمع کردن' : 'Collapse'}</span>
                      </button>
                    )}

                    {isMobile && (
                      <button
                        type="button"
                        className="menu-action-btn"
                        onClick={() => setMobileTab('tree')}
                        title={fa ? 'مشاهده روی محور طولی پیوسته' : 'View Spine Tree'}
                      >
                        <Compass className="w-3.5 h-3.5 text-amber-300" />
                        <span className="text-xs">{fa ? 'نمای محور طولی' : 'Spine View'}</span>
                      </button>
                    )}

                    <button
                      type="button"
                      className="gateway-close-btn"
                      onClick={() => go('')}
                      title={fa ? 'خروج به نمای کهکشان' : 'Exit to Galaxy'}
                    >
                      <ArrowLeft className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Planet Identity Card */}
                  <div className="right-planet-card">
                    <div className="planet-kicker-row">
                      <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                      <span>{fa ? 'دروازه ورود به آکادمی' : 'Academy Gateway'}</span>
                    </div>
                    <h2 className="right-planet-title" style={{ color: s.glow }}>
                      {s[lang]}
                    </h2>
                    <p className="right-planet-subtitle" dir="auto">
                      {fa ? s.subtitleFa : s.subtitleEn}
                    </p>
                  </div>

                  {/* Statistics & Progress Gauge Card */}
                  <div className="right-stats-card">
                    <div className="stats-card-head">
                      <span className="stats-label">{fa ? 'آمار و تسلط مدار' : 'Academy Mastery'}</span>
                      <b className="stats-pct tabular" style={{ color: s.glow }}>
                        {Math.round(ps.progress * 100)}%
                      </b>
                    </div>
                    <div className="gateway-progress-bar">
                      <div
                        className="gateway-progress-fill"
                        style={{
                          width: `${Math.round(ps.progress * 100)}%`,
                          background: `linear-gradient(90deg, ${s.colors[0]}, ${s.glow})`,
                        }}
                      />
                    </div>
                    <div className="stats-metric-grid">
                      <div className="metric-box">
                        <small>{fa ? 'درس‌های کامل' : 'Done'}</small>
                        <b className="tabular" dir="ltr">{ps.done} / {ps.total}</b>
                      </div>
                      <div className="metric-box">
                        <small>{fa ? 'در حال مطالعه' : 'Active'}</small>
                        <b className="tabular">{inProgCount}</b>
                      </div>
                      <div className="metric-box">
                        <small>{fa ? 'کل زیرمجموعه‌ها' : 'Total Subs'}</small>
                        <b className="tabular">{s.subs.length}</b>
                      </div>
                    </div>
                  </div>

                  {/* Real-Time Search Box */}
                  <div className="right-search-section">
                    <div className="gateway-search-wrap">
                      <Search className="gateway-search-icon" />
                      <input
                        type="text"
                        dir="auto"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder={fa ? `جستجو در میان ${s.subs.length} سرفصل...` : `Search topics...`}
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
                  </div>

                  {/* Category Clusters / Tabs (سربرگ‌های دسته‌بندی محور طولی با قابلیت باز شدن سرفصل‌ها) */}
                  <div className="right-clusters-section">
                    <div className="clusters-section-header">
                      <Layers className="w-3.5 h-3.5 text-amber-300" />
                      <span>{fa ? 'سربرگ‌های دسته‌بندی محور طولی' : 'Category Clusters'}</span>
                      <span className="clusters-hint-badge">
                        {fa ? 'برای باز شدن سرفصل‌ها لمس کنید' : 'Tap to expand topics'}
                      </span>
                    </div>

                    <div className="clusters-vertical-list" role="tablist">
                      {/* All topics button */}
                      <div className="cluster-accordion-wrapper">
                        <button
                          type="button"
                          role="tab"
                          aria-selected={activeCluster === 'all'}
                          className={`cluster-filter-btn ${activeCluster === 'all' ? 'active' : ''}`}
                          onClick={() => handleClusterClick('all')}
                        >
                          <span className="filter-btn-orb">✦</span>
                          <div className="filter-btn-text">
                            <span className="filter-btn-title">
                              {fa ? 'همه سرفصل‌ها و شاخه‌ها' : 'All Disciplines'}
                            </span>
                            <span className="filter-btn-sub">
                              {fa ? 'مشاهده کلیه مباحث در محور طولی' : 'View all topics on spine'}
                            </span>
                          </div>
                          <span className="filter-btn-count tabular">{s.subs.length}</span>
                          <span className="filter-btn-arrow">
                            {activeCluster === 'all' ? (
                              <ChevronUp className="w-4 h-4 text-amber-300" />
                            ) : (
                              <ChevronDown className="w-4 h-4" />
                            )}
                          </span>
                        </button>

                        {/* Expandable subtopics accordion for 'all' */}
                        <AnimatePresence>
                          {activeCluster === 'all' && (
                            <motion.div
                              initial={{ height: 0, opacity: 0 }}
                              animate={{ height: 'auto', opacity: 1 }}
                              exit={{ height: 0, opacity: 0 }}
                              transition={{ duration: 0.22, ease: 'easeInOut' }}
                              className="cluster-accordion-content"
                            >
                              <div className="cluster-accordion-subtopics">
                                {s.subs.map((sub) => {
                                  const subLessons = lessons.filter(
                                    (l: any) => normalizeSystemId(l.system) === s.id && l.sub === sub.id
                                  );
                                  const subDoneCount = subLessons.filter((l: any) => l.done).length;

                                  return (
                                    <div
                                      key={sub.id}
                                      className="accordion-subtopic-row"
                                      onClick={() => handleOpenSubtopic(sub.id)}
                                      role="button"
                                      tabIndex={0}
                                    >
                                      <div className="accordion-subtopic-lead">
                                        <BookOpen className="w-3.5 h-3.5 text-amber-300 flex-shrink-0" />
                                        <div className="accordion-subtopic-text">
                                          <span className="accordion-subtopic-title">{sub[lang]}</span>
                                          <span className="accordion-subtopic-en">
                                            {lang === 'fa' ? sub.en : sub.fa}
                                          </span>
                                        </div>
                                      </div>
                                      <div className="accordion-subtopic-actions">
                                        {subLessons.length > 0 && (
                                          <span className="accordion-subtopic-badge tabular">
                                            <bdi dir="ltr">{subDoneCount}/{subLessons.length}</bdi>{' '}
                                            {fa ? 'درس' : 'les.'}
                                          </span>
                                        )}
                                        <span className="accordion-subtopic-open-btn">
                                          {fa ? 'ورود' : 'Open'}
                                          <ChevronLeft className="w-3.5 h-3.5 inline ms-0.5" />
                                        </span>
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>

                      {/* Cluster buttons with expandable accordions */}
                      {clusters.map((c) => {
                        const isOpen = activeCluster === c.id;
                        const clusterSubs = s.subs.filter((sub) => c.subIds.includes(sub.id));

                        return (
                          <div key={c.id} className="cluster-accordion-wrapper">
                            <button
                              type="button"
                              role="tab"
                              aria-selected={isOpen}
                              className={`cluster-filter-btn ${isOpen ? 'active' : ''}`}
                              onClick={() => handleClusterClick(c.id)}
                            >
                              <span className="filter-btn-orb">{c.icon}</span>
                              <div className="filter-btn-text">
                                <span className="filter-btn-title">{c[lang]}</span>
                                <span className="filter-btn-sub">{lang === 'fa' ? c.en : c.fa}</span>
                              </div>
                              <span className="filter-btn-count tabular">{c.subIds.length}</span>
                              <span className="filter-btn-arrow">
                                {isOpen ? (
                                  <ChevronUp className="w-4 h-4 text-amber-300" />
                                ) : (
                                  <ChevronDown className="w-4 h-4" />
                                )}
                              </span>
                            </button>

                            {/* Expandable subtopics accordion */}
                            <AnimatePresence>
                              {isOpen && (
                                <motion.div
                                  initial={{ height: 0, opacity: 0 }}
                                  animate={{ height: 'auto', opacity: 1 }}
                                  exit={{ height: 0, opacity: 0 }}
                                  transition={{ duration: 0.22, ease: 'easeInOut' }}
                                  className="cluster-accordion-content"
                                >
                                  <div className="cluster-accordion-subtopics">
                                    {clusterSubs.map((sub) => {
                                      const subLessons = lessons.filter(
                                        (l: any) => normalizeSystemId(l.system) === s.id && l.sub === sub.id
                                      );
                                      const subDoneCount = subLessons.filter((l: any) => l.done).length;

                                      return (
                                        <div
                                          key={sub.id}
                                          className="accordion-subtopic-row"
                                          onClick={() => handleOpenSubtopic(sub.id)}
                                          role="button"
                                          tabIndex={0}
                                        >
                                          <div className="accordion-subtopic-lead">
                                            <span
                                              className="accordion-subtopic-bullet"
                                              style={{ background: s.glow }}
                                            />
                                            <div className="accordion-subtopic-text">
                                              <span className="accordion-subtopic-title">{sub[lang]}</span>
                                              <span className="accordion-subtopic-en">
                                                {lang === 'fa' ? sub.en : sub.fa}
                                              </span>
                                            </div>
                                          </div>
                                          <div className="accordion-subtopic-actions">
                                            {subLessons.length > 0 && (
                                              <span className="accordion-subtopic-badge tabular">
                                                <bdi dir="ltr">{subDoneCount}/{subLessons.length}</bdi>{' '}
                                                {fa ? 'درس' : 'les.'}
                                              </span>
                                            )}
                                            <span className="accordion-subtopic-open-btn">
                                              {fa ? 'ورود' : 'Open'}
                                              <ChevronLeft className="w-3.5 h-3.5 inline ms-0.5" />
                                            </span>
                                          </div>
                                        </div>
                                      );
                                    })}
                                  </div>

                                  {/* Quick shortcut to switch to longitudinal axis view */}
                                  <div className="cluster-accordion-footer">
                                    <button
                                      type="button"
                                      className="cluster-view-axis-link"
                                      onClick={() => {
                                        if (isMobile) {
                                          setMobileTab('tree');
                                        }
                                      }}
                                    >
                                      <Compass className="w-3.5 h-3.5 text-amber-300" />
                                      <span>
                                        {fa
                                          ? 'مشاهده این سربرگ روی محور طولی پیوسته'
                                          : 'View this chapter on continuous spine'}
                                      </span>
                                      <ArrowLeft className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                </motion.div>
                              )}
                            </AnimatePresence>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </motion.aside>
            ) : (
              <motion.aside
                key="sidebar-collapsed"
                className="gateway-right-rail-collapsed"
                initial={{ width: 0, opacity: 0 }}
                animate={{ width: 62, opacity: 1 }}
                exit={{ width: 0, opacity: 0 }}
                transition={{ duration: 0.22, ease: 'easeInOut' }}
                dir="rtl"
              >
                <button
                  type="button"
                  className="rail-toggle-btn"
                  onClick={() => setSidebarOpen(true)}
                  title={fa ? 'باز کردن منوی تنظیمات و آمار' : 'Open Sidebar'}
                  aria-label={fa ? 'باز کردن منو' : 'Open Sidebar'}
                >
                  <ChevronLeft className="w-5 h-5 text-amber-300" />
                </button>

                <div className="rail-planet-badge" style={{ borderColor: s.glow }}>
                  <span className="rail-planet-dot" style={{ background: s.glow }} />
                </div>

                <div className="rail-stat-badge">
                  <span className="rail-stat-num tabular">{Math.round(ps.progress * 100)}%</span>
                </div>

                <button
                  type="button"
                  className="rail-icon-btn"
                  onClick={() => setSidebarOpen(true)}
                  title={fa ? 'جستجو و دسته‌بندی‌ها' : 'Search & Categories'}
                >
                  <Search className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  className="rail-icon-btn"
                  onClick={() => go('')}
                  title={fa ? 'بازگشت به کهکشان' : 'Back to Galaxy'}
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>
              </motion.aside>
            )}
          </AnimatePresence>
        )}
      </div>
    </motion.aside>
  );
}
