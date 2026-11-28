import { NextRequest, NextResponse } from 'next/server';
import { BIOMECHANICS_SVG_SYSTEM_PROMPT } from '@/lib/biomechanics-prompt';
import { callGeminiText, checkRateLimit, isGeminiConfigured } from '@/lib/gemini';
import { sanitizeAnimatedSvg } from '@/lib/svg-sanitize';

export interface AnimationOption {
  id: string;
  label: string;
  svgMarkup?: string;
  svgFrames?: string[];
}

const VARIATION_PRESETS = [
  {
    label: 'Standard Form',
    note: 'Clean textbook execution at 4s tempo with a clear isometric hold at peak.',
  },
  {
    label: 'Deep Range + Cue',
    note: 'Emphasize full end-range mobility and highlight the target muscle tension zone with a #ef4444 dashed arc.',
  },
  {
    label: 'Staggered Depth',
    note: 'Show subtle near/far limb depth (#1e293b near, #94a3b8 far) and #3b82f6 joint alignment markers.',
  },
] as const;

export async function POST(request: NextRequest) {
  const ip = request.headers.get('x-forwarded-for') || 'local';
  if (!checkRateLimit(`anim-opts:${ip}`, 20)) {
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
  };
  const name = (body.name || '').trim();
  const additionalPrompt = (body.additionalPrompt || '').trim();
  if (!name) {
    return NextResponse.json({ error: 'Exercise name is required.' }, { status: 400 });
  }

  const batchNum = Math.floor((body.existingCount ?? 0) / 3) + 1;
  const exerciseInput = [
    `Exercise: ${name}`,
    additionalPrompt ? `Additional description: ${additionalPrompt}` : '',
    body.shortCue ? `Coaching cue: ${body.shortCue}` : '',
    body.steps?.length ? `Steps: ${body.steps.slice(0, 4).join(' ')}` : '',
  ]
    .filter(Boolean)
    .join('\n');

  const settled = await Promise.allSettled(
    VARIATION_PRESETS.map(async (preset, idx) => {
      const raw = await callGeminiText({
        systemInstruction: BIOMECHANICS_SVG_SYSTEM_PROMPT,
        turns: [
          {
            role: 'user',
            text: `**Exercise Input:**\n${exerciseInput}\n\nVariation focus: ${preset.note}${
              batchNum > 1 ? ` (Batch #${batchNum}: refine joint kinematics and make the posture even clearer.)` : ''
            }`,
          },
        ],
        temperature: batchNum > 1 ? 0.55 : 0.35,
        thinkingBudget: 1024,
        timeoutMs: 45_000,
      });

      const svgMarkup = sanitizeAnimatedSvg(raw);
      if (!svgMarkup) return null;
      return {
        id: `opt-${Date.now()}-${batchNum}-${idx}`,
        label: batchNum > 1 ? `${preset.label} #${batchNum}` : preset.label,
        svgMarkup,
      } satisfies AnimationOption;
    })
  );

  const cleaned: AnimationOption[] = [];
  let firstErr: string | null = null;
  for (const r of settled) {
    if (r.status === 'fulfilled' && r.value) {
      cleaned.push(r.value);
    } else if (r.status === 'rejected' && !firstErr) {
      firstErr = r.reason instanceof Error ? r.reason.message : 'Animation generation failed';
    }
  }

  if (cleaned.length === 0) {
    return NextResponse.json(
      { error: firstErr || 'AI did not return valid SMIL SVG markup. Try again.' },
      { status: 502 }
    );
  }

  return NextResponse.json({ options: cleaned });
}
