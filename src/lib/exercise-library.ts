import { execSync } from 'node:child_process';
import {
  EXERCISE_CATALOG,
  type BodyRegion,
  type ExerciseGuide,
  type ExerciseTriageStatus,
  type MovementPattern,
  type MuscleGroup,
} from '@/data/exercises';
import { sanitizeFkSpec } from '@/lib/fk-engine';
import { sanitizeAnimatedSvg, sanitizeSvgFrame } from '@/lib/svg-sanitize';

const PROJECT_ID = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || 'quiver-hiit-clock';
const CACHE_TTL_MS = 5 * 60 * 1000;

interface FirestoreVal {
  stringValue?: string;
  integerValue?: string;
  doubleValue?: number;
  arrayValue?: { values?: FirestoreVal[] };
}

interface LibraryEntry {
  guide: ExerciseGuide;
  source: 'library' | 'catalog';
}

let cachedLibrary: Map<string, ExerciseGuide> | null = null;
let cachedAt = 0;

function sanitizeSvgFrameServer(raw: string): string | null {
  if (!raw || typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 2400) return null;
  if (/<\s*(script|style|iframe|object|embed|foreignObject|image|use|a)\b/i.test(trimmed)) {
    return null;
  }
  if (/\bon[a-z]+\s*=|javascript:|data:|xlink:href|href\s*=/i.test(trimmed)) {
    return null;
  }
  if (!/<\s*(circle|line|path|rect|polyline|polygon|ellipse|g)\b/i.test(trimmed)) {
    return null;
  }
  return trimmed;
}

export function slugifyExerciseName(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
}

async function getServerAccessToken(): Promise<string | null> {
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
    // Fall through to local gcloud CLI
  }

  if (process.env.NODE_ENV !== 'production' || process.env.ALLOW_GCLOUD_TOKEN !== 'false') {
    try {
      const token = execSync('gcloud auth print-access-token', {
        encoding: 'utf8',
        stdio: ['ignore', 'pipe', 'ignore'],
        timeout: 4000,
      }).trim();
      if (token) return token;
    } catch {
      // No local gcloud auth
    }
  }

  return null;
}

function readStrArray(val?: FirestoreVal): string[] {
  return (val?.arrayValue?.values ?? [])
    .map(v => v.stringValue || '')
    .filter(Boolean);
}

function toStrArrayVal(items: string[] | undefined): FirestoreVal {
  return {
    arrayValue: {
      values: (items ?? []).filter(Boolean).map(s => ({ stringValue: s })),
    },
  };
}

