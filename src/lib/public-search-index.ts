import { execSync } from 'node:child_process';
import { calculateTotalSeconds } from '@/core/timer-math';
import { SHARED_USER } from '@/core/types';
import { ALL_PRESETS } from '@/data/presets';

const PROJECT_ID = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || 'quiver-hiit-clock';
const CACHE_TTL_MS = 10 * 60 * 1000; // 10 minutes

export interface PublicWorkoutSummary {
  id: string;
  uid: string;
  name: string;
  description?: string;
  totalSeconds: number;
  periodCount: number;
  tags: string[];
  isPreset: boolean;
  lastAccessed: number;
}

interface IndexedWorkout extends PublicWorkoutSummary {
  searchText: string;
  nameLower: string;
}

interface FirestoreVal {
  stringValue?: string;
  integerValue?: string;
  doubleValue?: number;
  booleanValue?: boolean;
  arrayValue?: { values?: FirestoreVal[] };
  mapValue?: { fields?: Record<string, FirestoreVal> };
}

let cachedIndex: IndexedWorkout[] | null = null;
let cachedAt = 0;
let inflightBuild: Promise<IndexedWorkout[]> | null = null;

function buildPresetEntries(): IndexedWorkout[] {
  return ALL_PRESETS.map(t => {
    const totalSeconds = calculateTotalSeconds(t.periods);
    const periodNames = t.periods.map(p => p.name).join(' ');
    const tags = t.tags ?? [];
    const nameLower = t.name.toLowerCase();
    return {
      id: t.id,
      uid: t.uid || SHARED_USER,
      name: t.name,
      description: t.description,
      totalSeconds,
      periodCount: t.periods.length,
      tags,
      isPreset: true,
      lastAccessed: 0,
      nameLower,
      searchText: `${nameLower} ${(t.description || '').toLowerCase()} ${tags.join(' ').toLowerCase()} ${periodNames.toLowerCase()}`,
    };
  });
}

async function getServerAccessToken(): Promise<string | null> {
  // 1. GCE / Cloud Run / Firebase App Hosting metadata server
  try {
    const res = await fetch(
      'http://metadata.google.internal/computeMetadata/v1/instance/service-accounts/default/token',
      {
        headers: { 'Metadata-Flavor': 'Google' },
        signal: AbortSignal.timeout(1200),
      }
    );
    if (res.ok) {
      const data = (await res.json()) as { access_token?: string };
      if (data.access_token) return data.access_token;
    }
  } catch {
    // Not running on GCP — fall through to local gcloud CLI
  }

  // 2. Local dev fallback via gcloud CLI
  if (process.env.NODE_ENV !== 'production' || process.env.ALLOW_GCLOUD_TOKEN !== 'false') {
    try {
      const token = execSync('gcloud auth print-access-token', {
        encoding: 'utf8',
        stdio: ['ignore', 'pipe', 'ignore'],
        timeout: 4000,
      }).trim();
      if (token) return token;
    } catch {
      // No local gcloud auth available
    }
  }

  return null;
}

