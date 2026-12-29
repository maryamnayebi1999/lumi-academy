import { openDB } from 'idb';
import { useEffect, useState } from 'react';
import type { OutboxEntry } from '../lib/syncMerge';

export const STORES = [
  'lessons',
  'cards',
  'docs',
  'questions',
  'results',
  'mistakes',
  'history',
  'tasks',
  'sessions',
  'notes',
  'habits',
  'curriculum',
  'articles',
  'reports',
] as const;
export type StoreName = (typeof STORES)[number];

const OUTBOX_KEY = 'lumi.syncOutbox.v1';
const ACCOUNT_DIRTY_KEY = 'lumi.accountDirtyAt.v1';

const dbp = openDB('lumi-academy', 2, {
  upgrade(db) {
    STORES.forEach((s) => {
      if (!db.objectStoreNames.contains(s)) {
        db.createObjectStore(s, { keyPath: 'id' });
      }
    });
  },
});

export const uid = () =>
  globalThis.crypto && 'randomUUID' in globalThis.crypto
    ? globalThis.crypto.randomUUID()
    : Date.now().toString(36) + Math.random().toString(36).slice(2);

const emit = () => window.dispatchEvent(new Event('lumi-change'));
export const emitSyncNeeded = () => window.dispatchEvent(new Event('lumi-sync-needed'));

