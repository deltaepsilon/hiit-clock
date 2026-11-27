import { NextRequest, NextResponse } from 'next/server';
import type { SessionPeriodEntry, WorkoutSession } from '@/core/sessions-store';
import { callGeminiJson, checkRateLimit, isGeminiConfigured, type GeminiTurn } from '@/lib/gemini';

interface WorkoutLogRequest {
  session: WorkoutSession;
  messages: GeminiTurn[];
}

interface WorkoutLogResponse {
  assistantMessage: string;
  sessionNotes?: string;
  updatedEntries: SessionPeriodEntry[];
}

export async function POST(request: NextRequest) {
  const ip = request.headers.get('x-forwarded-for') || 'local';
  if (!checkRateLimit(`workout-log:${ip}`, 20)) {
    return NextResponse.json({ error: 'Rate limit exceeded' }, { status: 429 });
  }

  const body = (await request.json().catch(() => ({}))) as WorkoutLogRequest;
  if (!body.session || !Array.isArray(body.messages) || body.messages.length === 0) {
    return NextResponse.json({ error: 'session and messages are required' }, { status: 400 });
  }

  if (!isGeminiConfigured()) {
    return NextResponse.json(
      {
        error:
          'GEMINI_API_KEY is not configured yet. You can still log reps, weights, and full/partial completion manually below.',
      },
      { status: 503 }
    );
  }

  const systemInstruction = `You are the HIIT Clock Workout Log Assistant. You update a user's completed workout session log based on natural language.
CURRENT SESSION: ${JSON.stringify(body.session)}

Return STRICT JSON matching:
{
  "assistantMessage": "Concise confirmation of what you updated.",
  "sessionNotes": "optional updated session notes",
  "updatedEntries": [ ...full array of entries with same length and periodIndex/periodId/periodName preserved... ]
}

Rules:
- Each entry has: { periodIndex, periodId, periodName, exerciseSlug?, status: "completed"|"partial"|"skipped", targetReps?, actualReps?, weight?, weightUnit: "lb"|"kg", durationSeconds, notes? }.
- Handle bulk and relative edits accurately (e.g., "mark all 20 sets of 3 pullups complete" -> set all 20 entries to status "completed", actualReps 3; "actually the last 3 sets were only 2 pullups" -> update the last 3 entries to status "partial", actualReps 2; "set 4 was partial: 3 reps at 5lbs" -> update index 3).
- Preserve all entries not mentioned by the user.`;

  try {
    const result = await callGeminiJson<WorkoutLogResponse>({
      systemInstruction,
      turns: body.messages,
      temperature: 0.15,
    });
    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to update workout log' },
      { status: 500 }
    );
  }
}
