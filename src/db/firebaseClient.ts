import { useEffect, useState } from 'react';
import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  onAuthStateChanged,
  User,
} from 'firebase/auth';
import {
  initializeFirestore,
  getFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  collection,
  query,
  where,
  limit,
  serverTimestamp,
  Firestore,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import { DEFAULT_LEARNER_PROFILE } from '../data/personalCurriculum';
import {
  clearAccountDirty,
  clearOutboxKeys,
  getAccountDirtyAt,
  getAllStoresSnapshot,
  getOne,
  getSyncOutbox,
  putManyLocalOnly,
  STORES,
  StoreName,
} from './db';
import { getXP, setXP } from '../lib/aiBus';
import {
  computeBidirectionalMerge,
  makeCloudRecordId,
  RemoteSyncRecord,
  sanitizeForFirestore,
} from '../lib/syncMerge';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

let dbInstance: Firestore;
try {
  dbInstance = initializeFirestore(
    app,
    {
      localCache: persistentLocalCache({
        tabManager: persistentMultipleTabManager(),
      }),
    },
    firebaseConfig.firestoreDatabaseId
  );
} catch {
  dbInstance = getFirestore(app, firebaseConfig.firestoreDatabaseId);
}
export const db = dbInstance;

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.warn('Firestore offline or check Firebase configuration:', error.message);
    }
  }
}

if (typeof window !== 'undefined') {
  testConnection();
}

export type SyncStatus = 'idle' | 'syncing' | 'synced' | 'offline' | 'error';

export interface CloudSyncSnapshot {
  authReady: boolean;
  user: User | null;
  online: boolean;
  status: SyncStatus;
  pendingCount: number;
  lastSyncedAt: string | null;
  errorMessage: string | null;
}

const LAST_SYNC_KEY = 'lumi.lastSyncedAt.v1';
const OFFLINE_XP_DELTA_KEY = 'lumi.offlineXpDelta.v1';

let syncState: CloudSyncSnapshot = {
  authReady: false,
  user: auth.currentUser,
  online: typeof navigator !== 'undefined' ? navigator.onLine : true,
  status: typeof navigator !== 'undefined' && !navigator.onLine ? 'offline' : 'idle',
  pendingCount: typeof window !== 'undefined' ? Object.keys(getSyncOutbox()).length : 0,
  lastSyncedAt: typeof window !== 'undefined' ? localStorage.getItem(LAST_SYNC_KEY) : null,
  errorMessage: null,
};

const listeners = new Set<(s: CloudSyncSnapshot) => void>();
function emitSyncState(patch: Partial<CloudSyncSnapshot> = {}) {
  syncState = {
    ...syncState,
    pendingCount: Object.keys(getSyncOutbox()).length,
    ...patch,
  };
  listeners.forEach((fn) => fn(syncState));
}

export function getCloudSyncState(): CloudSyncSnapshot {
  return syncState;
}

export function useCloudSyncState(): CloudSyncSnapshot {
  const [state, setState] = useState<CloudSyncSnapshot>(syncState);
  useEffect(() => {
    listeners.add(setState);
    setState(syncState);
    return () => {
      listeners.delete(setState);
    };
  }, []);
  return state;
}

function readLocalProfile(): Record<string, any> {
  try {
    const raw = localStorage.getItem('lumi.profile.v1');
    if (raw) {
      return sanitizeForFirestore({ ...DEFAULT_LEARNER_PROFILE, ...JSON.parse(raw) });
    }
  } catch {
    /* ignore */
  }
  return sanitizeForFirestore(DEFAULT_LEARNER_PROFILE);
}

function readLocalPrefs(): Record<string, string> {
  const prefs: Record<string, string> = {};
  const excluded = new Set([
    'lumi.syncOutbox.v1',
    'lumi.accountDirtyAt.v1',
    'lumi.lastSyncedAt.v1',
    'lumi.offlineXpDelta.v1',
    'lumi.profile.v1',
    'lumi.daily.v1',
    'lumi.xp',
  ]);
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith('lumi.') && !excluded.has(k)) {
        const val = localStorage.getItem(k);
        if (val !== null && val.length <= 2000) {
          prefs[k] = val;
        }
      }
      if (Object.keys(prefs).length >= 55) break;
    }
  } catch {
    /* ignore */
  }
  return prefs;
}

function readLocalDailyBundle(): Record<string, any> | undefined {
  try {
    const raw = localStorage.getItem('lumi.daily.v1');
    if (!raw) return undefined;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object') {
      return sanitizeForFirestore(parsed);
    }
  } catch {
    /* ignore */
  }
  return undefined;
}

