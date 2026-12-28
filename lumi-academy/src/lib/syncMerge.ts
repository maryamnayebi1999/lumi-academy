export interface OutboxEntry {
  key: string;
  op: 'upsert' | 'delete';
  store: string;
  itemId: string;
  clientUpdatedAt: string;
}

export interface RemoteSyncRecord {
  id: string;
  store: string;
  itemId: string;
  data: Record<string, any>;
  clientUpdatedAt: string;
}

export interface MergeOutcome {
  toWriteLocal: Array<{ store: string; item: any }>;
  toDeleteLocal: Array<{ store: string; itemId: string }>;
  toPushCloud: Array<{ store: string; item: any; clientUpdatedAt: string }>;
}

/**
 * Produces a deterministic, Firestore-safe record document ID from store + itemId.
 * Matches ^[a-zA-Z0-9_\-]+$ with maxLength 128.
 */
export function makeCloudRecordId(store: string, itemId: string): string {
  const safeStore = String(store).replace(/[^a-zA-Z0-9_\-]/g, '_').slice(0, 24);
  const rawItem = String(itemId);
  const safeItem = rawItem.replace(/[^a-zA-Z0-9_\-]/g, '_');
  const combined = `${safeStore}__${safeItem}`;
  if (combined.length <= 128 && /^[a-zA-Z0-9_\-]+$/.test(combined)) {
    return combined;
  }
  // Stable deterministic FNV-1a hash suffix if itemId had special chars or exceeded length
  let hash = 2166136261;
  for (let i = 0; i < rawItem.length; i++) {
    hash ^= rawItem.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const suffix = (hash >>> 0).toString(36);
  return `${safeStore}__${safeItem.slice(0, 90)}_${suffix}`.slice(0, 128);
}

/**
 * Recursively sanitizes an object so it conforms to Firestore native map rules:
 * - Drops `undefined`, functions, symbols, Blob instances, and oversized data URLs (> 32KB)
 * - Caps string values safely to prevent hitting Firestore 1MB doc limits
 * - Never stores base64 binary blobs
 */
export function sanitizeForFirestore(value: any, depth = 0): any {
  if (value === undefined) return undefined;
  if (value === null) return null;
  if (depth > 8) return null;

  if (typeof value === 'boolean') return value;
  if (typeof value === 'number') return Number.isFinite(value) ? value : 0;
  if (typeof value === 'string') {
    if (value.startsWith('data:') && value.length > 32768) {
      return '[local-binary-omitted]';
    }
    return value.length > 60000 ? value.slice(0, 60000) : value;
  }

  if (typeof Blob !== 'undefined' && value instanceof Blob) {
    return undefined;
  }
  if (value instanceof Date) {
    return value.toISOString();
  }

  if (Array.isArray(value)) {
    const out: any[] = [];
    const maxArr = Math.min(value.length, 250);
    for (let i = 0; i < maxArr; i++) {
      const cleaned = sanitizeForFirestore(value[i], depth + 1);
      if (cleaned !== undefined) out.push(cleaned);
    }
    return out;
  }

  if (typeof value === 'object') {
    const out: Record<string, any> = {};
    const keys = Object.keys(value);
    const maxKeys = Math.min(keys.length, 80);
    for (let i = 0; i < maxKeys; i++) {
      const k = keys[i];
      if (!k || k === 'blob' || k === 'blobData') continue;
      const v = value[k];
      if (v === undefined || typeof v === 'function' || typeof v === 'symbol') continue;
      if (typeof Blob !== 'undefined' && v instanceof Blob) continue;
      const cleaned = sanitizeForFirestore(v, depth + 1);
      if (cleaned !== undefined) out[k] = cleaned;
    }
    return out;
  }

  return undefined;
}

export function getItemTimestampMs(item: any): number {
  if (!item) return 0;
  const candidate = item.updatedAt || item.clientUpdatedAt || item.createdAt || item.created || item.date;
  if (typeof candidate === 'number' && Number.isFinite(candidate)) return candidate;
  if (typeof candidate === 'string' && candidate.trim()) {
    const parsed = Date.parse(candidate);
    if (!Number.isNaN(parsed)) return parsed;
  }
  return 0;
}

/**
 * Computes a lossless bidirectional merge between local IndexedDB records,
 * pending offline outbox mutations, and remote Firestore records.
 *
 * CRITICAL GUARANTEE:
 * - Local items pending in the offline `outbox` are NEVER overwritten or deleted by server state.
 * - Local items created offline that are not yet on the server are NEVER deleted; instead they are scheduled for upload.
 * - Unmodified initial seed items (`seeded === true && !done` and not in outbox) are not unnecessarily pushed.
 */
export function computeBidirectionalMerge(params: {
  localByStore: Record<string, any[]>;
  remoteRecords: RemoteSyncRecord[];
  outbox: Record<string, OutboxEntry>;
}): MergeOutcome {
  const { localByStore, remoteRecords, outbox } = params;
  const toWriteLocal: Array<{ store: string; item: any }> = [];
  const toDeleteLocal: Array<{ store: string; itemId: string }> = [];
  const toPushCloud: Array<{ store: string; item: any; clientUpdatedAt: string }> = [];

  const localMap = new Map<string, { store: string; item: any }>();
  for (const [store, items] of Object.entries(localByStore)) {
    for (const item of items || []) {
      if (!item || typeof item.id !== 'string') continue;
      localMap.set(`${store}:${item.id}`, { store, item });
    }
  }

  const remoteMap = new Map<string, RemoteSyncRecord>();
  for (const rec of remoteRecords) {
    if (!rec || !rec.store || !rec.itemId) continue;
    remoteMap.set(`${rec.store}:${rec.itemId}`, rec);
  }

  // 1. Reconcile remote records against local + outbox
  for (const [key, rec] of remoteMap.entries()) {
    const pending = outbox[key];
    if (pending) {
      // Pending offline edit/delete MUST win over server copy to prevent erasing offline work!
      if (pending.op === 'upsert') {
        const localEntry = localMap.get(key);
        if (localEntry) {
          toPushCloud.push({
            store: localEntry.store,
            item: localEntry.item,
            clientUpdatedAt: pending.clientUpdatedAt || new Date().toISOString(),
          });
        }
      }
      continue;
    }

    const localEntry = localMap.get(key);
    const remoteItem = { ...rec.data, id: rec.itemId };
    const remoteTs = Math.max(Date.parse(rec.clientUpdatedAt || '') || 0, getItemTimestampMs(remoteItem));

    if (!localEntry) {
      toWriteLocal.push({ store: rec.store, item: remoteItem });
    } else {
      const localTs = getItemTimestampMs(localEntry.item);
      if (remoteTs > localTs) {
        // Preserve local blob if remote omitted binary blob for docs
        const merged =
          rec.store === 'docs' && localEntry.item.blob
            ? { ...remoteItem, blob: localEntry.item.blob }
            : remoteItem;
        toWriteLocal.push({ store: rec.store, item: merged });
      } else if (localTs > remoteTs) {
        toPushCloud.push({
          store: localEntry.store,
          item: localEntry.item,
          clientUpdatedAt: new Date(localTs).toISOString(),
        });
      }
    }
  }

  // 2. Preserve local-only records (offline creations or pre-login work) and push them to cloud
  for (const [key, localEntry] of localMap.entries()) {
    if (remoteMap.has(key)) continue;

    const pending = outbox[key];
    if (pending?.op === 'delete') {
      continue;
    }

    const item = localEntry.item;
    // Skip untouched initial seed data unless explicitly queued in outbox or completed/modified by user
    const isUntouchedSeed =
      item.seeded === true &&
      !item.done &&
      !item.userModified &&
      !pending;

    if (isUntouchedSeed) {
      continue;
    }

    toPushCloud.push({
      store: localEntry.store,
      item,
      clientUpdatedAt: pending?.clientUpdatedAt || item.updatedAt || new Date().toISOString(),
    });
  }

  return { toWriteLocal, toDeleteLocal, toPushCloud };
}