async function fetchPublicFirestoreWorkouts(): Promise<IndexedWorkout[]> {
  const token = await getServerAccessToken();
  if (!token) return [];

  const url = `https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/(default)/documents:runQuery`;
  const results: IndexedWorkout[] = [];
  let lastDocName: string | null = null;

  for (let page = 0; page < 10; page++) {
    const structuredQuery: Record<string, unknown> = {
      from: [{ collectionId: 'timers', allDescendants: true }],
      where: {
        fieldFilter: {
          field: { fieldPath: 'isSearchable' },
          op: 'EQUAL',
          value: { booleanValue: true },
        },
      },
      orderBy: [{ field: { fieldPath: '__name__' }, direction: 'ASCENDING' }],
      select: {
        fields: [
          { fieldPath: 'name' },
          { fieldPath: 'description' },
          { fieldPath: 'tags' },
          { fieldPath: 'periods' },
          { fieldPath: 'uid' },
          { fieldPath: 'lastAccessed' },
        ],
      },
      limit: 500,
    };

    if (lastDocName) {
      structuredQuery.startAt = {
        values: [{ referenceValue: lastDocName }],
        before: false,
      };
    }

    const res = await fetch(url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'x-goog-user-project': PROJECT_ID,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ structuredQuery }),
      signal: AbortSignal.timeout(10000),
    });

    if (!res.ok) break;
    const rows = (await res.json()) as Array<{ document?: { name: string; fields?: Record<string, FirestoreVal> } }>;
    const docs = rows.filter(r => r.document).map(r => r.document!);
    if (docs.length === 0) break;

    for (const doc of docs) {
      lastDocName = doc.name;
      const match = doc.name.match(/\/documents\/users\/([^/]+)\/timers\/([^/]+)$/);
      if (!match) continue;
      const [, docUid, docId] = match;
      const f = doc.fields ?? {};
      const name = (f.name?.stringValue || '').trim();
      if (!name) continue;

      const description = (f.description?.stringValue || '').trim() || undefined;
      const tags = (f.tags?.arrayValue?.values ?? [])
        .map(v => v.stringValue || '')
        .filter(Boolean);
      const rawPeriods = f.periods?.arrayValue?.values ?? [];
      let totalSeconds = 10; // default prepare period
      const periodNames: string[] = [];
      for (const pv of rawPeriods) {
        const pf = pv.mapValue?.fields;
        if (!pf) continue;
        const sec = Number(pf.totalSeconds?.integerValue || pf.totalSeconds?.doubleValue || 0);
        if (sec > 0) totalSeconds += sec;
        const pname = pf.name?.stringValue?.trim();
        if (pname && pname.toLowerCase() !== 'rest') periodNames.push(pname);
      }

      const lastAccessed = Number(f.lastAccessed?.integerValue || f.lastAccessed?.doubleValue || 0);
      const nameLower = name.toLowerCase();

      results.push({
        id: docId,
        uid: f.uid?.stringValue || docUid,
        name,
        description,
        totalSeconds,
        periodCount: rawPeriods.length,
        tags,
        isPreset: docUid === SHARED_USER,
        lastAccessed,
        nameLower,
        searchText: `${nameLower} ${(description || '').toLowerCase()} ${tags.join(' ').toLowerCase()} ${periodNames.join(' ').toLowerCase()}`,
      });
    }

    if (docs.length < 500) break;
  }

  return results;
}

async function getSearchIndex(): Promise<IndexedWorkout[]> {
  if (cachedIndex && Date.now() - cachedAt < CACHE_TTL_MS) {
    return cachedIndex;
  }
  if (inflightBuild) return inflightBuild;

  inflightBuild = (async () => {
    const byKey = new Map<string, IndexedWorkout>();
    for (const preset of buildPresetEntries()) {
      byKey.set(`${preset.uid}/${preset.id}`, preset);
    }
    try {
      const community = await fetchPublicFirestoreWorkouts();
      for (const item of community) {
        const key = `${item.uid}/${item.id}`;
        if (!byKey.has(key)) byKey.set(key, item);
      }
    } catch {
      // Fall back gracefully to curated presets if Firestore is unreachable
    }
    cachedIndex = Array.from(byKey.values());
    cachedAt = Date.now();
    inflightBuild = null;
    return cachedIndex;
  })();

  return inflightBuild;
}

export async function searchPublicWorkouts(
  rawQuery: string,
  limit = 25
): Promise<{ results: PublicWorkoutSummary[]; totalIndexed: number }> {
  const index = await getSearchIndex();
  const q = rawQuery.trim().toLowerCase();
  if (!q) {
    return {
      results: index
        .filter(item => item.isPreset)
        .slice(0, limit)
        .map(({ searchText: _s, nameLower: _n, ...pub }) => pub),
      totalIndexed: index.length,
    };
  }

  const tokens = q.split(/\s+/).filter(Boolean);
  const scored: Array<{ item: IndexedWorkout; score: number }> = [];

  for (const item of index) {
    let allMatch = true;
    for (const tok of tokens) {
      if (!item.searchText.includes(tok)) {
        allMatch = false;
        break;
      }
    }
    if (!allMatch) continue;

    let score = 1;
    if (item.nameLower === q) score += 20;
    else if (item.nameLower.startsWith(q)) score += 12;
    else if (item.nameLower.includes(q)) score += 8;
    else if (tokens.every(t => item.nameLower.includes(t))) score += 6;
    if (item.isPreset) score += 2;
    if (item.lastAccessed > 0) score += Math.min(2, item.lastAccessed / 1e13);

    scored.push({ item, score });
  }

  scored.sort((a, b) => b.score - a.score || b.item.lastAccessed - a.item.lastAccessed);

  return {
    results: scored.slice(0, limit).map(({ item: { searchText: _s, nameLower: _n, ...pub } }) => pub),
    totalIndexed: index.length,
  };
}
