import { NextRequest, NextResponse } from 'next/server';
import { callGeminiJson, checkRateLimit, isGeminiConfigured } from '@/lib/gemini';

export interface AnimationOption {
  id: string;
  label: string;
  svgFrames: string[];
}

function sanitizeSvgFrame(raw: string): string | null {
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

  try {
    const result = await callGeminiJson<{
      options?: Array<{ label?: string; svgFrames?: string[] }>;
    }>({
      systemInstruction: `You are a biomechanical vector animator creating clean 3-frame SVG exercise loops for HIIT Clock.
Return strict JSON:
{
  "options": [
    { "label": string, "svgFrames": [string, string, string] },
    { "label": string, "svgFrames": [string, string, string] },
    { "label": string, "svgFrames": [string, string, string] }
  ]
}
Strict rules for EVERY option:
- Generate EXACTLY 3 distinct animation options (e.g. Option 1: Side profile, Option 2: Front/3/4 view, Option 3: Emphasized range-of-motion or equipment path).
- Each option has a short 2-3 word "label" and EXACTLY 3 strings in "svgFrames": Frame 1 = Start pose, Frame 2 = Mid-rep transition, Frame 3 = Peak/Bottom pose.
- Each string is inner SVG markup ONLY for viewBox="0 0 64 64" (NO outer <svg> tag).
- Use ONLY <circle>, <line>, <path>, <rect>, <ellipse> primitives. Coordinates MUST stay within 6..58.
- Draw a clear, well-proportioned athletic figure: head <circle r="4.5" />, distinct torso, shoulders/elbows/hands, hips/knees/feet, and a subtle floor line <line x1="8" y1="56" x2="56" y2="56" stroke-width="2" opacity="0.35" /> when grounded (or bar line y="9" for hanging exercises).
- Make the movement between Frame 1 -> Frame 2 -> Frame 3 visually dramatic and unmistakable!
- Use fill="var(--skin-accent)" stroke="none" (or stroke="var(--skin-accent)") for equipment (kettlebell, dumbbell, barbell, motion arrow/arc) so the movement reads instantly at small sizes.`,
      turns: [
        {
          role: 'user',
          text: `Exercise: "${name}"${additionalPrompt ? `\nAdditional visual/movement description: ${additionalPrompt}` : ''}${
            body.shortCue ? `\nCue: ${body.shortCue}` : ''
          }${body.steps?.length ? `\nSteps: ${body.steps.join(' | ')}` : ''}\nBatch #${batchNum}: Create 3 distinct 3-frame SVG animation options${
            batchNum > 1 ? ' using fresh camera angles and clearer limb articulation than earlier batches' : ''
          }.`,
        },
      ],
      temperature: batchNum > 1 ? 0.85 : 0.65,
    });

    const cleaned: AnimationOption[] = (result.options ?? [])
      .map((opt, idx) => {
        const frames = (opt.svgFrames ?? [])
          .map(sanitizeSvgFrame)
          .filter((f): f is string => Boolean(f));
        if (frames.length < 2) return null;
        return {
          id: `opt-${Date.now()}-${batchNum}-${idx}`,
          label: (opt.label || `Option ${(body.existingCount ?? 0) + idx + 1}`).trim(),
          svgFrames: frames.slice(0, 3),
        };
      })
      .filter((o): o is AnimationOption => Boolean(o));

    if (cleaned.length === 0) {
      return NextResponse.json(
        { error: 'AI did not return valid SVG frames. Try again.' },
        { status: 502 }
      );
    }

    return NextResponse.json({ options: cleaned });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Animation generation failed' },
      { status: 500 }
    );
  }
}
