'use client';

import type { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  orderBy,
  query,
  setDoc,
} from 'firebase/firestore';
import { deleteObject, getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { getPresetById } from '@/data/presets';
import { getFirebaseClients } from '@/lib/firebase';
import { correctPeriod } from './period-exercise';
import { SHARED_USER, type Period, type StoredFile, type Timer } from './types';

const LOCAL_TIMERS_KEY = 'timers';

function readLocalMap(): Record<string, Timer> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(LOCAL_TIMERS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, Partial<Timer>>;
    const out: Record<string, Timer> = {};
    for (const [id, item] of Object.entries(parsed)) {
      if (!item || !Array.isArray(item.periods)) continue;
      out[id] = {
        id,
        uid: item.uid || 'guest',
        name: item.name || 'Untitled Timer',
        description: item.description,
        tags: item.tags,
        periods: item.periods.map(correctPeriod),
        file: item.file,
        isSearchable: item.isSearchable,
        lastAccessed: item.lastAccessed,
      };
    }
    return out;
  } catch {
    return {};
  }
}

function writeLocalMap(map: Record<string, Timer>) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(LOCAL_TIMERS_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadLocalTimers(): Timer[] {
  return Object.values(readLocalMap()).sort((a, b) => (b.lastAccessed ?? 0) - (a.lastAccessed ?? 0));
}

function sanitizePeriods(raw: unknown): Period[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((p): p is Partial<Period> => Boolean(p && typeof p === 'object'))
    .map((p, idx): Period => ({
      ...p,
      id: p.id || `period-${idx}`,
      name: typeof p.name === 'string' ? p.name : '',
      totalSeconds: Number(p.totalSeconds) || 0,
      type: p.type === 'rest' ? 'rest' : p.type === 'prepare' ? 'prepare' : 'work',
    }))
    .map(correctPeriod);
}

export async function fetchUserTimers(uid: string): Promise<Timer[]> {
  const { db } = getFirebaseClients();
  const snap = await getDocs(
    query(collection(db, 'users', uid, 'timers'), orderBy('lastAccessed', 'desc'))
  ).catch(() => getDocs(collection(db, 'users', uid, 'timers')));

  return snap.docs.map(d => {
    const data = d.data() as Partial<Timer>;
    return {
      id: d.id,
      uid: data.uid || uid,
      name: data.name || 'Untitled Timer',
      description: data.description,
      tags: Array.isArray(data.tags) ? data.tags : undefined,
      periods: sanitizePeriods(data.periods),
      file: data.file ?? null,
      isSearchable: Boolean(data.isSearchable),
      lastAccessed: data.lastAccessed ?? 0,
    };
  });
}

export async function fetchTimerById(uid: string, timerId: string): Promise<Timer | null> {
  if (!timerId) return null;

  if (uid === SHARED_USER) {
    const preset = getPresetById(timerId);
    if (preset) return preset;
  }

  const local = readLocalMap()[timerId];
  if (local && (!uid || uid === 'guest' || local.uid === uid)) {
    return local;
  }

  try {
    const { db } = getFirebaseClients();
    const snap = await getDoc(doc(db, 'users', uid || SHARED_USER, 'timers', timerId));
    if (snap.exists()) {
      const data = snap.data() as Partial<Timer>;
      return {
        id: snap.id,
        uid: data.uid || uid || SHARED_USER,
        name: data.name || 'Untitled Timer',
        description: data.description,
        tags: Array.isArray(data.tags) ? data.tags : undefined,
        periods: sanitizePeriods(data.periods),
        file: data.file ?? null,
        isSearchable: Boolean(data.isSearchable),
        lastAccessed: data.lastAccessed,
      };
    }
  } catch {
    // Offline or permission fallback
  }

  return local ?? getPresetById(timerId) ?? null;
}

async function uploadIfDataUrl(
  file: StoredFile | null | undefined,
  uid: string,
  timerId: string
): Promise<StoredFile | null> {
  if (!file) return null;
  if (!file.dataUrl) {
    return {
      key: file.key,
      downloadURL: file.downloadURL,
      storagePath: file.storagePath,
      totalBytes: file.totalBytes,
      metadata: file.metadata,
    };
  }

  const { storage } = getFirebaseClients();
  const fullPath = `users/${uid}/${timerId}/${file.key}`;
  const storageRef = ref(storage, fullPath);
  const res = await fetch(file.dataUrl);
  const blob = await res.blob();
  const snap = await uploadBytes(storageRef, blob, { contentType: blob.type || 'image/webp' });
  const downloadURL = await getDownloadURL(snap.ref);

  return {
    key: file.key,
    downloadURL,
    storagePath: snap.ref.toString(),
    totalBytes: snap.metadata.size,
    metadata: {
      fullPath: snap.metadata.fullPath,
      contentType: snap.metadata.contentType,
    },
  };
}

function collectStoragePaths(timer: Timer | null | undefined): Set<string> {
  const paths = new Set<string>();
  if (!timer) return paths;
  const add = (f?: StoredFile | null) => {
    const fp = f?.metadata?.fullPath;
    if (fp) paths.add(fp);
  };
  add(timer.file);
  for (const p of timer.periods ?? []) add(p.file);
  return paths;
}

function stripUndefined<T>(obj: T): T {
  return JSON.parse(JSON.stringify(obj)) as T;
}

export async function saveTimer({
  user,
  timer,
  previousTimer,
}: {
  user: User | null;
  timer: Timer;
  previousTimer?: Timer | null;
}): Promise<Timer> {
  const isSignedIn = Boolean(user && !user.isAnonymous);
  const uid = isSignedIn && user ? user.uid : 'guest';
  const timerId = timer.id || (typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID().slice(0, 12) : `t-${Date.now()}`);
  const lastAccessed = Date.now();

  let uploadedCover: StoredFile | null = timer.file ?? null;
  let uploadedPeriods: Period[] = timer.periods;

  if (isSignedIn && user) {
    uploadedCover = await uploadIfDataUrl(timer.file, user.uid, timerId);
    uploadedPeriods = await Promise.all(
      timer.periods.map(async p => ({
        ...p,
        file: await uploadIfDataUrl(p.file, user.uid, timerId),
      }))
    );
  }

  const saved: Timer = {
    ...timer,
    id: timerId,
    uid,
    file: uploadedCover,
    periods: uploadedPeriods.map(correctPeriod),
    lastAccessed,
  };

  // Always update localStorage for instant offline/guest availability
  const localMap = readLocalMap();
  localMap[timerId] = saved;
  writeLocalMap(localMap);

  if (isSignedIn && user) {
    const { db, storage } = getFirebaseClients();
    const docPayload = stripUndefined({
      name: saved.name,
      description: saved.description || '',
      tags: saved.tags ?? [],
      periods: saved.periods
        .filter(p => p.type !== 'prepare')
        .map(p => ({
          id: p.id,
          name: p.name,
          totalSeconds: p.totalSeconds,
          type: p.type,
          ...(p.file ? { file: p.file } : {}),
          ...(p.exerciseSlug ? { exerciseSlug: p.exerciseSlug } : {}),
          ...(p.targetReps ? { targetReps: p.targetReps } : {}),
        })),
      ...(saved.file ? { file: saved.file } : {}),
      ...(saved.gymId ? { gymId: saved.gymId } : {}),
      ...(saved.equipmentRequired?.length ? { equipmentRequired: saved.equipmentRequired } : {}),
      ...(saved.bodyRegions?.length ? { bodyRegions: saved.bodyRegions } : {}),
      ...(saved.primaryMuscles?.length ? { primaryMuscles: saved.primaryMuscles } : {}),
      isSearchable: Boolean(saved.isSearchable),
      lastAccessed,
      uid: user.uid,
    });
    await setDoc(doc(db, 'users', user.uid, 'timers', timerId), docPayload);

    // Clean up orphaned Storage files directly (replacing legacy Node 14 fileDelete function)
    const beforePaths = collectStoragePaths(previousTimer);
    const afterPaths = collectStoragePaths(saved);
    for (const oldPath of beforePaths) {
      if (!afterPaths.has(oldPath)) {
        await deleteObject(ref(storage, oldPath)).catch(() => {});
      }
    }
  }

  return saved;
}

export async function deleteTimer({
  user,
  timer,
}: {
  user: User | null;
  timer: Timer;
}): Promise<void> {
  const localMap = readLocalMap();
  delete localMap[timer.id];
  writeLocalMap(localMap);

  if (user && !user.isAnonymous && timer.id) {
    const { db, storage } = getFirebaseClients();
    await deleteDoc(doc(db, 'users', user.uid, 'timers', timer.id));
    for (const fullPath of collectStoragePaths(timer)) {
      await deleteObject(ref(storage, fullPath)).catch(() => {});
    }
  }
}
