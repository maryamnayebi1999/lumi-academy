import { CurriculumTopic, ReadingStatus, TopicStatus } from '../data/personalCurriculum';
import { addDays } from './util';

export const REVISION_INTERVALS_DAYS = [1, 3, 7, 14, 30, 60] as const;

export function isTopicFinished(status: TopicStatus): boolean {
  return status === 'completed' || status === 'mastered';
}

export function isSourceFinished(status: ReadingStatus): boolean {
  return status === 'finished' || status === 'reviewed';
}

export function computeNextRevision(params: {
  currentStep?: number;
  confidence: 1 | 2 | 3 | 4 | 5;
  hadRepeatedMistake?: boolean;
  baseDate: string;
}): { nextStep: number; intervalDays: number; nextReviewDate: string; recommendedStatus: TopicStatus } {
  const cur = Math.max(0, Math.min(REVISION_INTERVALS_DAYS.length - 1, params.currentStep ?? 0));

  if (params.hadRepeatedMistake || params.confidence <= 2) {
    return {
      nextStep: 0,
      intervalDays: REVISION_INTERVALS_DAYS[0],
      nextReviewDate: addDays(params.baseDate, REVISION_INTERVALS_DAYS[0]),
      recommendedStatus: 'needs_review',
    };
  }

  if (params.confidence === 3) {
    const step = cur;
    const intervalDays = REVISION_INTERVALS_DAYS[step];
    return {
      nextStep: step,
      intervalDays,
      nextReviewDate: addDays(params.baseDate, intervalDays),
      recommendedStatus: 'in_progress',
    };
  }

  const nextStep = Math.min(REVISION_INTERVALS_DAYS.length - 1, cur + 1);
  const intervalDays = REVISION_INTERVALS_DAYS[nextStep];
  return {
    nextStep,
    intervalDays,
    nextReviewDate: addDays(params.baseDate, intervalDays),
    recommendedStatus: nextStep >= 4 ? 'mastered' : 'completed',
  };
}

export interface DailyTrackBlock {
  trackId: string;
  system: string;
  titleFa: string;
  titleEn: string;
  topicId?: string;
  sub?: string;
  allocatedMin: number;
  reasonFa: string;
  reasonEn: string;
  status: TopicStatus;
  priorityScore: number;
}

export interface DailyLearningBundle {
  date: string;
  budgetMin: number;
  sourceMode: 'adaptive-local' | 'ai-live' | 'manual-json';
  blocks: DailyTrackBlock[];
  dueCardsCount: number;
  unresolvedMistakesCount: number;
  dueRevisionsCount: number;
  scientificDiscoveryNote?: string;
  completedBlockIds: string[];
}

const STATUS_WEIGHT: Record<TopicStatus, number> = {
  needs_review: 100,
  in_progress: 85,
  requested: 78,
  scheduled: 70,
  started: 65,
  interested: 45,
  completed: -100,
  mastered: -200,
};

const PRIORITY_WEIGHT: Record<'critical' | 'high' | 'medium', number> = {
  critical: 30,
  high: 18,
  medium: 8,
};

export function selectTopTopicForTrack(
  curriculum: CurriculumTopic[],
  systemIds: string[],
  mistakes: any[],
  todayStr: string
): CurriculumTopic | null {
  const candidates = curriculum.filter(
    (c) => systemIds.includes(c.system) && !isTopicFinished(c.status)
  );
  if (!candidates.length) return null;

  const mistakeSystems = new Set(
    mistakes.filter((m) => !m.resolved).map((m) => `${m.system}:${m.sub || ''}`)
  );

  const scored = candidates.map((c) => {
    let score = STATUS_WEIGHT[c.status] + PRIORITY_WEIGHT[c.priority];
    if (c.nextReviewDate && c.nextReviewDate <= todayStr) score += 35;
    if (mistakeSystems.has(`${c.system}:${c.sub}`)) score += 25;
    if (c.isHistoricalRequest && c.status === 'requested') score += 10;
    return { topic: c, score };
  });

  scored.sort((a, b) => b.score - a.score);
  return scored[0].topic;
}

