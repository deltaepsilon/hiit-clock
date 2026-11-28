import { NextRequest, NextResponse } from 'next/server';
import type { ExerciseGuide } from '@/data/exercises';
import {
  findSimilarExercises,
  getExerciseFromLibrary,
  saveExerciseToLibrary,
} from '@/lib/exercise-library';
import { checkRateLimit } from '@/lib/gemini';

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const slug = (searchParams.get('slug') || '').trim();
  const q = (searchParams.get('q') || '').trim();

  if (slug) {
    const found = await getExerciseFromLibrary(slug);
    if (!found) {
      return NextResponse.json({ exercise: null, source: null });
    }
    return NextResponse.json({ exercise: found.guide, source: found.source });
  }

  if (q) {
    const matches = await findSimilarExercises(q, 5);
    return NextResponse.json({
      bestMatch: matches[0]?.guide ?? null,
      bestSource: matches[0]?.source ?? null,
      matches: matches.map(m => ({ ...m.guide, source: m.source, score: m.score })),
    });
  }

  return NextResponse.json({ matches: [] });
}

export async function POST(request: NextRequest) {
  const ip = request.headers.get('x-forwarded-for') || 'local';
  if (!checkRateLimit(`exercises-save:${ip}`, 20)) {
    return NextResponse.json({ error: 'Rate limit exceeded' }, { status: 429 });
  }

  const body = (await request.json().catch(() => ({}))) as { exercise?: ExerciseGuide };
  if (!body.exercise || !body.exercise.displayName) {
    return NextResponse.json({ error: 'exercise.displayName is required' }, { status: 400 });
  }

  try {
    const saved = await saveExerciseToLibrary(body.exercise, { triageStatus: 'pending' });
    return NextResponse.json({ exercise: saved, source: 'library' });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to save exercise' },
      { status: 500 }
    );
  }
}
