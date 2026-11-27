import { NextRequest, NextResponse } from 'next/server';
import { EQUIPMENT_CATALOG } from '@/data/equipment';
import { EXERCISE_CATALOG, lookupCachedExercise, type ExerciseGuide } from '@/data/exercises';
import { callGeminiJson, checkRateLimit, isGeminiConfigured } from '@/lib/gemini';

const GENERIC_NOISE_RE =
  /^(work|rest|prepare|prep|ready|go|break|pause|recover|recovery|descanso|recup|switch|round\s*\d*|set\s*\d*|interval\s*\d*|cycle\s*\d*|\d+|)$/i;

export async function POST(request: NextRequest) {
  const ip = request.headers.get('x-forwarded-for') || 'local';
  if (!checkRateLimit(`classify:${ip}`, 30)) {
    return NextResponse.json({ error: 'Rate limit exceeded' }, { status: 429 });
  }

  const body = (await request.json().catch(() => ({}))) as { name?: string };
  const rawName = (body.name || '').trim();
  if (!rawName || GENERIC_NOISE_RE.test(rawName)) {
    return NextResponse.json({ isExercise: false, source: 'filter' });
  }

  // 1. Instant local cache hit
  const cached = lookupCachedExercise(rawName);
  if (cached) {
    return NextResponse.json({ isExercise: true, exercise: cached, source: 'cache' });
  }

  // 2. Gemini Flash fallback for unseen exercises
  if (!isGeminiConfigured()) {
    return NextResponse.json({
      isExercise: false,
      source: 'unconfigured',
      note: 'Set GEMINI_API_KEY to classify custom exercises beyond the built-in catalog.',
    });
  }

  try {
    const knownSlugs = EXERCISE_CATALOG.map(e => e.slug).join(', ');
    const knownEquipment = EQUIPMENT_CATALOG.map(e => e.slug).join(', ');

    const result = await callGeminiJson<{
      isExercise: boolean;
      exercise?: ExerciseGuide;
    }>({
      systemInstruction: `You classify fitness interval period names for HIIT Clock.
Return strict JSON: { "isExercise": boolean, "exercise"?: { "slug": string, "displayName": string, "aliases": string[], "movementPattern": "push"|"pull"|"hinge"|"squat"|"lunge"|"carry"|"rotation"|"cardio"|"isometric", "bodyRegions": ("upper-body"|"lower-body"|"core"|"posterior-chain"|"full-body")[], "primaryMuscles": ("chest"|"upper-back"|"lats"|"shoulders"|"biceps"|"triceps"|"forearms"|"quads"|"hamstrings"|"glutes"|"calves"|"abs"|"obliques"|"lower-back")[], "secondaryMuscles": string[], "equipmentRequired": string[], "shortCue": string, "steps": string[], "commonMistakes": string[], "animStyle": "squat"|"push"|"hinge"|"plank"|"cardio"|"pull"|"lunge"|"curl" } }.
If the name is not a physical exercise (e.g. "Rest", "Round 1", "Switch", "Farming"), return { "isExercise": false }.
Prefer matching existing slugs when synonymous: ${knownSlugs}.
Only use equipmentRequired slugs from: ${knownEquipment} (or [] for bodyweight).`,
      turns: [{ role: 'user', text: `Classify period name: "${rawName}"` }],
      temperature: 0.2,
    });

    return NextResponse.json({ ...result, source: 'gemini' });
  } catch (err) {
    return NextResponse.json(
      { isExercise: false, error: err instanceof Error ? err.message : 'Classification failed' },
      { status: 500 }
    );
  }
}
