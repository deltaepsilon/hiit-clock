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

const ANGLE_PRESETS = [
  { label: 'Side Profile', direction: 'Clean side-profile silhouette showing full posture and joint angles.' },
  { label: 'Front / 3/4 View', direction: 'Front or 3/4 angled athletic figure showing symmetry and limb spread.' },
  { label: 'Motion Focus', direction: 'Bold range-of-motion pose with var(--skin-accent) motion arc or equipment highlight.' },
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
  const systemInstruction = `You are a biomechanical vector animator creating a clean 3-frame SVG exercise loop for HIIT Clock.
Return strict JSON: { "label": string, "svgFrames": [string, string, string] }.
Rules:
- "label": short 2-3 word style title.
- "svgFrames": EXACTLY 3 strings of inner SVG markup ONLY for viewBox="0 0 64 64" (NO outer <svg> tag): Frame 1 = Start pose, Frame 2 = Mid-rep, Frame 3 = Peak/Bottom pose.
- Use ONLY <circle>, <line>, <path>, <rect>, <ellipse> primitives. Coordinates MUST stay within 6..58.
- Draw a clear athletic figure: head <circle r="4.5" />, torso, arms, legs, and subtle floor line <line x1="8" y1="56" x2="56" y2="56" stroke-width="2" opacity="0.35" /> when grounded (or bar at y="9" when hanging).
- Make the pose change across Frames 1 -> 2 -> 3 unmistakable.
- Use var(--skin-accent) for equipment or motion arcs.`;

  // Run 3 focused single-option calls in parallel for fast response (~2-3s total)
  const settled = await Promise.allSettled(
    ANGLE_PRESETS.map(async (preset, idx) => {
      const res = await callGeminiJson<{ label?: string; svgFrames?: string[] }>({
        systemInstruction,
        turns: [
          {
            role: 'user',
            text: `Exercise: "${name}"${additionalPrompt ? `\nAdditional visual/movement description: ${additionalPrompt}` : ''}${
              body.shortCue ? `\nCue: ${body.shortCue}` : ''
            }${body.steps?.length ? `\nSteps: ${body.steps.slice(0, 3).join(' | ')}` : ''}\nAngle: ${preset.label} — ${preset.direction}${
              batchNum > 1 ? ` (Batch #${batchNum}: try a fresh distinct visual take)` : ''
            }`,
          },
        ],
        temperature: batchNum > 1 ? 0.85 : 0.65,
        thinkingBudget: 0,
        timeoutMs: 30_000,
      });

      const frames = (res.svgFrames ?? [])
        .map(sanitizeSvgFrame)
        .filter((f): f is string => Boolean(f));
      if (frames.length < 2) return null;
      return {
        id: `opt-${Date.now()}-${batchNum}-${idx}`,
        label: (res.label || preset.label).trim(),
        svgFrames: frames.slice(0, 3),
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
      { error: firstErr || 'AI did not return valid SVG frames. Try again.' },
      { status: 502 }
    );
  }

  return NextResponse.json({ options: cleaned });
}
