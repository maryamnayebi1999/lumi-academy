import { Component, lazy, ReactNode, Suspense, useEffect, useMemo, useRef } from 'react';
import { AnimatePresence } from 'framer-motion';
import { NAV, normalizeSystemId, subLabel, SYSTEMS } from './data/galaxy';
import { SEED_CURRICULUM_TOPICS, SEED_SOURCES } from './data/personalCurriculum';
import { ensureSeedData, useStore } from './db/db';
import { SEED_CARDS, SEED_LESSONS, SEED_QUESTIONS } from './data/seedContent';
import { useI18n } from './i18n';
import { go, hasWebGL, useHash, usePref, useReducedMotion } from './lib/hooks';
import { computeStats } from './lib/stats';
import { Hud } from './components/Hud';
import { OrbitNav } from './components/OrbitNav';
import { PlanetPanel } from './components/PlanetPanel';
import { FallbackGalaxy } from './components/Fallback';
import { ModuleWindow } from './components/Modal';
import { PlanetControls } from './components/PlanetControls';
import { AIDock } from './components/AIDock';
import type { Ctrl } from './galaxy/GalaxyScene';
import celestialMasterBg from './assets/images/celestial_astrolabe_master.jpg';

const GalaxyScene = lazy(() => import('./galaxy/GalaxyScene'));
const DailyLearningPage = lazy(() => import('./pages/DailyLearningPage'));
const ArticlesPage = lazy(() => import('./pages/ArticlesPage'));
const LibraryPage = lazy(() => import('./pages/LibraryPage'));
const FlashcardsPage = lazy(() => import('./pages/FlashcardsPage'));
const QuizPage = lazy(() => import('./pages/QuizPage'));
const PlannerPage = lazy(() => import('./pages/PlannerPage'));
const AnalyticsPage = lazy(() => import('./pages/AnalyticsPage'));
const AIPage = lazy(() => import('./pages/AIPage'));
const ProfilePage = lazy(() => import('./pages/ProfilePage'));
const SettingsPage = lazy(() => import('./pages/SettingsPage'));
const SubjectPage = lazy(() => import('./pages/SubjectPage'));
const VisualAtlasPage = lazy(() => import('./pages/VisualAtlasPage'));
const CommandHubPage = lazy(() => import('./pages/WorkspacesPage').then((m) => ({ default: m.CommandHubPage })));
const HistoryPage = lazy(() => import('./pages/WorkspacesPage').then((m) => ({ default: m.HistoryPage })));
const MistakesPage = lazy(() => import('./pages/WorkspacesPage').then((m) => ({ default: m.MistakesPage })));
const RevisionPage = lazy(() => import('./pages/WorkspacesPage').then((m) => ({ default: m.RevisionPage })));
const CaseSimulatorPage = lazy(() => import('./pages/WorkspacesPage').then((m) => ({ default: m.CaseSimulatorPage })));
const MindMapsAtlasPage = lazy(() => import('./pages/WorkspacesPage').then((m) => ({ default: m.MindMapsAtlasPage })));

class Boundary extends Component<{ fallback: ReactNode; children: ReactNode }, { err: boolean }> {
  state = { err: false };
  static getDerivedStateFromError() {
    return { err: true };
  }
  render() {
    return this.state.err ? this.props.fallback : this.props.children;
  }
}

const STANDALONE_ROUTES = new Set([
  'hub',
  'daily',
  'articles',
  'library',
  'planner',
  'calendar',
  'quizzes',
  'flashcards',
  'mistakes',
  'revision',
  'cases',
  'mindmaps',
  'images',
  'history',
  'analytics',
  'ai',
  'profile',
  'settings',
  ...NAV.map((n) => n.id),
]);

