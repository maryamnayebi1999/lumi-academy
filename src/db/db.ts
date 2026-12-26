import { openDB } from 'idb';
import { useEffect, useState } from 'react';

export const STORES = ['lessons','cards','docs','questions','results','mistakes','history','tasks','sessions','notes','habits'] as const;
export type StoreName = (typeof STORES)[number];

const dbp = openDB('lumi-academy', 1, {
  upgrade(db) { STORES.forEach((s) => db.createObjectStore(s, { keyPath: 'id' })); },
});

export const uid = () =>
  (globalThis.crypto && 'randomUUID' in globalThis.crypto) ? globalThis.crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2);

const emit = () => window.dispatchEvent(new Event('lumi-change'));

export async function all<T = any>(s: StoreName): Promise<T[]> { return (await dbp).getAll(s) as Promise<T[]>; }
export async function put(s: StoreName, v: any) { await (await dbp).put(s, v); emit(); }
export async function putMany(s: StoreName, vs: any[]) {
  const db = await dbp; const tx = db.transaction(s, 'readwrite');
  for (const v of vs) tx.store.put(v);
  await tx.done; emit();
}
export async function del(s: StoreName, id: string) { await (await dbp).delete(s, id); emit(); }
export async function clearStore(s: StoreName) { await (await dbp).clear(s); emit(); }

export function useStore<T = any>(s: StoreName): T[] {
  const [items, setItems] = useState<T[]>([]);
  useEffect(() => {
    let alive = true;
    const load = () => all<T>(s).then((v) => alive && setItems(v)).catch(() => alive && setItems([]));
    load();
    window.addEventListener('lumi-change', load);
    return () => { alive = false; window.removeEventListener('lumi-change', load); };
  }, [s]);
  return items;
}

const blobToDataUrl = (b: Blob) => new Promise<string>((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result)); r.onerror = rej; r.readAsDataURL(b); });

export async function exportAll(): Promise<string> {
  const out: Record<string, any> = { app: 'lumi-academy', version: 1, exportedAt: new Date().toISOString(), stores: {}, prefs: {} };
  for (const s of STORES) {
    const items = await all<any>(s);
    out.stores[s] = await Promise.all(items.map(async (it) => {
      if (s === 'docs' && it.blob instanceof Blob) { const { blob, ...rest } = it; return { ...rest, blobData: await blobToDataUrl(blob) }; }
      return it;
    }));
  }
  for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i)!; if (k.startsWith('lumi.')) out.prefs[k] = localStorage.getItem(k); }
  return JSON.stringify(out);
}

export async function importAll(json: string) {
  let data: any;
  try { data = JSON.parse(json); } catch { throw new Error('Invalid JSON file'); }
  if (!data || data.app !== 'lumi-academy' || typeof data.stores !== 'object') throw new Error('Not a LUMI backup file');
  for (const s of STORES) {
    const items: any[] = Array.isArray(data.stores[s]) ? data.stores[s] : [];
    const fixed: any[] = [];
    for (const it of items) {
      if (!it || typeof it.id !== 'string') continue;
      if (s === 'docs' && typeof it.blobData === 'string') {
        try { const blob = await (await fetch(it.blobData)).blob(); const { blobData, ...rest } = it; fixed.push({ ...rest, blob }); continue; } catch { /* skip blob */ }
      }
      fixed.push(it);
    }
    await clearStore(s); await putMany(s, fixed);
  }
  if (data.prefs) Object.entries(data.prefs).forEach(([k, v]) => k.startsWith('lumi.') && localStorage.setItem(k, String(v)));
}

export async function resetAll() {
  for (const s of STORES) await clearStore(s);
  try { localStorage.removeItem('lumi.seeded.v2'); } catch { /* ignore */ }
}

export async function ensureSeedData(seed: {
  lessons: any[];
  questions: any[];
  cards: any[];
}) {
  try {
    if (localStorage.getItem('lumi.seeded.v2') === '1') return;
    const existingLessons = await all('lessons');
    const existingQuestions = await all('questions');
    const existingCards = await all('cards');
    if (existingLessons.length === 0 && seed.lessons.length > 0) {
      await putMany('lessons', seed.lessons);
    }
    if (existingQuestions.length === 0 && seed.questions.length > 0) {
      await putMany('questions', seed.questions);
    }
    if (existingCards.length === 0 && seed.cards.length > 0) {
      await putMany('cards', seed.cards);
    }
    localStorage.setItem('lumi.seeded.v2', '1');
  } catch {
    // ignore seed errors in restricted storage environments
  }
}