export function buildOfflineDailyPackage(params: {
  curriculum: CurriculumTopic[];
  mistakes: any[];
  cards: any[];
  todayStr: string;
  budgetMin: number;
}): DailyLearningBundle {
  const budget = Math.max(20, Math.min(360, Math.round(params.budgetMin || 90)));
  const dueCardsCount = params.cards.filter((c) => c.due && c.due <= params.todayStr).length;
  const unresolvedMistakesCount = params.mistakes.filter((m) => !m.resolved).length;
  const dueRevisionsCount = params.curriculum.filter(
    (c) => c.nextReviewDate && c.nextReviewDate <= params.todayStr && !isTopicFinished(c.status)
  ).length;

  const trackDefs = [
    { id: 'med', systems: ['medicine'], weight: 0.24, fallbackFa: 'مرور موردی طب بالینی', fallbackEn: 'Clinical Case Review' },
    { id: 'aes', systems: ['aesthetic'], weight: 0.14, fallbackFa: 'ایمنی و تکنیک زیبایی', fallbackEn: 'Aesthetic Safety & Technique' },
    { id: 'bio', systems: ['biomedical'], weight: 0.14, fallbackFa: 'زیست‌پزشکی و آزمایشگاه', fallbackEn: 'Biomedical & Lab Skills' },
    { id: 'ai', systems: ['ai'], weight: 0.14, fallbackFa: 'پژوهش AI و Scoping Review', fallbackEn: 'Medical AI & Scoping Review' },
    { id: 'prog', systems: ['programming'], weight: 0.12, fallbackFa: 'تمرین پایتون از پایه', fallbackEn: 'Systematic Python Practice' },
    { id: 'eng', systems: ['english'], weight: 0.12, fallbackFa: 'انگلیسی آکادمیک/OET (B1–B2)', fallbackEn: 'Medical/Academic English (B1–B2)' },
    { id: 'es-car', systems: ['spanish', 'career'], weight: 0.10, fallbackFa: 'اسپانیایی یا نقشه دکترای ۲۰۲۸', fallbackEn: 'Spanish & 2028 PhD Prep' },
  ];

  let remaining = budget;
  const blocks: DailyTrackBlock[] = [];

  trackDefs.forEach((tr, idx) => {
    const picked = selectTopTopicForTrack(params.curriculum, tr.systems, params.mistakes, params.todayStr);
    const allocatedMin =
      idx === trackDefs.length - 1
        ? Math.max(5, remaining)
        : Math.max(5, Math.round(budget * tr.weight));
    remaining = Math.max(0, remaining - allocatedMin);

    if (picked) {
      const reasonFa =
        picked.status === 'needs_review'
          ? 'نیازمند مرور و تثبیت بر اساس بازه مرور هوشمند'
          : picked.status === 'requested'
          ? 'مبحث درخواستی قبلی در صف آموزش (هنوز تکمیل نشده)'
          : picked.status === 'in_progress'
          ? 'ادامه یادگیری فعال از جلسه قبل'
          : 'اولویت پیشنهادی متناسب با نقشه ۲۰۲۸';
      const reasonEn =
        picked.status === 'needs_review'
          ? 'Scheduled due to active revision or past mistake'
          : picked.status === 'requested'
          ? 'Previously requested curriculum item (pending study)'
          : picked.status === 'in_progress'
          ? 'Continue active in-progress topic'
          : 'High-priority aligned with 2028 roadmap';

      blocks.push({
        trackId: tr.id,
        system: picked.system,
        sub: picked.sub,
        topicId: picked.id,
        titleFa: picked.titleFa,
        titleEn: picked.titleEn,
        allocatedMin,
        reasonFa,
        reasonEn,
        status: picked.status,
        priorityScore: STATUS_WEIGHT[picked.status] + PRIORITY_WEIGHT[picked.priority],
      });
    } else {
      blocks.push({
        trackId: tr.id,
        system: tr.systems[0],
        titleFa: tr.fallbackFa,
        titleEn: tr.fallbackEn,
        allocatedMin,
        reasonFa: 'مرور آزاد و حل تست تکمیلی این آکادمی',
        reasonEn: 'Free active recall & question bank practice',
        status: 'scheduled',
        priorityScore: 20,
      });
    }
  });

  return {
    date: params.todayStr,
    budgetMin: budget,
    sourceMode: 'adaptive-local',
    blocks,
    dueCardsCount,
    unresolvedMistakesCount,
    dueRevisionsCount,
    completedBlockIds: [],
  };
}

export interface ActivityReport {
  fromDate: string;
  toDate: string;
  days: number;
  totalMinutes: number;
  sessionsCount: number;
  lessonsCompletedCount: number;
  quizzesCount: number;
  quizAveragePct: number | null;
  reviewsCount: number;
  retentionPct: number | null;
  unresolvedMistakesCount: number;
  resolvedMistakesCount: number;
  curriculumBreakdown: Record<TopicStatus, number>;
  sourcesBreakdown: Record<ReadingStatus, number>;
}

