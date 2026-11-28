import { NextRequest, NextResponse } from 'next/server';
import { EQUIPMENT_CATALOG } from '@/data/equipment';
import { EXERCISE_CATALOG, type ExerciseGuide } from '@/data/exercises';
import { verifyAdminRequest } from '@/lib/admin-auth';
import { BIOMECHANICS_SVG_SYSTEM_PROMPT } from '@/lib/biomechanics-prompt';
import {
  findSimilarExercises,
  getExerciseFromLibrary,
  saveExerciseToLibrary,
  slugifyExerciseName,
} from '@/lib/exercise-library';
import {
  callGeminiJsonWithMeta,
  callGeminiTextWithMeta,
  checkRateLimit,
  getGeminiModel,
  isGeminiConfigured,
} from '@/lib/gemini';
import type { GenerationDebugAttempt, GenerationDebugBatch } from '@/lib/generation-debug';
import { diagnoseAnimatedSvg } from '@/lib/svg-sanitize';

const GENERIC_NOISE_RE =
  /^(work|rest|prepare|prep|ready|go|break|pause|recover|recovery|descanso|recup|switch|round\s*\d*|set\s*\d*|interval\s*\d*|cycle\s*\d*|\d+|)$/i;

export async function POST(request: NextRequest) {
  const admin = await verifyAdminRequest(request);
  const ip = request.headers.get('x-forwarded-for') || 'local';
  if (!admin && !checkRateLimit(`classify:${ip}`, 30)) {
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

    const notesSystemPrompt = `You are a strength & conditioning coach for HIIT Clock.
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
- steps: 3 to 4 crisp, actionable form cues.`;

    const notesUserPrompt = `Generate form notes for exercise: "${rawName}".${extraHint ? ` Additional description: ${extraHint}` : ''}`;

    const notesTemperature = forceRegenerate ? 0.55 : 0.25;
    const svgTemperature = 0.35;
    const svgThinkingBudget = 2048;
    const svgTimeoutMs = 45_000;

    // 1. Generate coaching notes first (~1.5s) so the SVG engine gets exact posture cues (e.g. "Lie on a flat bench...")
    const notesCall = await callGeminiJsonWithMeta<{
      isExercise: boolean;
      exercise?: ExerciseGuide;
    }>({
      systemInstruction: notesSystemPrompt,
      turns: [{ role: 'user', text: notesUserPrompt }],
      temperature: notesTemperature,
      thinkingBudget: 0,
    });

    const notesResult = notesCall.data;
    const svgExerciseInput = [
      `Exercise: ${notesResult.exercise?.displayName || rawName}`,
      extraHint ? `Additional description: ${extraHint}` : '',
      notesResult.exercise?.shortCue ? `Coaching cue: ${notesResult.exercise.shortCue}` : '',
      notesResult.exercise?.steps?.length
        ? `Steps: ${notesResult.exercise.steps.slice(0, 4).join(' ')}`
        : '',
    ]
      .filter(Boolean)
      .join('\n');
    const svgUserPrompt = `**Exercise Input:**\n${svgExerciseInput}`;

    // 2. Generate the biomechanical SMIL SVG with full posture & step context
    const svgStartedAt = Date.now();
    const svgCall = notesResult.isExercise
      ? await callGeminiTextWithMeta({
          systemInstruction: BIOMECHANICS_SVG_SYSTEM_PROMPT,
          turns: [{ role: 'user', text: svgUserPrompt }],
          temperature: svgTemperature,
          thinkingBudget: svgThinkingBudget,
          timeoutMs: svgTimeoutMs,
        })
          .then(res => ({ ok: true as const, ...res }))
          .catch(err => ({
            ok: false as const,
            error: err instanceof Error ? err.message : 'SVG generation failed',
            durationMs: Date.now() - svgStartedAt,
          }))
      : { ok: false as const, error: 'Skipped (not an exercise)', durationMs: 0 };

    const svgDiagnosis = svgCall.ok ? diagnoseAnimatedSvg(svgCall.text) : { svg: null, reason: svgCall.error };

    if (notesResult.isExercise && notesResult.exercise) {
      notesResult.exercise.slug = slugifyExerciseName(notesResult.exercise.slug || rawName);
      if (!notesResult.exercise.aliases?.includes(rawName.toLowerCase())) {
        notesResult.exercise.aliases = [
          ...(notesResult.exercise.aliases ?? []),
          rawName.toLowerCase(),
        ];
      }
      if (svgDiagnosis.svg) {
        notesResult.exercise.svgMarkup = svgDiagnosis.svg;
      }
      // Auto-queue newly generated animations into admin triage (without overwriting an already-approved entry)
      const existing = await getExerciseFromLibrary(notesResult.exercise.slug).catch(() => null);
      if (!existing || existing.source !== 'library' || existing.guide.triageStatus !== 'approved') {
        await saveExerciseToLibrary(notesResult.exercise, { triageStatus: 'pending' }).catch(
          () => {}
        );
      }
    }

    let debug: GenerationDebugBatch | undefined;
    if (admin) {
      const svgAttempt: GenerationDebugAttempt = svgCall.ok
        ? {
            label: 'Initial Biomechanics SVG',
            userPrompt: svgUserPrompt,
            status: svgDiagnosis.svg ? 'ok' : 'rejected',
            reason: svgDiagnosis.reason,
            finishReason: svgCall.meta.finishReason,
            usageMetadata: svgCall.meta.usageMetadata,
            durationMs: svgCall.meta.durationMs,
            rawOutput: svgCall.text,
            sanitizedLength: svgDiagnosis.svg?.length,
          }
        : {
            label: 'Initial Biomechanics SVG',
            userPrompt: svgUserPrompt,
            status: 'error',
            reason: svgCall.error,
            durationMs: svgCall.durationMs,
          };

      const notesAttempt: GenerationDebugAttempt = {
        label: 'Coaching Notes JSON (temp ' + notesTemperature + ', thinkingBudget 0)',
        userPrompt: notesUserPrompt,
        status: 'ok',
        finishReason: notesCall.meta.finishReason,
        usageMetadata: notesCall.meta.usageMetadata,
        durationMs: notesCall.meta.durationMs,
        rawOutput: notesCall.rawText,
      };

      debug = {
        id: `dbg-classify-${Date.now()}`,
        timestamp: Date.now(),
        endpoint: '/api/ai/classify-exercise',
        exerciseName: rawName,
        model: getGeminiModel(),
        temperature: svgTemperature,
        thinkingBudget: svgThinkingBudget,
        timeoutMs: svgTimeoutMs,
        systemInstruction: `=== BIOMECHANICS SVG SYSTEM PROMPT ===\n${BIOMECHANICS_SVG_SYSTEM_PROMPT}\n\n=== COACHING NOTES SYSTEM PROMPT ===\n${notesSystemPrompt}`,
        attempts: [svgAttempt, notesAttempt],
      };
    }

    return NextResponse.json({
      ...notesResult,
      source: 'gemini',
      ...(debug ? { debug } : {}),
    });
  } catch (err) {
    return NextResponse.json(
      { isExercise: false, error: err instanceof Error ? err.message : 'Generation failed' },
      { status: 500 }
    );
  }
}
