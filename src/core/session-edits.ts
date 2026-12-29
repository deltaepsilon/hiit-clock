import { findExercisesNamedIn, lookupCachedExercise, normalizeExerciseName } from '@/data/exercises';
import type { CompletionStatus, SessionPeriodEntry } from './sessions-store';

/** One line of a log, such as "3 sets of 10 pull-ups". */
export interface SetGroup {
  sets: number;
  exercise?: string;
  reps?: number;
  weight?: number;
  weightUnit?: 'lb' | 'kg';
  seconds?: number;
  status?: CompletionStatus;
  notes?: string;
}

export interface EntryPatch {
  exercise?: string;
  reps?: number | null;
  weight?: number | null;
  weightUnit?: 'lb' | 'kg';
  status?: CompletionStatus;
  notes?: string | null;
}

/** Entry numbers are the 1-based numbers of the log as the user sees it before any edit. */
export type SessionEdit =
  /** Everything the user did of one exercise. The code finds its lines. */
  | { type: 'record'; exercise: string; groups: SetGroup[] }
  /** Sets on top of what the log has. */
  | { type: 'add'; after: number; groups: SetGroup[] }
  | { type: 'update'; from: number; to: number; changes: EntryPatch }
  | { type: 'remove'; from: number; to: number };

const MAX_ENTRIES = 300;
/** Timer names that say nothing about the exercise, so any exercise may take their place. */
const UNNAMED_RE = /^(work|workout|exercise|go|round|set|interval|cycle)?\s*\d*$/i;
const STATUSES: readonly CompletionStatus[] = ['completed', 'partial', 'skipped'];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function readAmount(value: unknown, label: string): number | undefined {
  if (value === undefined || value === null) return undefined;
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0 || value > 100_000) {
    throw new Error(`Invalid ${label}`);
  }
  return value;
}

function readText(value: unknown, maxLength: number): string | undefined {
  return typeof value === 'string' && value.trim() ? value.trim().slice(0, maxLength) : undefined;
}

function readStatus(value: unknown): CompletionStatus | undefined {
  return STATUSES.find(status => status === value);
}

function readUnit(value: unknown): 'lb' | 'kg' | undefined {
  return value === 'lb' || value === 'kg' ? value : undefined;
}

function parseGroup(raw: unknown): SetGroup {
  if (!isRecord(raw)) throw new Error('Invalid set group');
  const { sets } = raw;
  if (typeof sets !== 'number' || !Number.isInteger(sets) || sets < 1 || sets > MAX_ENTRIES) {
    throw new Error('Invalid number of sets');
  }
  return {
    sets,
    exercise: readText(raw.exercise, 120),
    reps: readAmount(raw.reps, 'reps'),
    weight: readAmount(raw.weight, 'weight'),
    weightUnit: readUnit(raw.weightUnit),
    seconds: readAmount(raw.seconds, 'seconds'),
    status: readStatus(raw.status),
    notes: readText(raw.notes, 500),
  };
}

function parsePatch(raw: unknown): EntryPatch {
  if (!isRecord(raw)) throw new Error('Invalid changes');
  const patch: EntryPatch = {};
  const exercise = readText(raw.exercise, 120);
  const status = readStatus(raw.status);
  const weightUnit = readUnit(raw.weightUnit);
  if (exercise) patch.exercise = exercise;
  if (status) patch.status = status;
  if (weightUnit) patch.weightUnit = weightUnit;
  if (raw.reps !== undefined) patch.reps = readAmount(raw.reps, 'reps') ?? null;
  if (raw.weight !== undefined) patch.weight = readAmount(raw.weight, 'weight') ?? null;
  const notes = readText(raw.notes, 500);
  if (notes || raw.notes === null) patch.notes = notes ?? null;
  return patch;
}

