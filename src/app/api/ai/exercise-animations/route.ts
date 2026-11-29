import { NextRequest, NextResponse } from 'next/server';
import { verifyAdminRequest } from '@/lib/admin-auth';
import { FK_ANIMATION_SYSTEM_PROMPT } from '@/lib/biomechanics-prompt';
import { sanitizeFkSpec, type FkAnimationSpec } from '@/lib/fk-engine';
import {
  callGeminiJsonWithMeta,
  checkRateLimit,
  getGeminiModel,
  isGeminiConfigured,
} from '@/lib/gemini';
import type { GenerationDebugAttempt, GenerationDebugBatch } from '@/lib/generation-debug';

export interface AnimationOption {
  id: string;
  label: string;
  fkAnimation?: FkAnimationSpec;
  svgMarkup?: string;
  svgFrames?: string[];
}

const VARIATION_PRESETS = [
  {
    label: 'Standard Form',
    note: 'Clean textbook execution with balanced tempo (durationSec 3.0-3.6) and a brief peakHold (0.14).',
  },
  {
    label: 'Deep Range',
    note: 'Emphasize full end-range mobility/depth with a slightly longer isometric peakHold (0.22).',
  },
  {
    label: 'Alternate Tempo',
    note: 'Show a crisp athletic rep with staggered near/far limb offset (+6 to +10 deg) for visual depth.',
  },
] as const;

export async function POST(request: NextRequest) {
  const admin = await verifyAdminRequest(request);
  const ip = request.headers.get('x-forwarded-for') || 'local';
  if (!admin && !checkRateLimit(`anim-opts:${ip}`, 20)) {
    return NextResponse.json({ error: 'Rate limit exceeded' }, { status: 429 });
  }

  if (!isGeminiConfigured()) {
    return NextResponse.json(
      { error: 'GEMINI_API_KEY is not configured on the server.' },
      { status: 503 }
    );
  }

  const body = (await request.json().catch(() => ({}))) as {
    name?: string;
    shortCue?: string;
    steps?: string[];
    additionalPrompt?: string;
    existingCount?: number;
    count?: number;
  };
  const name = (body.name || '').trim();
  const additionalPrompt = (body.additionalPrompt || '').trim();
  if (!name) {
    return NextResponse.json({ error: 'Exercise name is required.' }, { status: 400 });
  }

  const requestedCount = body.count === 1 ? 1 : 3;
  const presets = VARIATION_PRESETS.slice(0, requestedCount);

  const batchNum = Math.floor((body.existingCount ?? 0) / requestedCount) + 1;
  const temperature = batchNum > 1 ? 0.55 : 0.3;
  const thinkingBudget = 0;
  const timeoutMs = 25_000;

  const exerciseInput = [
    `Exercise: ${name}`,
    additionalPrompt ? `Additional description: ${additionalPrompt}` : '',
    body.shortCue ? `Coaching cue: ${body.shortCue}` : '',
    body.steps?.length ? `Steps: ${body.steps.slice(0, 4).join(' ')}` : '',
  ]
    .filter(Boolean)
    .join('\n');

  const settled = await Promise.all(
    presets.map(async (preset, idx) => {
      const label = batchNum > 1 ? `${preset.label} #${batchNum}` : preset.label;
      const userPrompt = `Generate FK keyframes for:\n${exerciseInput}\n\nVariation focus: ${preset.note}${
        batchNum > 1 ? ` (Batch #${batchNum}: try a distinct posture or depth variation.)` : ''
      }`;
      const startedAt = Date.now();

      try {
        const { data, rawText, meta } = await callGeminiJsonWithMeta<{
          label?: string;
          fkAnimation?: unknown;
        }>({
          systemInstruction: FK_ANIMATION_SYSTEM_PROMPT,
          turns: [{ role: 'user', text: userPrompt }],
          temperature,
          thinkingBudget,
          timeoutMs,
        });

        const fk = sanitizeFkSpec(data.fkAnimation);
        if (!fk) {
          const attempt: GenerationDebugAttempt = {
            label,
            userPrompt,
            status: 'rejected',
            reason: 'Invalid or incomplete fkAnimation keyframes',
            finishReason: meta.finishReason,
            usageMetadata: meta.usageMetadata,
            durationMs: meta.durationMs,
            rawOutput: rawText,
          };
          return { option: null, attempt };
        }

        const option: AnimationOption = {
          id: `opt-${Date.now()}-${batchNum}-${idx}`,
          label: (data.label || label).trim(),
          fkAnimation: fk,
        };
        const attempt: GenerationDebugAttempt = {
          label,
          userPrompt,
          status: 'ok',
          finishReason: meta.finishReason,
          usageMetadata: meta.usageMetadata,
          durationMs: meta.durationMs,
          rawOutput: rawText,
        };
        return { option, attempt };
      } catch (err) {
        const reason = err instanceof Error ? err.message : 'FK animation generation failed';
        const attempt: GenerationDebugAttempt = {
          label,
          userPrompt,
          status: 'error',
          reason,
          durationMs: Date.now() - startedAt,
        };
        return { option: null, attempt };
      }
    })
  );

  const cleaned: AnimationOption[] = [];
  const attempts: GenerationDebugAttempt[] = [];
  let firstErr: string | null = null;

  for (const r of settled) {
    attempts.push(r.attempt);
    if (r.option) {
      cleaned.push(r.option);
    } else if (!firstErr && r.attempt.reason) {
      firstErr = r.attempt.reason;
    }
  }

  const debug: GenerationDebugBatch | undefined = admin
    ? {
        id: `dbg-${Date.now()}-${batchNum}`,
        timestamp: Date.now(),
        endpoint: '/api/ai/exercise-animations',
        exerciseName: name,
        batchNum,
        model: getGeminiModel(),
        temperature,
        thinkingBudget,
        timeoutMs,
        systemInstruction: FK_ANIMATION_SYSTEM_PROMPT,
        attempts,
      }
    : undefined;

  if (cleaned.length === 0) {
    return NextResponse.json(
      {
        error: firstErr || 'AI did not return valid FK animation keyframes. Try again.',
        ...(debug ? { debug } : {}),
      },
      { status: 502 }
    );
  }

  return NextResponse.json({
    options: cleaned,
    ...(debug ? { debug } : {}),
  });
}