export default function App() {
  const { t, lang } = useI18n();
  const rawHash = useHash();
  const [hashPath, queryString = ''] = rawHash.split('?');
  const [route, rawA, b] = hashPath.split('/');
  const a = route === 'planet' || route === 'subject' ? normalizeSystemId(rawA) : rawA;
  const searchParams = new URLSearchParams(queryString);

  const reduced = useReducedMotion();
  const [q] = usePref('quality', 'auto');
  const lessons = useStore('lessons');
  const sessions = useStore('sessions');
  const results = useStore('results');
  const mistakes = useStore('mistakes');
  const tasks = useStore('tasks');
  const cards = useStore('cards');

  useEffect(() => {
    ensureSeedData({
      lessons: SEED_LESSONS,
      questions: SEED_QUESTIONS,
      cards: SEED_CARDS,
      curriculum: SEED_CURRICULUM_TOPICS,
      sources: SEED_SOURCES,
    });
  }, []);

  const stats = useMemo(
    () => computeStats({ lessons, sessions, results, mistakes, tasks, cards }),
    [lessons, sessions, results, mistakes, tasks, cards]
  );
  const webgl = useMemo(hasWebGL, []);
  const ctrl = useRef<Ctrl>({ paused: false, speed: 1, offset: 0, vel: 0 });
  const drag = useRef<{ x: number; on: boolean } | null>(null);
  const mobile = typeof window !== 'undefined' && window.matchMedia('(max-width: 820px)').matches;
  const quality: 'low' | 'high' = q === 'high' ? 'high' : q === 'low' ? 'low' : mobile ? 'low' : 'high';

  const focus = route === 'planet' || route === 'subject' ? a || null : null;
  const select = (id: string) => (focus === id && route === 'planet' ? go('') : go('planet/' + id));
  const moons = Object.fromEntries(SYSTEMS.map((s) => [s.id, Math.min(8, stats.perSystem[s.id]?.done || 0)]));
  const progress = Object.fromEntries(SYSTEMS.map((s) => [s.id, stats.perSystem[s.id]?.progress || 0]));

  const moduleOpen = STANDALONE_ROUTES.has(route) || (route === 'subject' && !!b);
  const title =
    route === 'subject'
      ? subLabel(a, b, lang)
      : route === 'library' && searchParams.get('tab') === 'research'
      ? (lang === 'fa' ? 'کتابخانه پژوهشی' : 'Research Library')
      : t('nav.' + route);

  const routeContext =
    route === 'subject'
      ? `Current academy/subject: ${a} / ${title}`
      : `Current view: ${route || 'Galaxy Home'}`;

  const page = () => {
    switch (route) {
      case 'hub': return <CommandHubPage />;
      case 'daily': return <DailyLearningPage />;
      case 'articles': return <ArticlesPage />;
      case 'library': return <LibraryPage researchOnly={searchParams.get('tab') === 'research'} />;
      case 'planner': return <PlannerPage mode="planner" />;
      case 'calendar': return <PlannerPage mode="calendar" />;
      case 'quizzes': return <QuizPage />;
      case 'flashcards': return <FlashcardsPage />;
      case 'mistakes': return <MistakesPage />;
      case 'revision': return <RevisionPage />;
      case 'cases': return <CaseSimulatorPage />;
      case 'mindmaps': return <MindMapsAtlasPage />;
      case 'images': return <VisualAtlasPage />;
      case 'history': return <HistoryPage />;
      case 'analytics': return <AnalyticsPage stats={stats} />;
      case 'ai': return <AIPage />;
      case 'profile': return <ProfilePage stats={stats} />;
      case 'settings': return <SettingsPage />;
      case 'subject': return <SubjectPage system={a} sub={b} />;
      default: return null;
    }
  };

  return (
    <div className={'app' + (focus ? ' focused' : '')}>
      <div
        className="nebula"
        style={{ backgroundImage: `url(${celestialMasterBg})` }}
        aria-hidden
      />
      <div
        className="stage"
        onPointerDown={(e) => {
          drag.current = { x: e.clientX, on: true };
        }}
        onPointerMove={(e) => {
          const d = drag.current;
          if (d?.on) {
            const dx = e.clientX - d.x;
            d.x = e.clientX;
            ctrl.current.offset += dx * 0.006;
            ctrl.current.vel = 0;
          }
        }}
        onPointerUp={() => {
          drag.current = null;
        }}
        onPointerLeave={() => {
          drag.current = null;
        }}
      >
        {webgl ? (
          <Boundary fallback={<FallbackGalaxy onSelect={select} />}>
            <Suspense fallback={<div className="loading">✦ LUMI</div>}>
              <GalaxyScene
                ctrl={ctrl}
                focus={focus}
                onSelect={select}
                reduced={reduced}
                quality={quality}
                progress={progress}
                moons={moons}
                streak={stats.streak}
                achievements={stats.achievements.length}
                lang={lang}
              />
            </Suspense>
          </Boundary>
        ) : (
          <FallbackGalaxy onSelect={select} />
        )}
      </div>

      {!moduleOpen && <Hud stats={stats} />}
      {!moduleOpen && <PlanetControls ctrl={ctrl} focus={route === 'planet' ? a : null} />}
      <OrbitNav active={route} />
      <AnimatePresence>{route === 'planet' && a && <PlanetPanel key={a} id={a} stats={stats} />}</AnimatePresence>
      <AnimatePresence>
        {moduleOpen && (
          <ModuleWindow key={rawHash} title={title} onClose={() => go(route === 'subject' ? 'planet/' + a : '')}>
            <Suspense fallback={<div className="loading">✦</div>}>{page()}</Suspense>
          </ModuleWindow>
        )}
      </AnimatePresence>

      <AIDock routeContext={routeContext} />
    </div>
  );
}