export function getSyncOutbox(): Record<string, OutboxEntry> {
  try {
    const raw = localStorage.getItem(OUTBOX_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function saveSyncOutbox(outbox: Record<string, OutboxEntry>) {
  try {
    localStorage.setItem(OUTBOX_KEY, JSON.stringify(outbox));
  } catch {
    /* ignore storage quota errors */
  }
}

export function recordOutboxMutation(
  op: 'upsert' | 'delete',
  store: StoreName,
  itemId: string,
  clientUpdatedAt = new Date().toISOString()
) {
  if (!itemId) return;
  const key = `${store}:${itemId}`;
  const outbox = getSyncOutbox();
  outbox[key] = { key, op, store, itemId, clientUpdatedAt };
  saveSyncOutbox(outbox);
}

export function clearOutboxKeys(keys: string[]) {
  if (!keys.length) return;
  const outbox = getSyncOutbox();
  let changed = false;
  for (const k of keys) {
    if (k in outbox) {
      delete outbox[k];
      changed = true;
    }
  }
  if (changed) saveSyncOutbox(outbox);
}

export function markAccountDirty(ts = new Date().toISOString()) {
  try {
    localStorage.setItem(ACCOUNT_DIRTY_KEY, ts);
  } catch {
    /* ignore */
  }
  emitSyncNeeded();
}

export function getAccountDirtyAt(): string | null {
  try {
    return localStorage.getItem(ACCOUNT_DIRTY_KEY);
  } catch {
    return null;
  }
}

export function clearAccountDirty() {
  try {
    localStorage.removeItem(ACCOUNT_DIRTY_KEY);
  } catch {
    /* ignore */
  }
}

export async function all<T = any>(s: StoreName): Promise<T[]> {
  return (await dbp).getAll(s) as Promise<T[]>;
}

export async function getOne<T = any>(s: StoreName, id: string): Promise<T | undefined> {
  return (await dbp).get(s, id) as Promise<T | undefined>;
}

export async function getAllStoresSnapshot(): Promise<Record<StoreName, any[]>> {
  const entries = await Promise.all(STORES.map(async (s) => [s, await all(s)] as const));
  return Object.fromEntries(entries) as Record<StoreName, any[]>;
}

function withTimestamp(v: any, markModified = true) {
  const now = new Date().toISOString();
  return {
    ...v,
    updatedAt: v?.updatedAt || now,
    ...(markModified ? { userModified: true } : {}),
  };
}

export async function put(s: StoreName, v: any) {
  const stamped = { ...v, updatedAt: new Date().toISOString(), userModified: true };
  await (await dbp).put(s, stamped);
  if (typeof stamped.id === 'string') {
    recordOutboxMutation('upsert', s, stamped.id, stamped.updatedAt);
  }
  emit();
  emitSyncNeeded();
}

export async function putMany(s: StoreName, vs: any[]) {
  if (!vs.length) return;
  const now = new Date().toISOString();
  const db = await dbp;
  const tx = db.transaction(s, 'readwrite');
  for (const v of vs) {
    const stamped = { ...v, updatedAt: now, userModified: true };
    tx.store.put(stamped);
    if (typeof stamped.id === 'string') {
      recordOutboxMutation('upsert', s, stamped.id, now);
    }
  }
  await tx.done;
  emit();
  emitSyncNeeded();
}

/** Writes directly to local IndexedDB without queuing a cloud push (for seed data & remote pulls). */
export async function putLocalOnly(s: StoreName, v: any) {
  await (await dbp).put(s, withTimestamp(v, false));
  emit();
}

export async function putManyLocalOnly(s: StoreName, vs: any[]) {
  if (!vs.length) return;
  const db = await dbp;
  const tx = db.transaction(s, 'readwrite');
  for (const v of vs) tx.store.put(v);
  await tx.done;
  emit();
}

export async function del(s: StoreName, id: string) {
  await (await dbp).delete(s, id);
  recordOutboxMutation('delete', s, id, new Date().toISOString());
  emit();
  emitSyncNeeded();
}

export async function clearStore(s: StoreName) {
  await (await dbp).clear(s);
  emit();
}

export function useStore<T = any>(s: StoreName): T[] {
  const [items, setItems] = useState<T[]>([]);
  useEffect(() => {
    let alive = true;
    const load = () =>
      all<T>(s)
        .then((v) => alive && setItems(v))
        .catch(() => alive && setItems([]));
    load();
    window.addEventListener('lumi-change', load);
    return () => {
      alive = false;
      window.removeEventListener('lumi-change', load);
    };
  }, [s]);
  return items;
}

const blobToDataUrl = (b: Blob) =>
  new Promise<string>((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(String(r.result));
    r.onerror = rej;
    r.readAsDataURL(b);
  });

export async function exportAll(): Promise<string> {
  const out: Record<string, any> = {
    app: 'lumi-academy',
    version: 2,
    exportedAt: new Date().toISOString(),
    stores: {},
    prefs: {},
  };
  for (const s of STORES) {
    const items = await all<any>(s);
    out.stores[s] = await Promise.all(
      items.map(async (it) => {
        if (s === 'docs' && it.blob instanceof Blob) {
          const { blob, ...rest } = it;
          return { ...rest, blobData: await blobToDataUrl(blob) };
        }
        return it;
      })
    );
  }
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i)!;
    if (k.startsWith('lumi.')) out.prefs[k] = localStorage.getItem(k);
  }
  return JSON.stringify(out);
}

export async function importAll(json: string) {
  let data: any;
  try {
    data = JSON.parse(json);
  } catch {
    throw new Error('Invalid JSON file');
  }
  if (!data || data.app !== 'lumi-academy' || typeof data.stores !== 'object') {
    throw new Error('Not a LUMI backup file');
  }
  for (const s of STORES) {
    if (!(s in data.stores)) continue;
    const items: any[] = Array.isArray(data.stores[s]) ? data.stores[s] : [];
    const fixed: any[] = [];
    for (const it of items) {
      if (!it || typeof it.id !== 'string') continue;
      if (s === 'docs' && typeof it.blobData === 'string') {
        try {
          const blob = await (await fetch(it.blobData)).blob();
          const { blobData, ...rest } = it;
          fixed.push({ ...rest, blob });
          continue;
        } catch {
          /* skip blob */
        }
      }
      fixed.push(it);
    }
    await clearStore(s);
    await putMany(s, fixed);
  }
  if (data.prefs) {
    Object.entries(data.prefs).forEach(
      ([k, v]) => k.startsWith('lumi.') && localStorage.setItem(k, String(v))
    );
    markAccountDirty();
  }
}

export async function resetAll() {
  for (const s of STORES) await clearStore(s);
  try {
    localStorage.removeItem('lumi.seeded.v2');
    localStorage.removeItem('lumi.seeded.v3');
    localStorage.removeItem('lumi.seeded.v4');
    localStorage.removeItem('lumi.seeded.v5');
    localStorage.removeItem('lumi.profile.v1');
    localStorage.removeItem('lumi.daily.v1');
    localStorage.removeItem(OUTBOX_KEY);
    localStorage.removeItem(ACCOUNT_DIRTY_KEY);
  } catch {
    /* ignore */
  }
}

export async function ensureSeedData(seed: {
  lessons: any[];
  questions: any[];
  cards: any[];
  curriculum?: any[];
  sources?: any[];
}) {
  try {
    if (localStorage.getItem('lumi.seeded.v2') !== '1') {
      const existingLessons = await all('lessons');
      const existingQuestions = await all('questions');
      const existingCards = await all('cards');
      if (existingLessons.length === 0 && seed.lessons.length > 0) {
        await putManyLocalOnly('lessons', seed.lessons);
      }
      if (existingQuestions.length === 0 && seed.questions.length > 0) {
        await putManyLocalOnly('questions', seed.questions);
      }
      if (existingCards.length === 0 && seed.cards.length > 0) {
        await putManyLocalOnly('cards', seed.cards);
      }
      localStorage.setItem('lumi.seeded.v2', '1');
    }

    if (localStorage.getItem('lumi.seeded.v3') !== '1') {
      if (seed.curriculum?.length) {
        const existingCur = await all<any>('curriculum');
        const curIds = new Set(existingCur.map((c) => c.id));
        const missingCur = seed.curriculum.filter((c) => !curIds.has(c.id));
        if (missingCur.length) await putManyLocalOnly('curriculum', missingCur);
      }
      if (seed.sources?.length) {
        const existingDocs = await all<any>('docs');
        const docIds = new Set(existingDocs.map((d) => d.id));
        const missingDocs = seed.sources.filter((d) => !docIds.has(d.id));
        if (missingDocs.length) await putManyLocalOnly('docs', missingDocs);
      }
      localStorage.setItem('lumi.seeded.v3', '1');
    }

    if (localStorage.getItem('lumi.seeded.v4') !== '1' && seed.lessons.length > 0) {
      const existingLessons = await all<any>('lessons');
      const byId = new Map(existingLessons.map((l) => [l.id, l]));
      const toPut: any[] = [];
      for (const sl of seed.lessons) {
        const cur = byId.get(sl.id);
        if (!cur) {
          toPut.push(sl);
        } else if (cur.seeded && !cur.done && !cur.userModified) {
          toPut.push({ ...sl, id: cur.id, done: cur.done, created: cur.created || sl.created });
        }
      }
      if (toPut.length > 0) await putManyLocalOnly('lessons', toPut);
      localStorage.setItem('lumi.seeded.v4', '1');
    }

    if (localStorage.getItem('lumi.seeded.v5') !== '1') {
      const fixSeedSub = async (storeName: StoreName, id: string, system: string, sub: string) => {
        const cur = await getOne<any>(storeName, id);
        if (cur && cur.seeded && !cur.userModified && (cur.system !== system || cur.sub !== sub)) {
          await putLocalOnly(storeName, { ...cur, system, sub });
        }
      };
      await fixSeedSub('lessons', 'seed-lesson-react', 'programming', 'git');
      await fixSeedSub('questions', 'seed-q-5', 'programming', 'git');
      await fixSeedSub('cards', 'seed-c-6', 'programming', 'git');
      await fixSeedSub('questions', 'seed-q-7', 'biomedical', 'exp-design');
      await fixSeedSub('cards', 'seed-c-8', 'biomedical', 'exp-design');
      localStorage.setItem('lumi.seeded.v5', '1');
    }
  } catch {
    // ignore seed errors in restricted storage environments
  }
}
