import { correctPeriod } from '@/core/period-exercise';
import { getPresetById } from '@/data/presets';
import { SHARED_USER, type Period, type StoredFile, type Timer } from '@/core/types';

const PROJECT_ID = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || 'quiver-hiit-clock';

interface FirestoreValue {
  stringValue?: string;
  integerValue?: string;
  doubleValue?: number;
  booleanValue?: boolean;
  arrayValue?: { values?: FirestoreValue[] };
  mapValue?: { fields?: Record<string, FirestoreValue> };
}

function decodeValue(v?: FirestoreValue): unknown {
  if (!v) return undefined;
  if (v.stringValue !== undefined) return v.stringValue;
  if (v.integerValue !== undefined) return Number(v.integerValue);
  if (v.doubleValue !== undefined) return v.doubleValue;
  if (v.booleanValue !== undefined) return v.booleanValue;
  if (v.arrayValue) return (v.arrayValue.values ?? []).map(decodeValue);
  if (v.mapValue) {
    const out: Record<string, unknown> = {};
    for (const [k, fv] of Object.entries(v.mapValue.fields ?? {})) {
      out[k] = decodeValue(fv);
    }
    return out;
  }
  return undefined;
}

export async function getPublicTimerServer(uid: string, timerId: string): Promise<Timer | null> {
  if (!timerId) return null;
  const resolvedUid = uid || SHARED_USER;

  if (resolvedUid === SHARED_USER) {
    const preset = getPresetById(timerId);
    if (preset) return preset;
  }

  try {
    const url = `https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/(default)/documents/users/${encodeURIComponent(resolvedUid)}/timers/${encodeURIComponent(timerId)}`;
    const res = await fetch(url, { next: { revalidate: 60 } });
    if (!res.ok) return getPresetById(timerId) ?? null;
    const doc = (await res.json()) as { fields?: Record<string, FirestoreValue> };
    if (!doc.fields) return null;

    const raw = decodeValue({ mapValue: { fields: doc.fields } }) as Record<string, unknown>;
    const rawPeriods = Array.isArray(raw.periods) ? (raw.periods as Array<Record<string, unknown>>) : [];
    const periods = rawPeriods.map((p, idx): Period => correctPeriod({
      id: String(p.id || `p-${idx}`),
      name: String(p.name || (p.type === 'rest' ? 'Rest' : `Round ${idx + 1}`)),
      totalSeconds: Math.max(1, Math.round(Number(p.totalSeconds) || 20)),
      type: p.type === 'rest' ? 'rest' : p.type === 'prepare' ? 'prepare' : 'work',
      file: (p.file as StoredFile | undefined) ?? null,
      exerciseSlug: typeof p.exerciseSlug === 'string' ? p.exerciseSlug : undefined,
    }));

    return {
      id: timerId,
      uid: String(raw.uid || resolvedUid),
      name: String(raw.name || 'Untitled Timer'),
      description: typeof raw.description === 'string' ? raw.description : undefined,
      tags: Array.isArray(raw.tags) ? raw.tags.map(String) : undefined,
      periods,
      file: (raw.file as StoredFile | undefined) ?? null,
      isSearchable: Boolean(raw.isSearchable),
      lastAccessed: typeof raw.lastAccessed === 'number' ? raw.lastAccessed : undefined,
    };
  } catch {
    return getPresetById(timerId) ?? null;
  }
}
