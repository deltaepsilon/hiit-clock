'use client';

import type { User } from 'firebase/auth';
import { collection, deleteDoc, doc, getDocs, setDoc } from 'firebase/firestore';
import { getFirebaseClients } from '@/lib/firebase';

export interface UserGym {
  id: string;
  name: string;
  templateId?: string;
  equipment: string[];
  notes?: string;
  updatedAt: number;
}

const LOCAL_GYMS_KEY = 'hiit-gyms';

function readLocalGyms(): Record<string, UserGym> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(LOCAL_GYMS_KEY);
    return raw ? (JSON.parse(raw) as Record<string, UserGym>) : {};
  } catch {
    return {};
  }
}

function writeLocalGyms(map: Record<string, UserGym>) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(LOCAL_GYMS_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadLocalGyms(): UserGym[] {
  return Object.values(readLocalGyms()).sort((a, b) => b.updatedAt - a.updatedAt);
}

export async function fetchUserGyms(uid: string): Promise<UserGym[]> {
  const { db } = getFirebaseClients();
  const snap = await getDocs(collection(db, 'users', uid, 'gyms'));
  return snap.docs
    .map(d => {
      const data = d.data() as Partial<UserGym>;
      return {
        id: d.id,
        name: data.name || 'My Gym',
        templateId: data.templateId,
        equipment: Array.isArray(data.equipment) ? data.equipment : [],
        notes: data.notes,
        updatedAt: data.updatedAt ?? 0,
      };
    })
    .sort((a, b) => b.updatedAt - a.updatedAt);
}

export async function saveUserGym({
  user,
  gym,
}: {
  user: User | null;
  gym: Omit<UserGym, 'updatedAt' | 'id'> & { id?: string };
}): Promise<UserGym> {
  const id =
    gym.id ||
    (typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID().slice(0, 10)
      : `gym-${Date.now()}`);
  const saved: UserGym = {
    id,
    name: gym.name.trim() || 'My Gym',
    templateId: gym.templateId,
    equipment: Array.from(new Set(gym.equipment)),
    notes: gym.notes?.trim() || undefined,
    updatedAt: Date.now(),
  };

  const local = readLocalGyms();
  local[id] = saved;
  writeLocalGyms(local);

  if (user && !user.isAnonymous) {
    const { db } = getFirebaseClients();
    await setDoc(doc(db, 'users', user.uid, 'gyms', id), JSON.parse(JSON.stringify(saved)));
  }

  return saved;
}

export async function deleteUserGym({
  user,
  gymId,
}: {
  user: User | null;
  gymId: string;
}): Promise<void> {
  const local = readLocalGyms();
  delete local[gymId];
  writeLocalGyms(local);

  if (user && !user.isAnonymous) {
    const { db } = getFirebaseClients();
    await deleteDoc(doc(db, 'users', user.uid, 'gyms', gymId));
  }
}