export function computeActivityReport(params: {
  sessions: any[];
  lessons: any[];
  results: any[];
  mistakes: any[];
  curriculum: CurriculumTopic[];
  docs: any[];
  days: number;
  referenceDate: string;
}): ActivityReport {
  const safeDays = Math.max(1, params.days);
  const fromDate = addDays(params.referenceDate, -(safeDays - 1));
  const inWindow = (d?: string) => Boolean(d && d >= fromDate && d <= params.referenceDate);

  const winSessions = params.sessions.filter((s) => inWindow(s.date));
  const totalMinutes = winSessions.reduce((acc, s) => acc + (Number(s.minutes) || 0), 0);
  const lessonsCompletedCount = params.lessons.filter(
    (l) => l.done && (!l.doneAt || inWindow(l.doneAt))
  ).length;

  const winQuizzes = params.results.filter(
    (r) => r.kind === 'quiz' && r.total > 0 && inWindow(r.date)
  );
  const quizAveragePct = winQuizzes.length
    ? Math.round(
        (winQuizzes.reduce((acc, q) => acc + q.score / q.total, 0) / winQuizzes.length) * 100
      )
    : null;

  const winReviews = params.results.filter((r) => r.kind === 'review' && inWindow(r.date));
  const retentionPct = winReviews.length
    ? Math.round((winReviews.filter((r) => r.ok).length / winReviews.length) * 100)
    : null;

  const curriculumBreakdown: Record<TopicStatus, number> = {
    interested: 0,
    requested: 0,
    scheduled: 0,
    started: 0,
    in_progress: 0,
    completed: 0,
    mastered: 0,
    needs_review: 0,
  };
  for (const item of params.curriculum) {
    if (item.status in curriculumBreakdown) curriculumBreakdown[item.status]++;
  }

  const sourcesBreakdown: Record<ReadingStatus, number> = {
    available: 0,
    assigned: 0,
    currently_reading: 0,
    finished: 0,
    reviewed: 0,
  };
  for (const doc of params.docs) {
    const st: ReadingStatus = doc.readingStatus || (doc.progress >= 95 ? 'finished' : 'available');
    if (st in sourcesBreakdown) sourcesBreakdown[st]++;
  }

  return {
    fromDate,
    toDate: params.referenceDate,
    days: safeDays,
    totalMinutes,
    sessionsCount: winSessions.length,
    lessonsCompletedCount,
    quizzesCount: winQuizzes.length,
    quizAveragePct,
    reviewsCount: winReviews.length,
    retentionPct,
    unresolvedMistakesCount: params.mistakes.filter((m) => !m.resolved).length,
    resolvedMistakesCount: params.mistakes.filter((m) => m.resolved).length,
    curriculumBreakdown,
    sourcesBreakdown,
  };
}

export interface ArticleTranslationSections {
  originalExcerpt: string;
  persianTranslation: string;
  scientificExplanation: string;
  importantFiguresAndTables: string;
  vocabulary: Array<{ term: string; meaningFa: string; usageNote: string }>;
  criticalAppraisal: string;
  relatedLessons: string[];
  references: string[];
}

export function validateArticleTranslationPayload(
  raw: string
): { ok: boolean; article?: { title: string; authors?: string; year?: string; journal?: string; doiOrUrl?: string; sections: ArticleTranslationSections }; error?: string } {
  let obj: any;
  try {
    const cleaned = raw.trim().replace(/^```json\s*/i, '').replace(/^```\s*/i, '').replace(/\s*```$/, '');
    obj = JSON.parse(cleaned);
  } catch {
    return { ok: false, error: 'Invalid JSON format.' };
  }
  const src = obj?.article || obj;
  if (!src || typeof src !== 'object') return { ok: false, error: 'Missing article object.' };
  const s = src.sections || src;
  const persianTranslation = String(s.persianTranslation || '').trim();
  const scientificExplanation = String(s.scientificExplanation || '').trim();
  if (!persianTranslation && !scientificExplanation) {
    return { ok: false, error: 'Requires persianTranslation or scientificExplanation.' };
  }
  return {
    ok: true,
    article: {
      title: String(src.title || 'Untitled Scientific Article').slice(0, 300),
      authors: String(src.authors || '').slice(0, 300),
      year: String(src.year || '').slice(0, 30),
      journal: String(src.journal || '').slice(0, 200),
      doiOrUrl: String(src.doiOrUrl || '').slice(0, 400),
      sections: {
        originalExcerpt: String(s.originalExcerpt || s.original || ''),
        persianTranslation,
        scientificExplanation,
        importantFiguresAndTables: String(s.importantFiguresAndTables || s.figuresAndTables || ''),
        vocabulary: Array.isArray(s.vocabulary)
          ? s.vocabulary
              .filter((v: any) => v && v.term)
              .map((v: any) => ({
                term: String(v.term),
                meaningFa: String(v.meaningFa || v.meaning || ''),
                usageNote: String(v.usageNote || v.note || ''),
              }))
          : [],
        criticalAppraisal: String(s.criticalAppraisal || ''),
        relatedLessons: Array.isArray(s.relatedLessons) ? s.relatedLessons.map(String) : [],
        references: Array.isArray(s.references) ? s.references.map(String) : [],
      },
    },
  };
}

export function auditHistoryIntegrity(
  curriculum: CurriculumTopic[],
  docs: Array<{ id: string; title: string; readingStatus?: ReadingStatus; progress?: number; seeded?: boolean }>
): {
  requestedTopicsCount: number;
  falselyCompletedRequests: number;
  availableSourcesCount: number;
  falselyFinishedSources: number;
} {
  const historicalRequests = curriculum.filter((c) => c.isHistoricalRequest);
  const falselyCompletedRequests = historicalRequests.filter((c) => isTopicFinished(c.status)).length;
  const seededDocs = docs.filter((d) => d.seeded);
  const falselyFinishedSources = seededDocs.filter(
    (d) => d.readingStatus === 'finished' || d.readingStatus === 'reviewed'
  ).length;
  return {
    requestedTopicsCount: historicalRequests.length,
    falselyCompletedRequests,
    availableSourcesCount: seededDocs.filter((d) => !isSourceFinished(d.readingStatus || 'available')).length,
    falselyFinishedSources,
  };
}