async function ensureAndMergeUserAccount(user: User): Promise<void> {
  const uid = user.uid;
  const userPath = `users/${uid}`;
  const userRef = doc(db, 'users', uid);

  let snap;
  try {
    snap = await getDoc(userRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, userPath);
  }

  const nowIso = new Date().toISOString();
  const localProfile = readLocalProfile();
  const localPrefs = readLocalPrefs();
  const localDaily = readLocalDailyBundle();
  const localXp = getXP();
  const localDirtyAt = getAccountDirtyAt();
  const offlineXpDelta = Number(localStorage.getItem(OFFLINE_XP_DELTA_KEY) || '0') || 0;

  if (!snap.exists()) {
    const createPayload: Record<string, any> = {
      uid,
      email: (user.email || '').slice(0, 254),
      displayName: (user.displayName || '').slice(0, 120),
      photoURL: (user.photoURL || '').slice(0, 1000),
      xp: Math.max(0, localXp),
      profile: Object.keys(localProfile).length ? localProfile : { nameFa: 'یادگیرنده LUMI' },
      prefs: localPrefs,
      clientUpdatedAt: localDirtyAt || nowIso,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (localDaily && Object.keys(localDaily).length > 0) {
      createPayload.dailyBundle = localDaily;
    }

    try {
      await setDoc(userRef, createPayload);
      clearAccountDirty();
      localStorage.removeItem(OFFLINE_XP_DELTA_KEY);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, userPath);
    }
    return;
  }

  const remote = snap.data() || {};
  const remoteUpdatedMs = Date.parse(remote.clientUpdatedAt || '') || 0;
  const localDirtyMs = localDirtyAt ? Date.parse(localDirtyAt) || Date.now() : 0;

  // XP: never lose offline XP! Combine safely.
  const remoteXp = typeof remote.xp === 'number' ? remote.xp : 0;
  const mergedXp = offlineXpDelta > 0 ? Math.max(localXp, remoteXp + offlineXpDelta) : Math.max(localXp, remoteXp);
  if (mergedXp !== localXp) {
    setXP(mergedXp);
  }

  let nextProfile = localProfile;
  let nextPrefs = localPrefs;
  let nextDaily = localDaily;

  // If server account state is newer and local wasn't edited offline, pull profile & prefs
  if (remoteUpdatedMs > localDirtyMs) {
    if (remote.profile && typeof remote.profile === 'object') {
      nextProfile = sanitizeForFirestore({ ...DEFAULT_LEARNER_PROFILE, ...remote.profile });
      try {
        localStorage.setItem('lumi.profile.v1', JSON.stringify(nextProfile));
      } catch {
        /* ignore */
      }
    }
    if (remote.prefs && typeof remote.prefs === 'object') {
      const mergedPrefs: Record<string, string> = { ...localPrefs };
      for (const [k, v] of Object.entries(remote.prefs)) {
        if (k.startsWith('lumi.') && typeof v === 'string') {
          mergedPrefs[k] = v;
          try {
            localStorage.setItem(k, v);
          } catch {
            /* ignore */
          }
        }
      }
      nextPrefs = mergedPrefs;
      window.dispatchEvent(new Event('lumi-pref'));
    }
    if (remote.dailyBundle && typeof remote.dailyBundle === 'object') {
      nextDaily = sanitizeForFirestore(remote.dailyBundle);
      try {
        localStorage.setItem('lumi.daily.v1', JSON.stringify(nextDaily));
      } catch {
        /* ignore */
      }
    }
  } else if (localDirtyMs > 0 || mergedXp !== remoteXp) {
    // Merge prefs conservatively (keep existing remote prefs not overridden locally)
    if (remote.prefs && typeof remote.prefs === 'object') {
      nextPrefs = { ...(remote.prefs as Record<string, string>), ...localPrefs };
    }
  }

  const shouldPushAccount =
    localDirtyMs > 0 ||
    mergedXp !== remoteXp ||
    (user.email && user.email !== remote.email) ||
    !remote.clientUpdatedAt;

  if (shouldPushAccount) {
    const updatePayload: Record<string, any> = {
      email: (user.email || remote.email || '').slice(0, 254),
      displayName: (user.displayName || remote.displayName || '').slice(0, 120),
      photoURL: (user.photoURL || remote.photoURL || '').slice(0, 1000),
      xp: mergedXp,
      profile: nextProfile,
      prefs: nextPrefs,
      clientUpdatedAt: localDirtyAt || nowIso,
      updatedAt: serverTimestamp(),
    };
    if (nextDaily && Object.keys(nextDaily).length > 0) {
      updatePayload.dailyBundle = nextDaily;
    }

    try {
      await updateDoc(userRef, updatePayload);
      clearAccountDirty();
      localStorage.removeItem(OFFLINE_XP_DELTA_KEY);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, userPath);
    }
  }
}

