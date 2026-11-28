import { NextRequest, NextResponse } from 'next/server';
import { EQUIPMENT_CATALOG } from '@/data/equipment';
import { EXERCISE_CATALOG, type ExerciseGuide } from '@/data/exercises';
import { BIOMECHANICS_SVG_SYSTEM_PROMPT } from '@/lib/biomechanics-prompt';
import {
  findSimilarExercises,
  getExerciseFromLibrary,
  saveExerciseToLibrary,
  slugifyExerciseName,
} from '@/lib/exercise-library';
import { callGeminiJson, callGeminiText, checkRateLimit, isGeminiConfigured } from '@/lib/gemini';
import { sanitizeAnimatedSvg } from '@/lib/svg-sanitize';

const GENERIC_NOISE_RE =
  /^(work|rest|prepare|prep|ready|go|break|pause|recover|recovery|descanso|recup|switch|round\s*\d*|set\s*\d*|interval\s*\d*|cycle\s*\d*|\d+|)$/i;

export async function POST(request: NextRequest) {
  const ip = request.headers.get('x-forwarded-for') || 'local';
  if (!checkRateLimit(`classify:${ip}`, 30)) {
    return NextResponse.json({ error: 'Rate limit exceeded' }, { status: 429 });
  }

  const body = (await request.json().catch(() => ({}))) as {
    name?: string;
    forceRegenerate?: boolean;
    variationHint?: string;
    additionalPrompt?: string;
  };
  const rawName = (body.name || '').trim();
  const extraHint = (body.additionalPrompt || body.variationHint || '').trim();
  const forceRegenerate = Boolean(body.forceRegenerate || extraHint);

  if (!rawName || GENERIC_NOISE_RE.test(rawName)) {
    return NextResponse.json({ isExercise: false, source: 'filter' });
  }

  // 1. Check shared Firestore library + built-in catalog unless user asked to regenerate
  if (!forceRegenerate) {
    const matches = await findSimilarExercises(rawName, 4);
    if (matches.length > 0 && matches[0].score >= 55) {
      return NextResponse.json({
        isExercise: true,
        exercise: matches[0].guide,
        alternatives: matches.slice(1).map(m => m.guide),
        source: matches[0].source,
      });
    }
  }

  // 2. Gemini Flash generation: structured coaching notes + biomechanical SMIL SVG in parallel
  if (!isGeminiConfigured()) {
    return NextResponse.json({
      isExercise: false,
      source: 'unconfigured',
      note: 'Set GEMINI_API_KEY to generate custom AI notes and animations.',
    });
  }

  try {
    const knownSlugs = EXERCISE_CATALOG.map(e => e.slug).join(', ');
    const knownEquipment = EQUIPMENT_CATALOG.map(e => e.slug).join(', ');

    const [notesResult, svgRaw] = await Promise.all([
      callGeminiJson<{
        isExercise: boolean;
        exercise?: ExerciseGuide;
      }>({
        systemInstruction: `You are a strength & conditioning coach for HIIT Clock.
Return strict JSON:
{
  "isExercise": boolean,
  "exercise"?: {
    "slug": string,
    "displayName": string,
    "aliases": string[],
    "movementPattern": "push"|"pull"|"hinge"|"squat"|"lunge"|"carry"|"rotation"|"cardio"|"isometric",
    "bodyRegions": ("upper-body"|"lower-body"|"core"|"posterior-chain"|"full-body")[],
    "primaryMuscles": ("chest"|"upper-back"|"lats"|"shoulders"|"biceps"|"triceps"|"forearms"|"quads"|"hamstrings"|"glutes"|"calves"|"abs"|"obliques"|"lower-back")[],
    "secondaryMuscles": string[],
    "equipmentRequired": string[],
    "shortCue": string,
    "steps": string[],
    "commonMistakes": string[],
    "animStyle": "squat"|"push"|"hinge"|"plank"|"cardio"|"pull"|"lunge"|"curl"
  }
}
Rules:
- If the name is not a physical exercise (e.g. "Rest", "Round 1", "Switch", "Farming"), return { "isExercise": false }.
- Prefer matching existing slugs when synonymous unless generating a fresh custom variation: ${knownSlugs}.
- Only use equipmentRequired slugs from: ${knownEquipment} (or [] for bodyweight).
- steps: 3 to 4 crisp, actionable form cues.`,
        turns: [
          {
            role: 'user',
            text: `Generate form notes for exercise: "${rawName}".${extraHint ? ` Additional description: ${extraHint}` : ''}`,
          },
        ],
        temperature: forceRegenerate ? 0.55 : 0.25,
        thinkingBudget: 0,
      }),
      callGeminiText({
        systemInstruction: BIOMECHANICS_SVG_SYSTEM_PROMPT,
        turns: [
          {
            role: 'user',
            text: `**Exercise Input:**\nExercise: ${rawName}${extraHint ? `\nAdditional description: ${extraHint}` : ''}`,
          },
        ],
        temperature: 0.35,
        thinkingBudget: 1024,
        timeoutMs: 45_000,
      }).catch(() => ''),
    ]);

    if (notesResult.isExercise && notesResult.exercise) {
      notesResult.exercise.slug = slugifyExerciseName(notesResult.exercise.slug || rawName);
      if (!notesResult.exercise.aliases?.includes(rawName.toLowerCase())) {
        notesResult.exercise.aliases = [
          ...(notesResult.exercise.aliases ?? []),
          rawName.toLowerCase(),
        ];
      }
      const cleanSvg = sanitizeAnimatedSvg(svgRaw);
      if (cleanSvg) {
        notesResult.exercise.svgMarkup = cleanSvg;
      }
      // Auto-queue newly generated animations into admin triage (without overwriting an already-approved entry)
      const existing = await getExerciseFromLibrary(notesResult.exercise.slug).catch(() => null);
      if (!existing || existing.source !== 'library' || existing.guide.triageStatus !== 'approved') {
        await saveExerciseToLibrary(notesResult.exercise, { triageStatus: 'pending' }).catch(
          () => {}
        );
      }
    }

    return NextResponse.json({ ...notesResult, source: 'gemini' });
  } catch (err) {
    return NextResponse.json(
      { isExercise: false, error: err instanceof Error ? err.message : 'Generation failed' },
      { status: 500 }
    );
  }
}