/** Checks edits written by the model. Throws when any of them does not fit the log. */
export function parseSessionEdits(raw: unknown, entryCount: number): SessionEdit[] {
  if (raw === undefined || raw === null) return [];
  if (!Array.isArray(raw)) throw new Error('Missing edits');
  return raw.map((edit): SessionEdit => {
    if (!isRecord(edit)) throw new Error('Invalid edit');
    if (edit.type === 'record') {
      const exercise = readText(edit.exercise, 120);
      if (!exercise || !Array.isArray(edit.groups) || edit.groups.length === 0) {
        throw new Error('Missing exercise or sets');
      }
      return { type: 'record', exercise, groups: edit.groups.map(parseGroup) };
    }
    if (edit.type === 'add') {
      const requested = edit.after ?? entryCount;
      if (typeof requested !== 'number' || !Number.isInteger(requested) || requested < 0) {
        throw new Error('Invalid position');
      }
      const after = Math.min(requested, entryCount);
      if (!Array.isArray(edit.groups)) throw new Error('Missing sets');
      return { type: 'add', after, groups: edit.groups.map(parseGroup) };
    }

    const from = edit.from;
    const to = edit.to ?? from;
    if (
      typeof from !== 'number' ||
      typeof to !== 'number' ||
      !Number.isInteger(from) ||
      !Number.isInteger(to) ||
      from < 1 ||
      to < from ||
      to > entryCount
    ) {
      throw new Error('Invalid entry numbers');
    }
    if (edit.type === 'update') return { type: 'update', from, to, changes: parsePatch(edit.changes) };
    if (edit.type !== 'remove') throw new Error('Unknown edit');
    return { type: 'remove', from, to };
  });
}

function patchEntry(entry: SessionPeriodEntry, changes: EntryPatch): SessionPeriodEntry {
  const next = { ...entry };
  if (changes.exercise && changes.exercise !== entry.periodName) {
    next.periodName = changes.exercise;
    next.exerciseSlug = lookupCachedExercise(changes.exercise)?.slug;
  }
  if (changes.reps !== undefined) next.actualReps = changes.reps ?? undefined;
  if (changes.weight !== undefined) next.weight = changes.weight ?? undefined;
  if (changes.weightUnit) next.weightUnit = changes.weightUnit;
  if (changes.status) next.status = changes.status;
  if (changes.notes !== undefined) next.notes = changes.notes ?? undefined;
  return next;
}

export function newSessionEntry(patch: Partial<SessionPeriodEntry> = {}): SessionPeriodEntry {
  return {
    periodIndex: 0,
    periodId: `set-${crypto.randomUUID().slice(0, 8)}`,
    periodName: 'Exercise',
    status: 'completed',
    weightUnit: 'lb',
    durationSeconds: 0,
    ...patch,
  };
}

/** The same for "pull ups" and "Pull-Up". */
export function getExerciseKey(name: string, slug?: string): string {
  return slug ?? lookupCachedExercise(name)?.slug ?? normalizeExerciseName(name);
}

/** True for "planks" and "pullups" too. */
function isMentioned(entry: SessionPeriodEntry, message: string): boolean {
  const key = getExerciseKey(entry.periodName, entry.exerciseSlug);
  return (
    normalizeExerciseName(message).includes(normalizeExerciseName(entry.periodName)) ||
    findExercisesNamedIn(message).some(exercise => exercise.slug === key)
  );
}

function isUnnamed(entry: SessionPeriodEntry): boolean {
  return UNNAMED_RE.test(entry.periodName.trim());
}

function expandGroups(groups: SetGroup[], defaults: Partial<SessionPeriodEntry> = {}) {
  return groups.flatMap(group =>
    Array.from({ length: group.sets }, () => {
      const periodName = group.exercise ?? defaults.periodName ?? 'Exercise';
      return newSessionEntry({
        ...defaults,
        periodName,
        exerciseSlug: defaults.exerciseSlug ?? lookupCachedExercise(periodName)?.slug,
        status: group.status ?? 'completed',
        actualReps: group.reps,
        weight: group.weight,
        weightUnit: group.weightUnit ?? defaults.weightUnit ?? 'lb',
        durationSeconds: group.seconds ?? defaults.durationSeconds ?? 0,
        notes: group.notes,
      });
    })
  );
}