let activeSyncPromise: Promise<boolean> | null = null;
let syncDebounceTimer: number | null = null;

export async function runFullBidirectionalSync(targetUser?: User | null): Promise<boolean> {
  const user = targetUser ?? auth.currentUser;
  if (!user) return false;
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    emitSyncState({ online: false, status: 'offline' });
    return false;
  }

  if (activeSyncPromise) return activeSyncPromise;

  activeSyncPromise = (async () => {
    emitSyncState({ status: 'syncing', errorMessage: null, online: true });

    try {
      // 1. Ensure parent user account exists and merge profile/XP/prefs cleanly
      await ensureAndMergeUserAccount(user);

      // 2. Fetch existing cloud records for this user (bounded query)
      const uid = user.uid;
      const recordsColPath = `users/${uid}/records`;
      let snapshot;
      try {
        const q = query(
          collection(db, 'users', uid, 'records'),
          where('ownerId', '==', uid),
          limit(500)
        );
        snapshot = await getDocs(q);
      } catch (error) {
        handleFirestoreError(error, OperationType.LIST, recordsColPath);
      }

      const remoteRecords: RemoteSyncRecord[] = [];
      const existingRemoteRecordIds = new Set<string>();
      snapshot.forEach((d) => {
        const val = d.data();
        if (val && typeof val.store === 'string' && typeof val.itemId === 'string') {
          existingRemoteRecordIds.add(d.id);
          remoteRecords.push({
            id: d.id,
            store: val.store,
            itemId: val.itemId,
            data: val.data || {},
            clientUpdatedAt: val.clientUpdatedAt || '',
          });
        }
      });

      // 3. Gather local IndexedDB snapshot & pending offline outbox
      const localByStore = await getAllStoresSnapshot();
      const outbox = getSyncOutbox();

      // 4. Compute lossless merge (offline additions & outbox edits are strictly preserved)
      const outcome = computeBidirectionalMerge({
        localByStore,
        remoteRecords,
        outbox,
      });

      // 5. Apply remote additions/updates into local IndexedDB without overwriting offline work
      if (outcome.toWriteLocal.length > 0) {
        const grouped = new Map<StoreName, any[]>();
        for (const entry of outcome.toWriteLocal) {
          if (!STORES.includes(entry.store as StoreName)) continue;
          const st = entry.store as StoreName;
          if (!grouped.has(st)) grouped.set(st, []);
          grouped.get(st)!.push(entry.item);
        }
        for (const [st, items] of grouped.entries()) {
          await putManyLocalOnly(st, items);
        }
      }

      // 6. Push pending & local-only records up to Firestore
      const completedOutboxKeys: string[] = [];
      for (const pushItem of outcome.toPushCloud) {
        const itemId = String(pushItem.item.id || '').slice(0, 120);
        if (!itemId) continue;
        const recordId = makeCloudRecordId(pushItem.store, itemId);
        const recPath = `users/${uid}/records/${recordId}`;
        const recRef = doc(db, 'users', uid, 'records', recordId);
        const sanitizedData = sanitizeForFirestore(pushItem.item);
        if (!sanitizedData || Object.keys(sanitizedData).length === 0) continue;

        const outboxKey = `${pushItem.store}:${itemId}`;

        if (existingRemoteRecordIds.has(recordId)) {
          try {
            await updateDoc(recRef, {
              data: sanitizedData,
              clientUpdatedAt: pushItem.clientUpdatedAt.slice(0, 40),
              updatedAt: serverTimestamp(),
            });
            completedOutboxKeys.push(outboxKey);
          } catch (err: any) {
            if (err?.code === 'not-found') {
              await setDoc(recRef, {
                id: recordId,
                ownerId: uid,
                store: pushItem.store,
                itemId,
                data: sanitizedData,
                clientUpdatedAt: pushItem.clientUpdatedAt.slice(0, 40),
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp(),
              });
              existingRemoteRecordIds.add(recordId);
              completedOutboxKeys.push(outboxKey);
            } else {
              handleFirestoreError(err, OperationType.UPDATE, recPath);
            }
          }
        } else {
          try {
            await setDoc(recRef, {
              id: recordId,
              ownerId: uid,
              store: pushItem.store,
              itemId,
              data: sanitizedData,
              clientUpdatedAt: pushItem.clientUpdatedAt.slice(0, 40),
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
            existingRemoteRecordIds.add(recordId);
            completedOutboxKeys.push(outboxKey);
          } catch (err: any) {
            handleFirestoreError(err, OperationType.CREATE, recPath);
          }
        }
      }

      // 7. Process explicit offline deletes from outbox
      for (const entry of Object.values(outbox)) {
        if (entry.op !== 'delete') continue;
        // Double check item wasn't recreated locally
        const recreated = await getOne(entry.store as StoreName, entry.itemId);
        if (recreated) continue;

        const recordId = makeCloudRecordId(entry.store, entry.itemId);
        const recPath = `users/${uid}/records/${recordId}`;
        try {
          await deleteDoc(doc(db, 'users', uid, 'records', recordId));
          completedOutboxKeys.push(entry.key);
        } catch (err: any) {
          if (err?.code === 'not-found') {
            completedOutboxKeys.push(entry.key);
          } else {
            handleFirestoreError(err, OperationType.DELETE, recPath);
          }
        }
      }

      if (completedOutboxKeys.length > 0) {
        clearOutboxKeys(completedOutboxKeys);
      }

      const nowIso = new Date().toISOString();
      try {
        localStorage.setItem(LAST_SYNC_KEY, nowIso);
      } catch {
        /* ignore */
      }

      emitSyncState({
        status: 'synced',
        lastSyncedAt: nowIso,
        errorMessage: null,
      });
      return true;
    } catch (err: any) {
      const msg = err instanceof Error ? err.message : String(err);
      const isOffline =
        (typeof navigator !== 'undefined' && !navigator.onLine) ||
        /offline|network|unavailable|failed to get document/i.test(msg);
      emitSyncState({
        status: isOffline ? 'offline' : 'error',
        errorMessage: isOffline ? null : msg,
      });
      return false;
    } finally {
      activeSyncPromise = null;
    }
  })();

  return activeSyncPromise;
}

export function scheduleBackgroundSync(delayMs = 1500) {
  if (typeof window === 'undefined') return;
  emitSyncState({
    pendingCount: Object.keys(getSyncOutbox()).length,
    online: navigator.onLine,
    status: !navigator.onLine ? 'offline' : syncState.status,
  });

  if (!auth.currentUser || !navigator.onLine) return;
  if (syncDebounceTimer) window.clearTimeout(syncDebounceTimer);
  syncDebounceTimer = window.setTimeout(() => {
    syncDebounceTimer = null;
    runFullBidirectionalSync();
  }, delayMs);
}

let syncInitialized = false;
export function initCloudSync() {
  if (syncInitialized || typeof window === 'undefined') return;
  syncInitialized = true;

  onAuthStateChanged(auth, (user) => {
    emitSyncState({
      authReady: true,
      user,
      online: navigator.onLine,
      status: !navigator.onLine ? 'offline' : user ? syncState.status : 'idle',
    });
    if (user && navigator.onLine) {
      runFullBidirectionalSync(user);
    }
  });

  window.addEventListener('online', () => {
    emitSyncState({ online: true });
    if (auth.currentUser) {
      runFullBidirectionalSync(auth.currentUser);
    }
  });

  window.addEventListener('offline', () => {
    emitSyncState({ online: false, status: 'offline' });
  });

  window.addEventListener('lumi-sync-needed', () => {
    scheduleBackgroundSync(1500);
  });

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && navigator.onLine && auth.currentUser) {
      const pending = Object.keys(getSyncOutbox()).length;
      if (pending > 0 || getAccountDirtyAt()) {
        runFullBidirectionalSync(auth.currentUser);
      }
    }
  });
}

export async function loginWithGoogle() {
  try {
    const res = await signInWithPopup(auth, googleProvider);
    emitSyncState({ authReady: true, user: res.user });
    if (typeof navigator === 'undefined' || navigator.onLine) {
      await runFullBidirectionalSync(res.user);
    }
    return res.user;
  } catch (err) {
    console.error('Google Auth Error:', err);
    throw err;
  }
}

export async function logoutUser() {
  try {
    await signOut(auth);
    emitSyncState({ user: null, status: 'idle', errorMessage: null });
  } catch (err) {
    console.error('Logout Error:', err);
  }
}

// Legacy compatibility exports preserved for ProfilePage callers
export async function syncUserDataToCloud(user: User, _dataKey?: string, _payload?: any) {
  return runFullBidirectionalSync(user);
}

export async function loadUserDataFromCloud(user: User, _dataKey?: string) {
  await runFullBidirectionalSync(user);
  return readLocalProfile();
}
