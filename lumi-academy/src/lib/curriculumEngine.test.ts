import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  auditHistoryIntegrity,
  buildOfflineDailyPackage,
  computeActivityReport,
  computeNextRevision,
  REVISION_INTERVALS_DAYS,
  validateArticleTranslationPayload,
} from './curriculumEngine';
import { SEED_CURRICULUM_TOPICS, SEED_SOURCES } from '../data/personalCurriculum';

describe('LUMI Personal Intelligence & Curriculum Engine', () => {
  it('keeps all 10 requested clinical topics and seeded sources non-completed on initial seed', () => {
    const audit = auditHistoryIntegrity(SEED_CURRICULUM_TOPICS, SEED_SOURCES);
    assert.equal(audit.requestedTopicsCount >= 10, true);
    assert.equal(audit.falselyCompletedRequests, 0);
    assert.equal(audit.falselyFinishedSources, 0);
    assert.equal(audit.availableSourcesCount, SEED_SOURCES.length);

    const ada = SEED_CURRICULUM_TOPICS.find((c) => c.id === 'cur-med-ada2026');
    assert.equal(ada?.status, 'requested');
    const botox = SEED_CURRICULUM_TOPICS.find((c) => c.id === 'cur-aes-botox');
    assert.equal(botox?.status, 'in_progress');
  });

  it('computes smart revision intervals across 1, 3, 7, 14, 30, 60 days and resets on low confidence or repeated mistake', () => {
    assert.deepEqual([...REVISION_INTERVALS_DAYS], [1, 3, 7, 14, 30, 60]);

    const advance1 = computeNextRevision({ currentStep: 0, confidence: 4, baseDate: '2026-05-01' });
    assert.equal(advance1.intervalDays, 3);
    assert.equal(advance1.nextReviewDate, '2026-05-04');
    assert.equal(advance1.recommendedStatus, 'completed');

    const advanceTop = computeNextRevision({ currentStep: 4, confidence: 5, baseDate: '2026-05-01' });
    assert.equal(advanceTop.intervalDays, 60);
    assert.equal(advanceTop.recommendedStatus, 'mastered');

    const reset = computeNextRevision({
      currentStep: 4,
      confidence: 2,
      hadRepeatedMistake: true,
      baseDate: '2026-05-01',
    });
    assert.equal(reset.nextStep, 0);
    assert.equal(reset.intervalDays, 1);
    assert.equal(reset.nextReviewDate, '2026-05-02');
    assert.equal(reset.recommendedStatus, 'needs_review');
  });

  it('builds a balanced 7-track daily learning package honoring time budget and skipping completed topics', () => {
    const curriculum = SEED_CURRICULUM_TOPICS.map((c) =>
      c.id === 'cur-med-ada2026' ? { ...c, status: 'completed' as const } : c
    );
    const pkg = buildOfflineDailyPackage({
      curriculum,
      mistakes: [{ id: 'm1', system: 'medicine', sub: 'cardiology', resolved: false }],
      cards: [{ id: 'c1', due: '2026-05-01' }, { id: 'c2', due: '2026-06-10' }],
      todayStr: '2026-05-01',
      budgetMin: 90,
    });

    assert.equal(pkg.blocks.length, 7);
    const totalAllocated = pkg.blocks.reduce((sum, b) => sum + b.allocatedMin, 0);
    assert.equal(totalAllocated, 90);
    assert.equal(pkg.dueCardsCount, 1);
    assert.equal(pkg.unresolvedMistakesCount, 1);
    assert.notEqual(pkg.blocks[0].topicId, 'cur-med-ada2026');
  });

  it('computes honest activity reports strictly from actual sessions, results, and statuses', () => {
    const report = computeActivityReport({
      sessions: [
        { id: 's1', date: '2026-05-01', minutes: 45 },
        { id: 's2', date: '2026-04-01', minutes: 60 }, // outside 7-day window
      ],
      lessons: [{ id: 'l1', done: true, doneAt: '2026-05-01' }],
      results: [
        { id: 'r1', kind: 'quiz', date: '2026-05-01', score: 8, total: 10 },
        { id: 'r2', kind: 'review', date: '2026-05-01', ok: true },
        { id: 'r3', kind: 'review', date: '2026-05-01', ok: false },
      ],
      mistakes: [{ id: 'm1', resolved: false }, { id: 'm2', resolved: true }],
      curriculum: SEED_CURRICULUM_TOPICS,
      docs: SEED_SOURCES,
      days: 7,
      referenceDate: '2026-05-01',
    });

    assert.equal(report.totalMinutes, 45);
    assert.equal(report.lessonsCompletedCount, 1);
    assert.equal(report.quizAveragePct, 80);
    assert.equal(report.retentionPct, 50);
    assert.equal(report.unresolvedMistakesCount, 1);
    assert.equal(report.sourcesBreakdown.finished, 0);
    assert.equal(report.curriculumBreakdown.completed, 0);
  });

  it('validates structured offline article translation JSON payloads safely', () => {
    const invalid = validateArticleTranslationPayload('not json');
    assert.equal(invalid.ok, false);

    const valid = validateArticleTranslationPayload(
      JSON.stringify({
        title: 'AI Medical Advice Risks',
        sections: {
          originalExcerpt: 'Abstract text...',
          persianTranslation: 'ترجمه دقیق فارسی...',
          scientificExplanation: 'توضیح علمی دقیق...',
          importantFiguresAndTables: 'Table 1...',
          vocabulary: [{ term: 'Scoping Review', meaningFa: 'مرور دامنه‌ای', usageNote: 'PRISMA-ScR' }],
          criticalAppraisal: 'Limitations...',
          relatedLessons: ['cur-ai-scoping'],
          references: ['PubMed verified query'],
        },
      })
    );
    assert.equal(valid.ok, true);
    assert.equal(valid.article?.sections.vocabulary.length, 1);
  });
});
