import { NextRequest, NextResponse } from 'next/server';
import { correctPeriod } from '@/core/period-exercise';
import { EQUIPMENT_CATALOG } from '@/data/equipment';
import { lookupCachedExercise } from '@/data/exercises';
import { callGeminiJson, checkRateLimit, isGeminiConfigured, type GeminiTurn } from '@/lib/gemini';
import type { Period } from '@/core/types';

interface WorkoutChatRequest {
  messages: GeminiTurn[];
  currentTimer?: {
    name?: string;
    description?: string;
    periods?: Period[];
  };
  gym?: {
    name: string;
    equipment: string[];
    notes?: string;
  } | null;
}

interface WorkoutChatResponse {
  assistantMessage: string;
  clarifyingQuestions?: string[];
  updatedTimer?: {
    name: string;
    description?: string;
    periods: Array<{
      name: string;
      type: 'prepare' | 'work' | 'rest';
      totalSeconds: number;
      targetReps?: number;
      exerciseSlug?: string;
    }>;
    equipmentRequired?: string[];
    bodyRegions?: string[];
    primaryMuscles?: string[];
  };
}

export async function POST(request: NextRequest) {
  const ip = request.headers.get('x-forwarded-for') || 'local';
  if (!checkRateLimit(`workout:${ip}`, 20)) {
    return NextResponse.json({ error: 'Rate limit exceeded' }, { status: 429 });
  }

  const body = (await request.json().catch(() => ({}))) as WorkoutChatRequest;
  const messages = Array.isArray(body.messages) ? body.messages : [];
  if (messages.length === 0) {
    return NextResponse.json({ error: 'messages array is required' }, { status: 400 });
  }

  if (!isGeminiConfigured()) {
    return NextResponse.json(
      {
        error:
          'GEMINI_API_KEY is not configured yet. Add GEMINI_API_KEY to .env.local or Firebase App Hosting secrets to enable the AI Workout Coach.',
      },
      { status: 503 }
    );
  }

  const gymContext = body.gym
    ? `ACTIVE GYM: "${body.gym.name}". Available equipment slugs: [${body.gym.equipment.join(', ')}]. ${body.gym.notes ? `Gym notes: ${body.gym.notes}` : ''} ONLY use exercises compatible with this equipment (plus bodyweight).`
    : 'ACTIVE GYM: None selected (bodyweight + standard gym equipment allowed).';

  const timerContext = body.currentTimer?.periods?.length
    ? `CURRENT TIMER STATE: ${JSON.stringify(body.currentTimer)}`
    : 'CURRENT TIMER STATE: Empty new timer.';

  const validEquipment = EQUIPMENT_CATALOG.map(e => e.slug).join(', ');

  const systemInstruction = `You are the HIIT Clock Workout Coach. You help users design and edit interval workouts via chat.
${gymContext}
${timerContext}

Return STRICT JSON matching:
{
  "assistantMessage": "Brief, friendly response explaining what you built or asking 1-2 short clarifying questions.",
  "clarifyingQuestions": ["optional short question 1", "optional short question 2"],
  "updatedTimer": {
    "name": "Workout Name",
    "description": "Short 1-2 sentence overview",
    "periods": [
      { "name": "Prepare", "type": "prepare", "totalSeconds": 10 },
      { "name": "Bicep Curls (10 reps)", "type": "work", "totalSeconds": 60, "targetReps": 10, "exerciseSlug": "bicep-curl" },
      { "name": "Rest", "type": "rest", "totalSeconds": 60 }
    ],
    "equipmentRequired": ["dumbbells"],
    "bodyRegions": ["upper-body"],
    "primaryMuscles": ["biceps"]
  }
}

Rules:
- If the user's request is broad (e.g. "I'm at a VASA and want a push and pull workout targeting upper and lower body"), include 1-2 brief clarifyingQuestions (e.g. total time, work/rest preference) AND STILL provide a great ready-to-use draft in updatedTimer so they can either start immediately or refine it.
- If the user asks to modify the existing timer (e.g. "change rest periods to 90s and interleave with 30s air squats"), mutate CURRENT TIMER STATE accurately and return the full updatedTimer.
- Always use only canonical equipment slugs from: ${validEquipment}.
- Every exercise is type "work", even when exercises follow each other without a rest. "rest" is only for actual rest.
- Keep totalSeconds >= 5 for every period.`;

  try {
    const result = await callGeminiJson<WorkoutChatResponse>({
      systemInstruction,
      turns: messages,
      temperature: 0.35,
    });

    // Enrich periods with cached exerciseSlug + aggregated equipment/muscles
    if (result.updatedTimer?.periods) {
      const equipSet = new Set<string>(result.updatedTimer.equipmentRequired ?? []);
      const regionSet = new Set<string>(result.updatedTimer.bodyRegions ?? []);
      const muscleSet = new Set<string>(result.updatedTimer.primaryMuscles ?? []);

      result.updatedTimer.periods = result.updatedTimer.periods.map(correctPeriod).map(p => {
        if (p.type !== 'work') return p;
        const cached = lookupCachedExercise(p.name);
        if (cached) {
          for (const eq of cached.equipmentRequired) equipSet.add(eq);
          for (const r of cached.bodyRegions) regionSet.add(r);
          for (const m of cached.primaryMuscles) muscleSet.add(m);
          return { ...p, exerciseSlug: p.exerciseSlug || cached.slug };
        }
        return p;
      });

      result.updatedTimer.equipmentRequired = Array.from(equipSet);
      result.updatedTimer.bodyRegions = Array.from(regionSet);
      result.updatedTimer.primaryMuscles = Array.from(muscleSet);
    }

    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to generate workout' },
      { status: 500 }
    );
  }
}
