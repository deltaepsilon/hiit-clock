import { NextRequest, NextResponse } from 'next/server';
import { EQUIPMENT_CATALOG } from '@/data/equipment';
import { GYM_TEMPLATES } from '@/data/gym-templates';
import { callGeminiJson, checkRateLimit, isGeminiConfigured } from '@/lib/gemini';

export async function POST(request: NextRequest) {
  const ip = request.headers.get('x-forwarded-for') || 'local';
  if (!checkRateLimit(`parse-gym:${ip}`, 20)) {
    return NextResponse.json({ error: 'Rate limit exceeded' }, { status: 429 });
  }

  const body = (await request.json().catch(() => ({}))) as {
    description?: string;
    currentEquipment?: string[];
  };
  const description = (body.description || '').trim();
  if (!description) {
    return NextResponse.json({ error: 'description is required' }, { status: 400 });
  }

  // Lightweight local keyword matcher fallback when GEMINI_API_KEY is not set
  if (!isGeminiConfigured()) {
    const lower = description.toLowerCase();
    const matched = new Set<string>(body.currentEquipment ?? []);
    for (const item of EQUIPMENT_CATALOG) {
      const slugWords = item.slug.replace(/-/g, ' ');
      if (lower.includes(slugWords) || lower.includes(item.name.toLowerCase())) {
        if (lower.includes(`no ${slugWords}`) || lower.includes(`without ${slugWords}`) || lower.includes(`remove ${slugWords}`)) {
          matched.delete(item.slug);
        } else {
          matched.add(item.slug);
        }
      }
    }
    return NextResponse.json({
      equipment: Array.from(matched),
      notes: description,
      source: 'local-fallback',
    });
  }

  const catalogList = EQUIPMENT_CATALOG.map(e => `${e.slug} (${e.name})`).join(', ');
  const templateSummary = GYM_TEMPLATES.map(t => `${t.id}: ${t.name}`).join(', ');

  try {
    const result = await callGeminiJson<{
      suggestedName?: string;
      equipment: string[];
      notes?: string;
    }>({
      systemInstruction: `You parse a user's free-text gym equipment description into canonical equipment slugs for HIIT Clock.
Allowed equipment slugs: ${catalogList}.
Known commercial templates: ${templateSummary}.
Current equipment (if modifying an existing gym): ${JSON.stringify(body.currentEquipment ?? [])}.
Return STRICT JSON: { "suggestedName"?: string, "equipment": string[], "notes"?: string }.
Only return valid slugs from the allowed list. Preserve any weight caps or special notes in "notes".`,
      turns: [{ role: 'user', text: description }],
      temperature: 0.1,
    });

    const validSet = new Set(EQUIPMENT_CATALOG.map(e => e.slug));
    const cleanEquipment = (result.equipment ?? []).filter(slug => validSet.has(slug));
    return NextResponse.json({
      suggestedName: result.suggestedName,
      equipment: Array.from(new Set(cleanEquipment)),
      notes: result.notes,
      source: 'gemini',
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to parse gym equipment' },
      { status: 500 }
    );
  }
}
