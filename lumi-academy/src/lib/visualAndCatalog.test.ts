import test from 'node:test';
import assert from 'node:assert/strict';
import { AESTHETIC_PRODUCTS, FACIAL_ANATOMY_LAYERS } from '../data/aestheticCatalog';
import { parseVisualBlock } from '../components/VisualDiagrams';
import {
  extractCardsFromMarkdownFallback,
  inferBestActionFromPrompt,
  mapSmartCardsToStore,
  mapSmartQuestionsToStore,
  normalizeStudyPlanTasks,
} from './aiExecCore';

test('aesthetic catalog covers all core modalities with verified structure and safety cues', () => {
  assert.ok(AESTHETIC_PRODUCTS.length >= 6);
  const categories = new Set(AESTHETIC_PRODUCTS.map((p) => p.category));
  assert.ok(categories.has('botulinum'));
  assert.ok(categories.has('fillers'));
  assert.ok(categories.has('boosters'));
  assert.ok(categories.has('biostimulators'));
  assert.ok(categories.has('emergency'));

  for (const prod of AESTHETIC_PRODUCTS) {
    assert.ok(prod.commercialBrands.length >= 2, `${prod.id} should list commercial brands`);
    assert.ok(prod.anatomicalPlane.length > 5, `${prod.id} missing anatomical plane`);
    assert.ok(prod.indicationsFa.length > 0, `${prod.id} missing indications`);
    assert.ok(prod.contraindicationsFa.length > 0, `${prod.id} missing contraindications`);
    assert.ok(prod.procedureSteps.length >= 2, `${prod.id} missing procedure steps`);
    assert.match(prod.educationalVideoUrl, /^https:\/\//);
  }
});

test('facial anatomy layers cover all 5 canonical facial depth planes', () => {
  assert.equal(FACIAL_ANATOMY_LAYERS.length, 5);
  assert.equal(FACIAL_ANATOMY_LAYERS[0].layerOrder, 1);
  assert.equal(FACIAL_ANATOMY_LAYERS[4].layerOrder, 5);
  for (const layer of FACIAL_ANATOMY_LAYERS) {
    assert.ok(layer.dangerNoteFa.length > 10);
    assert.ok(['Low', 'Moderate', 'High'].includes(layer.vascularRisk));
  }
});

test('parseVisualBlock safely parses valid chart/diagram JSON and rejects malformed input', () => {
  const validChart = parseVisualBlock<{ type: string; data: unknown[] }>(
    '{"type":"bar","title":"Test","data":[{"label":"A","value":42}]}'
  );
  assert.equal(validChart?.type, 'bar');
  assert.equal(validChart?.data.length, 1);

  const invalid = parseVisualBlock('{broken json');
  assert.equal(invalid, null);
});

test('aiExecCore maps autonomous flashcards, quiz questions, and study plan tasks safely', () => {
  const cards = mapSmartCardsToStore(
    [
      { front: 'SGLT2i indication?', back: 'HF & CKD protection', mnemonic: 'Save Heart & Kidney' },
      { front: '', back: 'Invalid empty front' },
    ],
    { system: 'medicine', sub: 'endocrinology' },
    '2026-06-01'
  );
  assert.equal(cards.length, 1);
  assert.equal(cards[0].due, '2026-06-01');
  assert.equal(cards[0].mnemonic, 'Save Heart & Kidney');

  const qs = mapSmartQuestionsToStore(
    [
      { kind: 'mcq', question: 'First line in septic shock?', options: ['Dopamine', 'Norepinephrine'], answerIndex: 1 },
      { kind: 'tf', question: 'K+ checked before insulin in DKA?', answerBool: true },
    ],
    { system: 'medicine', sub: 'emergency' },
    '2026-06-01'
  );
  assert.equal(qs.length, 2);
  assert.equal(qs[0].answer, 1);
  assert.equal(qs[1].answer, true);

  const tasks = normalizeStudyPlanTasks(
    { text: '- Review ADA 2026 Guidelines (40 min)\n- Practice ECG (25 min)' },
    { defaultDate: '2026-06-01', defaultSystem: 'medicine', lang: 'en' }
  );
  assert.equal(tasks.length, 2);
  assert.equal(tasks[0].minutes, 40);
  assert.equal(tasks[1].minutes, 25);

  const extracted = extractCardsFromMarkdownFallback('- **PR interval**: 120 to 200 ms\n- **CRT > 3s**: Arterial ischemia alert');
  assert.equal(extracted.length, 2);
  assert.equal(inferBestActionFromPrompt('برای من ۸ فلش کارت از دیابت بساز'), 'flashcards');
  assert.equal(inferBestActionFromPrompt('ساخت درس کامل درباره سپسیس'), 'lesson');
});