export function renumberEntries(entries: SessionPeriodEntry[]): SessionPeriodEntry[] {
  return entries.map((entry, periodIndex) => ({ ...entry, periodIndex }));
}

/** The lines a record is about: those of the exercise, or every line when none has a real name. */
function findRecordedLines(entries: SessionPeriodEntry[], exercise: string): number[] {
  const key = getExerciseKey(exercise);
  const lines = entries.flatMap((entry, i) =>
    getExerciseKey(entry.periodName, entry.exerciseSlug) === key ? [i] : []
  );
  return lines.length === 0 && entries.every(isUnnamed) ? entries.map((_, i) => i) : lines;
}

/**
 * Applies every edit against the original numbering, so their order does not matter.
 * `kept` names exercises that an edit would have erased without the user asking.
 */
export function applySessionEdits(
  entries: SessionPeriodEntry[],
  edits: SessionEdit[],
  message = ''
): { entries: SessionPeriodEntry[]; kept: string[] } {
  const kept = new Set<string>();
  const slots: Array<SessionPeriodEntry | null> = [...entries];
  const added: SessionPeriodEntry[][] = Array.from({ length: entries.length + 1 }, () => []);
  const recordedLines = new Set<number>();

  for (const edit of edits) {
    if (edit.type !== 'record') continue;
    const lines = findRecordedLines(entries, edit.exercise).filter(i => !recordedLines.has(i));
    lines.forEach(i => recordedLines.add(i));
    const first = entries[lines[0]];
    const isNamed = first && !isUnnamed(first);
    const count = edit.groups.reduce((sum, group) => sum + group.sets, 0);
    const seconds = lines.reduce((sum, i) => sum + entries[i].durationSeconds, 0);
    const sets = expandGroups(
      edit.groups.map(({ exercise: _exercise, ...group }) => group),
      {
        periodName: isNamed ? first.periodName : edit.exercise,
        exerciseSlug: isNamed ? first.exerciseSlug : undefined,
        weightUnit: first?.weightUnit,
        // One long period split into sets shares its time between them.
        durationSeconds: count > lines.length ? Math.round(seconds / count) : undefined,
      }
    );
    lines.forEach((line, i) => {
      const { periodId, targetReps, durationSeconds } = entries[line];
      const set = sets[i];
      slots[line] = set
        ? {
            ...set,
            periodId,
            targetReps,
            durationSeconds: count > lines.length ? set.durationSeconds : durationSeconds,
          }
        : { ...entries[line], status: 'skipped', actualReps: undefined };
    });
    added[(lines.at(-1) ?? entries.length - 1) + 1].push(...sets.slice(lines.length));
  }

  for (const edit of edits) {
    if (edit.type === 'add') {
      added[edit.after].push(...expandGroups(edit.groups));
    } else if (edit.type === 'update') {
      for (let i = edit.from - 1; i < edit.to; i++) {
        const slot = slots[i];
        if (slot) slots[i] = patchEntry(slot, edit.changes);
      }
    } else if (edit.type === 'remove') {
      for (let i = edit.from - 1; i < edit.to; i++) {
        // The model sometimes clears lines for the sets it records.
        if (recordedLines.has(i)) continue;
        if (recordedLines.size > 0 && !isMentioned(entries[i], message)) kept.add(entries[i].periodName);
        else slots[i] = null;
      }
    }
  }

  const result = [...added[0], ...slots.flatMap((slot, i) => [...(slot ? [slot] : []), ...added[i + 1]])];
  if (result.length > MAX_ENTRIES) throw new Error(`A log can hold ${MAX_ENTRIES} sets`);
  return { entries: renumberEntries(result), kept: [...kept] };
}