function parseFirestoreDoc(
  docName: string,
  fields: Record<string, FirestoreVal>
): ExerciseGuide | null {
  const slugMatch = docName.match(/\/documents\/exercises\/([^/]+)$/);
  const slug = fields.slug?.stringValue || slugMatch?.[1] || '';
  const displayName = (fields.displayName?.stringValue || '').trim();
  if (!slug || !displayName) return null;

  const imageFrames = readStrArray(fields.imageFrames).filter(u => /^https?:\/\//i.test(u));
  let fkAnimation = undefined;
  if (fields.fkAnimationJson?.stringValue) {
    try {
      fkAnimation = sanitizeFkSpec(JSON.parse(fields.fkAnimationJson.stringValue)) ?? undefined;
    } catch {
      fkAnimation = undefined;
    }
  }
  const svgMarkup = sanitizeAnimatedSvg(fields.svgMarkup?.stringValue);
  const svgFrames = readStrArray(fields.svgFrames)
    .map(sanitizeSvgFrame)
    .filter((f): f is string => Boolean(f));

  const validAnimStyles = new Set([
    'squat',
    'push',
    'hinge',
    'plank',
    'cardio',
    'pull',
    'lunge',
    'curl',
  ]);
  const rawStyle = fields.animStyle?.stringValue || 'squat';
  const animStyle = (
    validAnimStyles.has(rawStyle) ? rawStyle : 'squat'
  ) as ExerciseGuide['animStyle'];

  const rawTriage = fields.triageStatus?.stringValue;
  const triageStatus: ExerciseTriageStatus =
    rawTriage === 'approved' || rawTriage === 'rejected' || rawTriage === 'pending'
      ? rawTriage
      : 'pending';

  return {
    slug,
    displayName,
    aliases: readStrArray(fields.aliases),
    movementPattern: (fields.movementPattern?.stringValue || 'cardio') as MovementPattern,
    bodyRegions: readStrArray(fields.bodyRegions) as BodyRegion[],
    primaryMuscles: readStrArray(fields.primaryMuscles) as MuscleGroup[],
    secondaryMuscles: readStrArray(fields.secondaryMuscles) as MuscleGroup[],
    equipmentRequired: readStrArray(fields.equipmentRequired),
    shortCue: fields.shortCue?.stringValue || '',
    steps: readStrArray(fields.steps),
    commonMistakes: readStrArray(fields.commonMistakes),
    animStyle,
    ...(imageFrames.length >= 1 ? { imageFrames } : {}),
    ...(fkAnimation ? { fkAnimation } : {}),
    ...(svgMarkup ? { svgMarkup } : {}),
    ...(svgFrames.length >= 2 ? { svgFrames } : {}),
    triageStatus,
    createdAt: Number(fields.createdAt?.integerValue || fields.createdAt?.doubleValue || 0) || undefined,
    updatedAt: Number(fields.updatedAt?.integerValue || fields.updatedAt?.doubleValue || 0) || undefined,
  };
}

async function loadSharedLibrary(): Promise<Map<string, ExerciseGuide>> {
  if (cachedLibrary && Date.now() - cachedAt < CACHE_TTL_MS) {
    return cachedLibrary;
  }

  const map = new Map<string, ExerciseGuide>();
  const token = await getServerAccessToken();
  if (token) {
    try {
      const url = `https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/(default)/documents/exercises?pageSize=300`;
      const res = await fetch(url, {
        headers: {
          Authorization: `Bearer ${token}`,
          'x-goog-user-project': PROJECT_ID,
        },
        signal: AbortSignal.timeout(6000),
      });
      if (res.ok) {
        const data = (await res.json()) as {
          documents?: Array<{ name: string; fields?: Record<string, FirestoreVal> }>;
        };
        for (const doc of data.documents ?? []) {
          const parsed = parseFirestoreDoc(doc.name, doc.fields ?? {});
          if (parsed) map.set(parsed.slug, parsed);
        }
      }
    } catch {
      // Fall back to empty remote map if Firestore is unavailable
    }
  }

  cachedLibrary = map;
  cachedAt = Date.now();
  return map;
}

export async function getExerciseFromLibrary(slug: string): Promise<LibraryEntry | null> {
  if (!slug) return null;
  const clean = slugifyExerciseName(slug);
  const library = await loadSharedLibrary();
  const fromLib = library.get(clean);
  if (fromLib) return { guide: fromLib, source: 'library' };

  const fromCatalog = EXERCISE_CATALOG.find(e => e.slug === clean);
  if (fromCatalog) return { guide: fromCatalog, source: 'catalog' };

  return null;
}

const GENERIC_MODIFIERS = new Set([
  'standing',
  'seated',
  'lying',
  'left',
  'right',
  'single',
  'double',
  'alternating',
  'weighted',
  'bodyweight',
  'dumbbell',
  'kettlebell',
  'barbell',
  'band',
  'cable',
  'machine',
  'band',
  'assisted',
  'strict',
  'slow',
  'fast',
]);

export async function findSimilarExercises(
  rawQuery: string,
  limit = 5
): Promise<Array<LibraryEntry & { score: number }>> {
  const q = rawQuery.trim().toLowerCase();
  if (!q) return [];
  const qSlug = slugifyExerciseName(q);
  const allTokens = q.split(/[^a-z0-9]+/).filter(t => t.length >= 2);
  const meaningfulTokens = allTokens.filter(t => !GENERIC_MODIFIERS.has(t));
  const qTokens = meaningfulTokens.length > 0 ? meaningfulTokens : allTokens;

  const library = await loadSharedLibrary();
  const merged = new Map<string, LibraryEntry>();
  for (const item of EXERCISE_CATALOG) {
    merged.set(item.slug, { guide: item, source: 'catalog' });
  }
  for (const [slug, guide] of library.entries()) {
    merged.set(slug, { guide, source: 'library' });
  }

  const scored: Array<LibraryEntry & { score: number }> = [];

  for (const entry of merged.values()) {
    const g = entry.guide;
    if (g.triageStatus === 'rejected') continue;
    const nameLower = g.displayName.toLowerCase();
    const aliasesLower = g.aliases.map(a => a.toLowerCase());
    let score = 0;

    if (g.slug === qSlug || nameLower === q || aliasesLower.includes(q)) {
      score = 100;
    } else if (
      nameLower.includes(q) ||
      q.includes(nameLower) ||
      aliasesLower.some(a => a.includes(q) || q.includes(a))
    ) {
      score = 70;
    } else if (qTokens.length > 0) {
      const hay = `${nameLower} ${aliasesLower.join(' ')} ${g.slug.replace(/-/g, ' ')}`;
      const matched = qTokens.filter(t => hay.includes(t));
      if (matched.length > 0) {
        score = Math.round((matched.length / qTokens.length) * 55);
      }
    }

    if (score >= 35) {
      if (g.triageStatus === 'approved') score += 5;
      if (entry.source === 'library') score += 3;
      if (g.svgFrames && g.svgFrames.length >= 2) score += 2;
      scored.push({ ...entry, score });
    }
  }

  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, limit);
}

