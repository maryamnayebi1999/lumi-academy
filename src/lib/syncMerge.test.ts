import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeBidirectionalMerge,
  makeCloudRecordId,
  sanitizeForFirestore,
} from './syncMerge';

test('makeCloudRecordId produces valid deterministic IDs within Firestore limits', () => {
  const id1 = makeCloudRecordId('notes', 'note-123');
  assert.equal(id1, 'notes__note-123');
  assert.match(id1, /^[a-zA-Z0-9_\-]+$/);

  const longId = makeCloudRecordId('docs', 'very/weird:id with spaces ' + 'x'.repeat(200));
  assert.ok(longId.length <= 128);
  assert.match(longId, /^[a-zA-Z0-9_\-]+$/);
});

test('sanitizeForFirestore strips blobs, huge base64 data URLs, and undefined values', () => {
  const hugeDataUrl = 'data:application/pdf;base64,' + 'A'.repeat(40000);
  const cleaned = sanitizeForFirestore({
    id: 'doc-1',
    title: 'Stem Cells PDF',
    blob: { fakeBlob: true },
    blobData: 'should-omit',
    preview: hugeDataUrl,
    extra: undefined,
    tags: ['cell', undefined, 'phd'],
  });

  assert.equal(cleaned.id, 'doc-1');
  assert.equal(cleaned.title, 'Stem Cells PDF');
  assert.equal('blob' in cleaned, false);
  assert.equal('blobData' in cleaned, false);
  assert.equal('extra' in cleaned, false);
  assert.equal(cleaned.preview, '[local-binary-omitted]');
  assert.deepEqual(cleaned.tags, ['cell', 'phd']);
});

test('computeBidirectionalMerge NEVER deletes items created offline when going back online', () => {
  const outcome = computeBidirectionalMerge({
    localByStore: {
      notes: [
        { id: 'offline-note-1', title: 'Created Offline', updatedAt: '2026-12-28T10:00:00.000Z' },
        { id: 'prelogin-note-2', title: 'Created Before Login', updatedAt: '2026-12-28T09:00:00.000Z' },
      ],
      lessons: [
        { id: 'seed-lesson-1', title: 'Seeded Lesson', seeded: true, done: false },
      ],
    },
    remoteRecords: [
      {
        id: 'notes__cloud-note-1',
        store: 'notes',
        itemId: 'cloud-note-1',
        data: { id: 'cloud-note-1', title: 'From Another Device' },
        clientUpdatedAt: '2026-12-28T08:00:00.000Z',
      },
    ],
    outbox: {
      'notes:offline-note-1': {
        key: 'notes:offline-note-1',
        op: 'upsert',
        store: 'notes',
        itemId: 'offline-note-1',
        clientUpdatedAt: '2026-12-28T10:00:00.000Z',
      },
    },
  });

  // Never deletes local offline items
  assert.equal(outcome.toDeleteLocal.length, 0);
  // Pulls cloud-note-1 to local
  assert.equal(outcome.toWriteLocal.length, 1);
  assert.equal(outcome.toWriteLocal[0].item.id, 'cloud-note-1');
  // Uploads both offline-note-1 and prelogin-note-2, skips untouched seed-lesson-1
  const pushedIds = outcome.toPushCloud.map((p) => p.item.id).sort();
  assert.deepEqual(pushedIds, ['offline-note-1', 'prelogin-note-2']);
});

test('computeBidirectionalMerge protects pending offline edits against older or newer server snapshots', () => {
  const outcome = computeBidirectionalMerge({
    localByStore: {
      tasks: [
        { id: 't1', title: 'Offline Updated Title', done: true, updatedAt: '2026-12-28T10:00:00.000Z' },
      ],
    },
    remoteRecords: [
      {
        id: 'tasks__t1',
        store: 'tasks',
        itemId: 't1',
        data: { id: 't1', title: 'Stale Server Title', done: false },
        clientUpdatedAt: '2026-12-28T10:05:00.000Z', // even if server clock was slightly ahead
      },
    ],
    outbox: {
      'tasks:t1': {
        key: 'tasks:t1',
        op: 'upsert',
        store: 'tasks',
        itemId: 't1',
        clientUpdatedAt: '2026-12-28T10:00:00.000Z',
      },
    },
  });

  assert.equal(outcome.toWriteLocal.length, 0);
  assert.equal(outcome.toPushCloud.length, 1);
  assert.equal(outcome.toPushCloud[0].item.title, 'Offline Updated Title');
});
