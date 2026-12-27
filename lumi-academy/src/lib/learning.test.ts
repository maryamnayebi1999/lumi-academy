import test from 'node:test';
import assert from 'node:assert/strict';
import {
  addChildToMindMap,
  buildMatchBoard,
  computeLevelFromXP,
  computeMindMapLayout,
  countMindMapNodes,
  deleteMindMapNode,
  evaluateFillBlank,
  evaluateOrderingAnswer,
  evaluateRubricChecklist,
  isMatchPair,
  MindMapNode,
  updateMindMapNode,
} from './learning';
import { newSM2, review } from './sm2';

const sampleTree: MindMapNode = {
  id: 'root',
  label: 'Cardiology',
  detail: 'Core concepts',
  children: [
    {
      id: 'b1',
      label: 'ECG',
      detail: 'Waveform analysis',
      children: [
        { id: 'c1', label: 'P wave', detail: 'Atrial depol' },
        { id: 'c2', label: 'QRS', detail: 'Ventricular depol' },
      ],
    },
    {
      id: 'b2',
      label: 'ACS',
      detail: 'Acute coronary syndrome',
      children: [{ id: 'c3', label: 'STEMI', detail: 'ST elevation' }],
    },
  ],
};

test('computeMindMapLayout places root, branches, and leaves on symmetric sides with valid edges', () => {
  const layout = computeMindMapLayout(sampleTree);
  assert.equal(layout.nodes.length, 6);
  assert.equal(layout.edges.length, 5);
  const root = layout.nodes.find((n) => n.id === 'root')!;
  const b1 = layout.nodes.find((n) => n.id === 'b1')!;
  const b2 = layout.nodes.find((n) => n.id === 'b2')!;
  assert.ok(b1.x > root.x, 'First branch should expand right');
  assert.ok(b2.x < root.x, 'Second branch should expand left');
  assert.ok(layout.width >= 1040);
  assert.ok(layout.height >= 540);
});

test('collapsed mind map node hides descendants', () => {
  const layout = computeMindMapLayout(sampleTree, new Set(['b1']));
  assert.equal(layout.nodes.length, 4);
  assert.equal(layout.nodes.some((n) => n.id === 'c1'), false);
});

test('mind map CRUD helpers add, update, and delete nodes cleanly', () => {
  const added = addChildToMindMap(sampleTree, 'b2', { id: 'c4', label: 'NSTEMI', detail: 'Troponin +' });
  assert.equal(countMindMapNodes(added), 7);
  const updated = updateMindMapNode(added, 'c4', { label: 'NSTEMI / UA' });
  assert.equal(updated.children![1].children![1].label, 'NSTEMI / UA');
  const deleted = deleteMindMapNode(updated, 'c4');
  assert.equal(countMindMapNodes(deleted), 6);
});

test('evaluateOrderingAnswer scores exact and partial order accurately', () => {
  const expected = ['A', 'B', 'C', 'D'];
  assert.deepEqual(evaluateOrderingAnswer(expected, ['A', 'B', 'C', 'D']), { correct: true, ratio: 1 });
  assert.deepEqual(evaluateOrderingAnswer(expected, ['A', 'C', 'B', 'D']), { correct: false, ratio: 0.5 });
  assert.deepEqual(evaluateOrderingAnswer(expected, ['D', 'C', 'B', 'A']), { correct: false, ratio: 0 });
});

test('evaluateRubricChecklist marks pass at >= 70% completion', () => {
  assert.equal(evaluateRubricChecklist(5, [0, 1, 2, 3]).correct, true);
  assert.equal(evaluateRubricChecklist(5, [0, 1, 2]).correct, false);
  assert.equal(evaluateRubricChecklist(4, [0, 1, 2]).ratio, 0.75);
});

test('evaluateFillBlank matches case-insensitively with punctuation tolerance', () => {
  assert.equal(evaluateFillBlank('Hyaluronidase', '  hyaluronidase! ').correct, true);
  assert.equal(evaluateFillBlank('Hyaluronidase', 'Botox').correct, false);
});

test('computeLevelFromXP calculates level and progress deterministically', () => {
  assert.deepEqual(computeLevelFromXP(0), { level: 1, currentLevelXP: 0, nextLevelXP: 250, progress: 0 });
  assert.deepEqual(computeLevelFromXP(375), { level: 2, currentLevelXP: 125, nextLevelXP: 250, progress: 0.5 });
});

test('match board creates paired front/back tiles and validates matches', () => {
  const board = buildMatchBoard(
    [
      { id: '1', front: 'SA Node', back: 'Pacemaker' },
      { id: '2', front: 'AV Node', back: 'Delay gate' },
    ],
    4,
    42
  );
  assert.equal(board.length, 4);
  const f1 = board.find((t) => t.id === 'f-1')!;
  const b1 = board.find((t) => t.id === 'b-1')!;
  const f2 = board.find((t) => t.id === 'f-2')!;
  assert.equal(isMatchPair(f1, b1), true);
  assert.equal(isMatchPair(f1, f2), false);
  assert.equal(isMatchPair(f1, f1), false);
});

test('SM-2 spaced repetition advances interval and reps on Good rating', () => {
  const c0 = newSM2();
  const c1 = review(c0, 4);
  assert.ok(c1.interval >= 1);
  assert.equal(c1.reps, 1);
  const c2 = review(c1, 4);
  assert.ok(c2.interval >= 6);
  const cReset = review(c2, 1);
  assert.equal(cReset.reps, 0);
  assert.equal(cReset.interval, 1);
});