export async function listAllLibraryExercises(): Promise<
  Array<ExerciseGuide & { source: 'library' | 'catalog'; triageStatus: ExerciseTriageStatus }>
> {
  const library = await loadSharedLibrary();
  const merged = new Map<
    string,
    ExerciseGuide & { source: 'library' | 'catalog'; triageStatus: ExerciseTriageStatus }
  >();

  for (const item of EXERCISE_CATALOG) {
    merged.set(item.slug, {
      ...item,
      source: 'catalog',
      triageStatus: 'approved',
      createdAt: item.createdAt ?? 0,
      updatedAt: item.updatedAt ?? 0,
    });
  }

  for (const [slug, guide] of library.entries()) {
    merged.set(slug, {
      ...guide,
      source: 'library',
      triageStatus: guide.triageStatus ?? 'pending',
      createdAt: guide.createdAt ?? guide.updatedAt ?? 0,
      updatedAt: guide.updatedAt ?? guide.createdAt ?? 0,
    });
  }

  return Array.from(merged.values());
}

export async function deleteExerciseFromLibrary(slug: string): Promise<void> {
  const clean = slugifyExerciseName(slug);
  if (!clean) return;
  const library = await loadSharedLibrary();
  library.delete(clean);

  const token = await getServerAccessToken();
  if (token) {
    const url = `https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/(default)/documents/exercises/${encodeURIComponent(clean)}`;
    await fetch(url, {
      method: 'DELETE',
      headers: {
        Authorization: `Bearer ${token}`,
        'x-goog-user-project': PROJECT_ID,
      },
      signal: AbortSignal.timeout(6000),
    }).catch(() => {});
  }
}

