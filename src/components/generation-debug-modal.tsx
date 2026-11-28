'use client';

import { Bug, Check, Copy, X } from 'lucide-react';
import { useState } from 'react';
import type { GenerationDebugAttempt, GenerationDebugBatch } from '@/lib/generation-debug';

interface GenerationDebugModalProps {
  batches: GenerationDebugBatch[];
  onClose: () => void;
}

export function GenerationDebugModal({ batches, onClose }: GenerationDebugModalProps) {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  if (batches.length === 0) return null;
  const safeIndex = Math.min(selectedIndex, batches.length - 1);
  const batch = batches[safeIndex];

  async function copyText(key: string, text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => {
        setCopiedKey(prev => (prev === key ? null : prev));
      }, 1500);
    } catch {
      // ignore clipboard errors
    }
  }

  const okCount = batch.attempts.filter(a => a.status === 'ok').length;

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center overflow-y-auto bg-black/75 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Debug Generation"
      onClick={onClose}
    >
      <div
        className="max-h-[92vh] w-full max-w-4xl space-y-4 overflow-y-auto p-5 text-xs"
        style={{
          backgroundColor: 'var(--skin-surface)',
          color: 'var(--skin-ink)',
          border: '2px solid var(--skin-border)',
          borderRadius: 'var(--skin-radius)',
          boxShadow: 'var(--skin-shadow)',
        }}
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-3" style={{ borderColor: 'var(--skin-border)' }}>
          <div className="flex items-center gap-2">
            <Bug className="h-4 w-4" />
            <h2
              className="text-lg font-extrabold uppercase"
              style={{ fontFamily: 'var(--skin-font-display)' }}
            >
              Debug Generation — {batch.exerciseName}
            </h2>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void copyText('all', JSON.stringify(batch, null, 2))}
              className="inline-flex cursor-pointer items-center gap-1.5 px-3 py-1.5 text-[11px] font-bold uppercase"
              style={{
                backgroundColor: 'var(--skin-bg)',
                border: '1.5px solid var(--skin-border)',
                borderRadius: 'var(--skin-radius)',
              }}
            >
              {copiedKey === 'all' ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              <span>{copiedKey === 'all' ? 'Copied JSON' : 'Copy Full JSON'}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close debug modal"
              className="cursor-pointer p-1"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Batch tabs if multiple runs */}
        {batches.length > 1 && (
          <div className="flex flex-wrap gap-1.5">
            {batches.map((b, i) => {
              const bOk = b.attempts.filter(a => a.status === 'ok').length;
              const active = i === safeIndex;
              return (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => setSelectedIndex(i)}
                  className="cursor-pointer px-2.5 py-1 text-[11px] font-bold uppercase"
                  style={{
                    backgroundColor: active ? 'var(--skin-accent)' : 'var(--skin-bg)',
                    color: active ? 'var(--skin-accent-ink)' : 'var(--skin-ink)',
                    border: '1.5px solid var(--skin-border)',
                    borderRadius: 'var(--skin-radius)',
                  }}
                >
                  {b.endpoint === '/api/ai/classify-exercise'
                    ? 'Classify'
                    : `Anim Batch #${b.batchNum ?? 1}`}{' '}
                  ({bOk}/{b.attempts.length} ok)
                </button>
              );
            })}
          </div>
        )}

        {/* Model & Request Details */}
        <div
          className="grid grid-cols-2 gap-2 p-3 font-mono text-[11px] sm:grid-cols-3"
          style={{
            backgroundColor: 'var(--skin-bg)',
            border: '1.5px solid var(--skin-border)',
            borderRadius: 'var(--skin-radius)',
          }}
        >
          <div>
            <span className="opacity-60">Model: </span>
            <strong>{batch.model}</strong>
          </div>
          <div>
            <span className="opacity-60">Endpoint: </span>
            <strong>{batch.endpoint}</strong>
          </div>
          <div>
            <span className="opacity-60">Result: </span>
            <strong>
              {okCount}/{batch.attempts.length} succeeded
            </strong>
          </div>
          <div>
            <span className="opacity-60">Temperature: </span>
            <strong>{batch.temperature}</strong>
          </div>
          <div>
            <span className="opacity-60">Thinking Budget: </span>
            <strong>{batch.thinkingBudget}</strong>
          </div>
          <div>
            <span className="opacity-60">Timeout: </span>
            <strong>{batch.timeoutMs}ms</strong>
          </div>
        </div>

        {/* System Instruction */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-extrabold uppercase tracking-wider">
              System Prompt ({batch.systemInstruction.length.toLocaleString()} chars)
            </span>
            <button
              type="button"
              onClick={() => void copyText('system', batch.systemInstruction)}
              className="inline-flex cursor-pointer items-center gap-1 px-2 py-0.5 text-[10px] font-bold uppercase"
              style={{
                backgroundColor: 'var(--skin-bg)',
                border: '1px solid var(--skin-border)',
                borderRadius: 'var(--skin-radius)',
              }}
            >
              {copiedKey === 'system' ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
              <span>{copiedKey === 'system' ? 'Copied' : 'Copy'}</span>
            </button>
          </div>
          <pre
            className="max-h-56 overflow-auto whitespace-pre-wrap break-words p-3 font-mono text-[11px] leading-relaxed"
            style={{
              backgroundColor: 'var(--skin-bg)',
              border: '1.5px solid var(--skin-border)',
              borderRadius: 'var(--skin-radius)',
            }}
          >
            {batch.systemInstruction}
          </pre>
        </div>

        {/* Per-Attempt Breakdown */}
        <div className="space-y-3">
          <span className="block text-[11px] font-extrabold uppercase tracking-wider">
            Generation Attempts ({batch.attempts.length})
          </span>
          {batch.attempts.map((attempt, idx) => (
            <AttemptCard
              key={`${batch.id}-${idx}`}
              attempt={attempt}
              copyKeyPrefix={`${batch.id}-${idx}`}
              copiedKey={copiedKey}
              onCopy={copyText}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

function AttemptCard({
  attempt,
  copyKeyPrefix,
  copiedKey,
  onCopy,
}: {
  attempt: GenerationDebugAttempt;
  copyKeyPrefix: string;
  copiedKey: string | null;
  onCopy: (key: string, text: string) => Promise<void>;
}) {
  const statusColor =
    attempt.status === 'ok'
      ? '#16a34a'
      : attempt.status === 'rejected'
        ? '#d97706'
        : '#dc2626';

  const usage = attempt.usageMetadata;

  return (
    <div
      className="space-y-2.5 p-3"
      style={{
        backgroundColor: 'var(--skin-bg)',
        border: '1.5px solid var(--skin-border)',
        borderRadius: 'var(--skin-radius)',
      }}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className="rounded-full px-2 py-0.5 text-[10px] font-extrabold uppercase text-white"
            style={{ backgroundColor: statusColor }}
          >
            {attempt.status}
          </span>
          <strong className="text-xs uppercase">{attempt.label}</strong>
        </div>
        <div className="flex flex-wrap gap-3 font-mono text-[10px] opacity-75">
          <span>{(attempt.durationMs / 1000).toFixed(2)}s</span>
          {attempt.finishReason && <span>finish: {attempt.finishReason}</span>}
          {usage?.promptTokenCount !== undefined && <span>in: {usage.promptTokenCount}</span>}
          {usage?.thoughtsTokenCount !== undefined && (
            <span>think: {usage.thoughtsTokenCount}</span>
          )}
          {usage?.candidatesTokenCount !== undefined && (
            <span>out: {usage.candidatesTokenCount}</span>
          )}
          {attempt.sanitizedLength !== undefined && (
            <span>svg: {attempt.sanitizedLength} chars</span>
          )}
        </div>
      </div>

      {attempt.reason && (
        <div className="rounded border border-red-500/50 bg-red-500/10 px-2.5 py-1.5 font-mono text-[11px] font-bold text-red-600">
          Reason: {attempt.reason}
        </div>
      )}

      <div className="space-y-1">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-bold uppercase opacity-70">User Prompt</span>
          <button
            type="button"
            onClick={() => void onCopy(`${copyKeyPrefix}-prompt`, attempt.userPrompt)}
            className="inline-flex cursor-pointer items-center gap-1 px-1.5 py-0.5 text-[10px] font-bold uppercase opacity-80 hover:opacity-100"
          >
            {copiedKey === `${copyKeyPrefix}-prompt` ? (
              <Check className="h-3 w-3" />
            ) : (
              <Copy className="h-3 w-3" />
            )}
            <span>{copiedKey === `${copyKeyPrefix}-prompt` ? 'Copied' : 'Copy'}</span>
          </button>
        </div>
        <pre
          className="max-h-36 overflow-auto whitespace-pre-wrap break-words p-2 font-mono text-[11px]"
          style={{
            backgroundColor: 'var(--skin-surface)',
            border: '1px solid var(--skin-border)',
            borderRadius: 'var(--skin-radius)',
          }}
        >
          {attempt.userPrompt}
        </pre>
      </div>

      {attempt.rawOutput !== undefined && (
        <details>
          <summary className="cursor-pointer text-[10px] font-bold uppercase opacity-80 hover:opacity-100">
            Raw Model Output ({attempt.rawOutput.length.toLocaleString()} chars)
          </summary>
          <div className="mt-1.5 space-y-1">
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => void onCopy(`${copyKeyPrefix}-raw`, attempt.rawOutput ?? '')}
                className="inline-flex cursor-pointer items-center gap-1 px-1.5 py-0.5 text-[10px] font-bold uppercase opacity-80 hover:opacity-100"
              >
                {copiedKey === `${copyKeyPrefix}-raw` ? (
                  <Check className="h-3 w-3" />
                ) : (
                  <Copy className="h-3 w-3" />
                )}
                <span>{copiedKey === `${copyKeyPrefix}-raw` ? 'Copied' : 'Copy Raw'}</span>
              </button>
            </div>
            <pre
              className="max-h-60 overflow-auto whitespace-pre-wrap break-words p-2 font-mono text-[10px]"
              style={{
                backgroundColor: 'var(--skin-surface)',
                border: '1px solid var(--skin-border)',
                borderRadius: 'var(--skin-radius)',
              }}
            >
              {attempt.rawOutput}
            </pre>
          </div>
        </details>
      )}
    </div>
  );
}
