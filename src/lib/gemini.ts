import type { GeminiUsageMetadata } from '@/lib/generation-debug';

const GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-2.5-flash';

const rateWindows = new Map<string, { count: number; resetAt: number }>();

export function getGeminiModel(): string {
  return GEMINI_MODEL;
}

export function checkRateLimit(key: string, maxPerMinute = 20): boolean {
  const now = Date.now();
  const entry = rateWindows.get(key);
  if (!entry || entry.resetAt <= now) {
    rateWindows.set(key, { count: 1, resetAt: now + 60_000 });
    return true;
  }
  if (entry.count >= maxPerMinute) return false;
  entry.count++;
  return true;
}

export interface GeminiTurn {
  role: 'user' | 'model';
  text: string;
}

export interface GeminiCallMeta {
  model: string;
  temperature: number;
  thinkingBudget: number;
  timeoutMs: number;
  finishReason?: string;
  usageMetadata?: GeminiUsageMetadata;
  durationMs: number;
}

export function isGeminiConfigured(): boolean {
  return Boolean(process.env.GEMINI_API_KEY);
}

interface GeminiApiResponse {
  candidates?: Array<{
    finishReason?: string;
    content?: {
      parts?: Array<{ text?: string; thought?: boolean }>;
    };
  }>;
  usageMetadata?: GeminiUsageMetadata;
}

function extractGeminiText(data: GeminiApiResponse): string {
  const parts = data.candidates?.[0]?.content?.parts ?? [];
  const answerParts = parts
    .filter(p => !p.thought && typeof p.text === 'string')
    .map(p => p.text as string);
  if (answerParts.length > 0) {
    return answerParts.join('');
  }
  return parts.find(p => typeof p.text === 'string')?.text ?? '';
}

export async function callGeminiJsonWithMeta<T>({
  systemInstruction,
  turns,
  temperature = 0.4,
  thinkingBudget = 0,
  timeoutMs = 45_000,
}: {
  systemInstruction: string;
  turns: GeminiTurn[];
  temperature?: number;
  thinkingBudget?: number;
  timeoutMs?: number;
}): Promise<{ data: T; rawText: string; meta: GeminiCallMeta }> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured on the server.');
  }

  const startedAt = Date.now();
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(GEMINI_MODEL)}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: systemInstruction }] },
      contents: turns.map(t => ({
        role: t.role,
        parts: [{ text: t.text }],
      })),
      generationConfig: {
        temperature,
        responseMimeType: 'application/json',
        thinkingConfig: { thinkingBudget },
      },
    }),
    signal: AbortSignal.timeout(timeoutMs),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`Gemini API error (${res.status}): ${errText.slice(0, 240)}`);
  }

  const payload = (await res.json()) as GeminiApiResponse;
  const rawText = extractGeminiText(payload);
  if (!rawText) {
    throw new Error('Gemini returned an empty response.');
  }

  return {
    data: JSON.parse(rawText) as T,
    rawText,
    meta: {
      model: GEMINI_MODEL,
      temperature,
      thinkingBudget,
      timeoutMs,
      finishReason: payload.candidates?.[0]?.finishReason,
      usageMetadata: payload.usageMetadata,
      durationMs: Date.now() - startedAt,
    },
  };
}

export async function callGeminiJson<T>(
  opts: Parameters<typeof callGeminiJsonWithMeta<T>>[0]
): Promise<T> {
  const { data } = await callGeminiJsonWithMeta<T>(opts);
  return data;
}

export async function callGeminiTextWithMeta({
  systemInstruction,
  turns,
  temperature = 0.4,
  thinkingBudget = 1024,
  timeoutMs = 45_000,
}: {
  systemInstruction: string;
  turns: GeminiTurn[];
  temperature?: number;
  thinkingBudget?: number;
  timeoutMs?: number;
}): Promise<{ text: string; meta: GeminiCallMeta }> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured on the server.');
  }

  const startedAt = Date.now();
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(GEMINI_MODEL)}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: systemInstruction }] },
      contents: turns.map(t => ({
        role: t.role,
        parts: [{ text: t.text }],
      })),
      generationConfig: {
        temperature,
        thinkingConfig: { thinkingBudget },
      },
    }),
    signal: AbortSignal.timeout(timeoutMs),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`Gemini API error (${res.status}): ${errText.slice(0, 240)}`);
  }

  const payload = (await res.json()) as GeminiApiResponse;
  const rawText = extractGeminiText(payload);
  if (!rawText) {
    throw new Error('Gemini returned an empty response.');
  }

  return {
    text: rawText,
    meta: {
      model: GEMINI_MODEL,
      temperature,
      thinkingBudget,
      timeoutMs,
      finishReason: payload.candidates?.[0]?.finishReason,
      usageMetadata: payload.usageMetadata,
      durationMs: Date.now() - startedAt,
    },
  };
}

export async function callGeminiText(
  opts: Parameters<typeof callGeminiTextWithMeta>[0]
): Promise<string> {
  const { text } = await callGeminiTextWithMeta(opts);
  return text;
}
