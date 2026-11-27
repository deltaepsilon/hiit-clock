'use client';

import Link from 'next/link';
import { ChevronDown, Dumbbell, Loader2, Send, Sparkles, Undo2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useAuth } from '@/core/auth-provider';
import { fetchUserGyms, loadLocalGyms, type UserGym } from '@/core/gyms-store';
import type { Period } from '@/core/types';

interface ChatMessage {
  role: 'user' | 'model';
  text: string;
  questions?: string[];
}

export interface GeneratedTimerPatch {
  name: string;
  description?: string;
  periods: Period[];
  gymId?: string;
  equipmentRequired?: string[];
  bodyRegions?: string[];
  primaryMuscles?: string[];
}

export function WorkoutChatPanel({
  currentName,
  currentDescription,
  currentPeriods,
  selectedGymId,
  onSelectGymId,
  onApplyWorkout,
}: {
  currentName: string;
  currentDescription: string;
  currentPeriods: Period[];
  selectedGymId?: string;
  onSelectGymId: (gymId: string | undefined) => void;
  onApplyWorkout: (patch: GeneratedTimerPatch) => void;
}) {
  const { user } = useAuth();
  const [gyms, setGyms] = useState<UserGym[]>([]);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [undoSnapshot, setUndoSnapshot] = useState<GeneratedTimerPatch | null>(null);

  useEffect(() => {
    const local = loadLocalGyms();
    if (user && !user.isAnonymous) {
      fetchUserGyms(user.uid)
        .then(remote => setGyms(remote.length > 0 ? remote : local))
        .catch(() => setGyms(local));
    } else {
      setGyms(local);
    }
  }, [user]);

  const activeGym = gyms.find(g => g.id === selectedGymId) ?? null;

  async function sendPrompt(promptText: string) {
    const trimmed = promptText.trim();
    if (!trimmed || busy) return;

    const nextMessages: ChatMessage[] = [...messages, { role: 'user', text: trimmed }];
    setMessages(nextMessages);
    setInput('');
    setBusy(true);
    setError(null);

    try {
      const res = await fetch('/api/ai/workout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: nextMessages.map(m => ({ role: m.role, text: m.text })),
          currentTimer: {
            name: currentName,
            description: currentDescription,
            periods: currentPeriods,
          },
          gym: activeGym
            ? {
                name: activeGym.name,
                equipment: activeGym.equipment,
                notes: activeGym.notes,
              }
            : null,
        }),
      });
      const data = (await res.json()) as {
        assistantMessage?: string;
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
        error?: string;
      };

      if (!res.ok) {
        throw new Error(data.error || 'Could not reach AI Workout Coach');
      }

      setMessages(prev => [
        ...prev,
        {
          role: 'model',
          text: data.assistantMessage || 'Updated your workout.',
          questions: data.clarifyingQuestions,
        },
      ]);

      if (data.updatedTimer?.periods?.length) {
        setUndoSnapshot({
          name: currentName,
          description: currentDescription,
          periods: currentPeriods,
          gymId: selectedGymId,
        });

        onApplyWorkout({
          name: data.updatedTimer.name,
          description: data.updatedTimer.description,
          gymId: selectedGymId,
          equipmentRequired: data.updatedTimer.equipmentRequired,
          bodyRegions: data.updatedTimer.bodyRegions,
          primaryMuscles: data.updatedTimer.primaryMuscles,
          periods: data.updatedTimer.periods.map((p, idx) => ({
            id: `ai-${Date.now()}-${idx}`,
            name: p.name,
            type: p.type,
            totalSeconds: Math.max(5, Math.round(p.totalSeconds)),
            targetReps: p.targetReps,
            exerciseSlug: p.exerciseSlug,
          })),
        });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong');
    } finally {
      setBusy(false);
    }
  }

  return (
    <section
      className="space-y-3 p-3.5"
      style={{
        backgroundColor: 'var(--skin-surface)',
        color: 'var(--skin-ink)',
        border: '1.5px solid var(--skin-border)',
        borderRadius: 'var(--skin-radius)',
        boxShadow: 'var(--skin-shadow)',
      }}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-xs font-extrabold uppercase">
          <Sparkles className="h-4 w-4" style={{ color: 'var(--skin-accent)' }} />
          <span>AI Workout Coach</span>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 text-xs">
            <Dumbbell className="h-3.5 w-3.5 opacity-70" />
            <div className="relative">
              <select
                value={selectedGymId || ''}
                onChange={e => onSelectGymId(e.target.value || undefined)}
                aria-label="Select gym"
                className="cursor-pointer appearance-none rounded py-1.5 pl-2.5 pr-8 text-xs font-semibold outline-none"
                style={{
                  backgroundColor: 'var(--skin-bg)',
                  color: 'var(--skin-ink)',
                  border: '1px solid var(--skin-border)',
                }}
              >
                <option value="">Any Equipment</option>
                {gyms.map(g => (
                  <option key={g.id} value={g.id}>
                    {g.name} ({g.equipment.length})
                  </option>
                ))}
              </select>
              <ChevronDown
                className="pointer-events-none absolute right-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 opacity-75"
                aria-hidden="true"
              />
            </div>
          </div>
          <Link href="/gyms" className="text-[11px] font-semibold underline opacity-80">
            Manage Gyms
          </Link>
        </div>
      </div>

      {messages.length > 0 && (
        <div className="max-h-48 space-y-2 overflow-y-auto pr-1 text-xs">
          {messages.map((m, i) => (
            <div
              key={i}
              className="rounded p-2.5"
              style={{
                backgroundColor: m.role === 'user' ? 'var(--skin-bg)' : 'rgba(128,128,128,0.12)',
              }}
            >
              <div className="mb-0.5 text-[10px] font-bold uppercase opacity-65">
                {m.role === 'user' ? 'You' : 'Coach'}
              </div>
              <p className="leading-relaxed">{m.text}</p>
              {m.questions && m.questions.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {m.questions.map(q => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => setInput(q)}
                      className="cursor-pointer rounded px-2 py-1 text-[11px] font-semibold"
                      style={{
                        border: '1px solid var(--skin-border)',
                        backgroundColor: 'var(--skin-surface)',
                      }}
                    >
                      {q}
                    </button>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {error && (
        <div className="rounded bg-[#a5000f] px-3 py-2 text-xs text-white">{error}</div>
      )}

      <form
        onSubmit={e => {
          e.preventDefault();
          void sendPrompt(input);
        }}
        className="flex gap-2"
      >
        <input
          type="text"
          value={input}
          onChange={e => setInput(e.target.value)}
          placeholder={
            activeGym
              ? `Describe a workout for ${activeGym.name}...`
              : 'e.g. "4x3x10 curls 60s on/60s rest" or "push/pull upper & lower"'
          }
          className="flex-1 px-3 py-2 text-xs outline-none"
          style={{
            backgroundColor: 'var(--skin-bg)',
            color: 'var(--skin-ink)',
            border: '1.5px solid var(--skin-border)',
            borderRadius: 'var(--skin-radius)',
          }}
        />
        {undoSnapshot && (
          <button
            type="button"
            onClick={() => {
              onApplyWorkout(undoSnapshot);
              setUndoSnapshot(null);
            }}
            aria-label="Undo last AI edit"
            className="inline-flex cursor-pointer items-center gap-1 px-2.5 py-2 text-xs font-bold"
            style={{
              border: '1.5px solid var(--skin-border)',
              borderRadius: 'var(--skin-radius)',
            }}
          >
            <Undo2 className="h-3.5 w-3.5" />
          </button>
        )}
        <button
          type="submit"
          disabled={busy || !input.trim()}
          className="inline-flex cursor-pointer items-center gap-1.5 px-3.5 py-2 text-xs font-bold uppercase disabled:opacity-40"
          style={{
            backgroundColor: 'var(--skin-accent)',
            color: 'var(--skin-accent-ink)',
            border: '1.5px solid var(--skin-border)',
            borderRadius: 'var(--skin-radius)',
          }}
        >
          {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
          <span>Ask</span>
        </button>
      </form>
    </section>
  );
}
