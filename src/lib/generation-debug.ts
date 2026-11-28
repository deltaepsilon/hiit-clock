export interface GeminiUsageMetadata {
  promptTokenCount?: number;
  candidatesTokenCount?: number;
  thoughtsTokenCount?: number;
  totalTokenCount?: number;
}

export interface GenerationDebugAttempt {
  label: string;
  userPrompt: string;
  status: 'ok' | 'rejected' | 'error';
  reason?: string;
  finishReason?: string;
  usageMetadata?: GeminiUsageMetadata;
  durationMs: number;
  rawOutput?: string;
  sanitizedLength?: number;
}

export interface GenerationDebugBatch {
  id: string;
  timestamp: number;
  endpoint: '/api/ai/exercise-animations' | '/api/ai/classify-exercise';
  exerciseName: string;
  batchNum?: number;
  model: string;
  temperature: number;
  thinkingBudget: number;
  timeoutMs: number;
  systemInstruction: string;
  attempts: GenerationDebugAttempt[];
}