export async function saveExerciseToLibrary(
  raw: ExerciseGuide,
  options?: { triageStatus?: ExerciseTriageStatus }
): Promise<ExerciseGuide> {
  const slug = slugifyExerciseName(raw.slug || raw.displayName);
  if (!slug) throw new Error('Exercise slug or displayName is required.');

  const cleanImageFrames = (raw.imageFrames ?? [])
    .filter((u): u is string => typeof u === 'string' && /^https?:\/\//i.test(u.trim()))
    .map(u => u.trim())
    .slice(0, 4);
  const cleanFk = sanitizeFkSpec(raw.fkAnimation);
  const cleanSvgMarkup = sanitizeAnimatedSvg(raw.svgMarkup);
  const cleanFrames = (raw.svgFrames ?? [])
    .map(sanitizeSvgFrame)
    .filter((f): f is string => Boolean(f))
    .slice(0, 4);

  const library = await loadSharedLibrary();
  const existing = library.get(slug);
  const now = Date.now();
  const triageStatus: ExerciseTriageStatus =
    options?.triageStatus ?? raw.triageStatus ?? existing?.triageStatus ?? 'pending';

  const normalized: ExerciseGuide = {
    slug,
    displayName: raw.displayName.trim(),
    aliases: Array.from(new Set((raw.aliases ?? []).map(a => a.trim().toLowerCase()).filter(Boolean))),
    movementPattern: raw.movementPattern || 'cardio',
    bodyRegions: raw.bodyRegions ?? ['full-body'],
    primaryMuscles: raw.primaryMuscles ?? [],
    secondaryMuscles: raw.secondaryMuscles ?? [],
    equipmentRequired: raw.equipmentRequired ?? [],
    shortCue: (raw.shortCue || '').trim(),
    steps: (raw.steps ?? []).map(s => s.trim()).filter(Boolean).slice(0, 6),
    commonMistakes: (raw.commonMistakes ?? []).map(s => s.trim()).filter(Boolean).slice(0, 5),
    animStyle: raw.animStyle || 'squat',
    ...(cleanImageFrames.length >= 1 ? { imageFrames: cleanImageFrames } : {}),
    ...(cleanFk ? { fkAnimation: cleanFk } : {}),
    ...(cleanSvgMarkup ? { svgMarkup: cleanSvgMarkup } : {}),
    ...(cleanFrames.length >= 2 ? { svgFrames: cleanFrames } : {}),
    triageStatus,
    createdAt: existing?.createdAt ?? raw.createdAt ?? now,
    updatedAt: now,
  };

  library.set(slug, normalized);

  const token = await getServerAccessToken();
  if (token) {
    const url = `https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/(default)/documents/exercises/${encodeURIComponent(slug)}`;
    const fields: Record<string, FirestoreVal> = {
      slug: { stringValue: normalized.slug },
      displayName: { stringValue: normalized.displayName },
      aliases: toStrArrayVal(normalized.aliases),
      movementPattern: { stringValue: normalized.movementPattern },
      bodyRegions: toStrArrayVal(normalized.bodyRegions),
      primaryMuscles: toStrArrayVal(normalized.primaryMuscles),
      secondaryMuscles: toStrArrayVal(normalized.secondaryMuscles),
      equipmentRequired: toStrArrayVal(normalized.equipmentRequired),
      shortCue: { stringValue: normalized.shortCue },
      steps: toStrArrayVal(normalized.steps),
      commonMistakes: toStrArrayVal(normalized.commonMistakes),
      animStyle: { stringValue: normalized.animStyle },
      triageStatus: { stringValue: normalized.triageStatus ?? 'pending' },
      createdAt: { integerValue: String(normalized.createdAt ?? now) },
      updatedAt: { integerValue: String(normalized.updatedAt ?? now) },
    };
    if (normalized.imageFrames && normalized.imageFrames.length >= 1) {
      fields.imageFrames = toStrArrayVal(normalized.imageFrames);
    }
    if (normalized.fkAnimation) {
      fields.fkAnimationJson = { stringValue: JSON.stringify(normalized.fkAnimation) };
    }
    if (normalized.svgMarkup) {
      fields.svgMarkup = { stringValue: normalized.svgMarkup };
    }
    if (normalized.svgFrames && normalized.svgFrames.length >= 2) {
      fields.svgFrames = toStrArrayVal(normalized.svgFrames);
    }

    const res = await fetch(url, {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${token}`,
        'x-goog-user-project': PROJECT_ID,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ fields }),
      signal: AbortSignal.timeout(6000),
    });
    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      throw new Error(`Failed to persist exercise to library (${res.status}): ${errText.slice(0, 180)}`);
    }
  }

  return normalized;
}
