import { normalizeSystemId, SYSTEMS } from '../data/galaxy';
import { addDays, today } from './util';

export interface Stats {
  totalMinutes: number;
  todayMinutes: number;
  lessonsDone: number;
  lessonsTotal: number;
  quizAvg: number | null;
  retention: number | null;
  streak: number;
  activeDates: Set<string>;
  perSystem: Record<string, { done: number; total: number; progress: number }>;
  weekly: { date: string; minutes: number }[];
  weakTopics: { key: string; count: number }[];
  mistakeTrend: { week: string; count: number }[];
  achievements: string[];
}

export function computeStats(d: {
  lessons: any[];
  sessions: any[];
  results: any[];
  mistakes: any[];
  tasks: any[];
  cards: any[];
}): Stats {
  const t = today();
  const totalMinutes = d.sessions.reduce((a, s) => a + (s.minutes || 0), 0);
  const todayMinutes = d.sessions
    .filter((s) => s.date === t)
    .reduce((a, s) => a + (s.minutes || 0), 0);
  const lessonsDone = d.lessons.filter((l) => l.done).length;
  const quizzes = d.results.filter((r) => r.kind === 'quiz' && r.total > 0);
  const quizAvg = quizzes.length
    ? Math.round(
        (quizzes.reduce((a, r) => a + r.score / r.total, 0) / quizzes.length) * 100
      )
    : null;
  const reviews = d.results.filter((r) => r.kind === 'review');
  const retention = reviews.length
    ? Math.round((reviews.filter((r) => r.ok).length / reviews.length) * 100)
    : null;

  const active = new Set<string>();
  d.sessions.forEach((s) => s.date && active.add(s.date));
  d.results.forEach((r) => r.date && active.add(r.date));
  d.lessons.forEach((l) => l.doneAt && active.add(l.doneAt));
  d.tasks.forEach((k) => k.doneAt && active.add(k.doneAt));
  let streak = 0;
  let cur = active.has(t) ? t : addDays(t, -1);
  while (active.has(cur)) {
    streak++;
    cur = addDays(cur, -1);
  }

  const perSystem: Stats['perSystem'] = {};
  SYSTEMS.forEach((s) => {
    const ls = d.lessons.filter((l) => normalizeSystemId(l.system) === s.id);
    const done = ls.filter((l) => l.done).length;
    perSystem[s.id] = {
      done,
      total: ls.length,
      progress: ls.length ? done / ls.length : 0,
    };
  });

  const weekly = Array.from({ length: 7 }, (_, i) => {
    const date = addDays(t, i - 6);
    return {
      date,
      minutes: d.sessions
        .filter((s) => s.date === date)
        .reduce((a, s) => a + (s.minutes || 0), 0),
    };
  });

  const map: Record<string, number> = {};
  d.mistakes
    .filter((m) => !m.resolved)
    .forEach((m) => {
      const k = `${normalizeSystemId(m.system)}/${m.sub || '-'}`;
      map[k] = (map[k] || 0) + 1;
    });
  const weakTopics = Object.entries(map)
    .map(([key, count]) => ({ key, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 6);

  const mistakeTrend = Array.from({ length: 4 }, (_, i) => {
    const from = addDays(t, -7 * (4 - i) + 1);
    const to = addDays(t, -7 * (3 - i));
    return {
      week: from.slice(5),
      count: d.mistakes.filter((m) => m.date >= from && m.date <= to).length,
    };
  });

  const achievements: string[] = [];
  if (lessonsDone >= 1) achievements.push('firstLesson');
  if (lessonsDone >= 10) achievements.push('tenLessons');
  if (streak >= 3) achievements.push('streak3');
  if (streak >= 7) achievements.push('streak7');
  if (totalMinutes >= 600) achievements.push('hours10');
  if (reviews.length >= 100) achievements.push('reviews100');
  if (d.cards.length >= 50) achievements.push('cards50');
  if (quizzes.some((q) => q.score === q.total)) achievements.push('perfectQuiz');

  return {
    totalMinutes,
    todayMinutes,
    lessonsDone,
    lessonsTotal: d.lessons.length,
    quizAvg,
    retention,
    streak,
    activeDates: active,
    perSystem,
    weekly,
    weakTopics,
    mistakeTrend,
    achievements,
  };
}

export const ACHIEVEMENT_IDS = [
  'firstLesson',
  'tenLessons',
  'streak3',
  'streak7',
  'hours10',
  'reviews100',
  'cards50',
  'perfectQuiz',
];
