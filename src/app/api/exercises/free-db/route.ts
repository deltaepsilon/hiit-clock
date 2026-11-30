import { NextRequest, NextResponse } from 'next/server';

const FREE_DB_JSON_URL =
  'https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/dist/exercises.json';
const FREE_DB_IMG_PREFIX =
  'https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises/';
const CACHE_TTL_MS = 60 * 60 * 1000; // 1 hour

interface RawFreeDbExercise {
  id: string;
  name: string;
  equipment?: string | null;
  primaryMuscles?: string[];
  secondaryMuscles?: string[];
  category?: string;
  instructions?: string[];
  images?: string[];
}

export interface FreeDbMatch {
  id: string;
  name: string;
  equipment: string;
  primaryMuscles: string[];
  instructions: string[];
  imageFrames: string[];
}

let cachedDb: RawFreeDbExercise[] | null = null;
let cachedAt = 0;

async function loadFreeDb(): Promise<RawFreeDbExercise[]> {
  if (cachedDb && Date.now() - cachedAt < CACHE_TTL_MS) {
    return cachedDb;
  }
  const res = await fetch(FREE_DB_JSON_URL, {
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) {
    throw new Error(`Failed to fetch free-exercise-db (${res.status})`);
  }
  const data = (await res.json()) as RawFreeDbExercise[];
  cachedDb = Array.isArray(data) ? data : [];
  cachedAt = Date.now();
  return cachedDb;
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const q = (searchParams.get('q') || '').trim().toLowerCase();
  const limit = Math.max(1, Math.min(24, Number(searchParams.get('limit') || 6) || 6));

  if (!q) {
    return NextResponse.json({ results: [] });
  }

  try {
    const db = await loadFreeDb();
    const tokens = q.split(/[^a-z0-9]+/).filter(t => t.length >= 2);
    const scored: Array<{ item: RawFreeDbExercise; score: number }> = [];

    for (const item of db) {
      if (!item.images || item.images.length === 0) continue;
      const nameLower = item.name.toLowerCase();
      const muscles = (item.primaryMuscles ?? []).join(' ').toLowerCase();
      const equip = (item.equipment || '').toLowerCase();
      const hay = `${nameLower} ${muscles} ${equip}`;

      let score = 0;
      if (nameLower === q) score = 100;
      else if (nameLower.includes(q)) score = 75;
      else if (tokens.length > 0) {
        const nameMatches = tokens.filter(t => nameLower.includes(t)).length;
        const anyMatches = tokens.filter(t => hay.includes(t)).length;
        if (nameMatches === tokens.length) score = 68;
        else if (nameMatches > 0) score = Math.round((nameMatches / tokens.length) * 55);
        else if (anyMatches > 0) score = Math.round((anyMatches / tokens.length) * 30);
      }

      if (score >= 25) {
        if (item.images.length >= 2) score += 4;
        scored.push({ item, score });
      }
    }

    scored.sort((a, b) => b.score - a.score || a.item.name.length - b.item.name.length);

    const results: FreeDbMatch[] = scored.slice(0, limit).map(({ item }) => ({
      id: item.id,
      name: item.name,
      equipment: item.equipment || 'body only',
      primaryMuscles: item.primaryMuscles ?? [],
      instructions: item.instructions ?? [],
      imageFrames: (item.images ?? []).map(p => `${FREE_DB_IMG_PREFIX}${p}`),
    }));

    return NextResponse.json({ results, totalCatalog: db.length });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to search free-exercise-db', results: [] },
      { status: 500 }
    );
  }
}
