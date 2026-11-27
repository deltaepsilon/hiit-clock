'use client';

import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { WorkoutChatPanel, type GeneratedTimerPatch } from '@/components/workout-chat-panel';
import { useAuth } from '@/core/auth-provider';
import { compressImageToWebP } from '@/core/image-compress';
import { deleteTimer, fetchTimerById, saveTimer } from '@/core/timers-store';
import { DEFAULT_PREPARE_PERIOD, SHARED_USER, type Period, type Timer } from '@/core/types';
import { trackEvent } from '@/lib/analytics';
import { useActiveSkin } from '@/skins/registry';

function newPeriodId(): string {
  return typeof crypto !== 'undefined' && crypto.randomUUID
    ? crypto.randomUUID().slice(0, 8)
    : `p-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
}

export function BuilderScreen({
  mode,
  timerId,
  userId,
  isOwnedParam,
}: {
  mode: 'create' | 'edit';
  timerId?: string;
  userId?: string;
  isOwnedParam?: boolean;
}) {
  const router = useRouter();
  const skin = useActiveSkin();
  const { user, isGuest } = useAuth();

  const [previousTimer, setPreviousTimer] = useState<Timer | null>(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [isSearchable, setIsSearchable] = useState(false);
  const [coverFile, setCoverFile] = useState<Timer['file']>(null);
  const [periods, setPeriods] = useState<Period[]>([{ ...DEFAULT_PREPARE_PERIOD }]);
  const [isDirty, setIsDirty] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isMultiSelect, setIsMultiSelect] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [editingPeriod, setEditingPeriod] = useState<Period | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [gymId, setGymId] = useState<string | undefined>(undefined);
  const [equipmentRequired, setEquipmentRequired] = useState<string[]>([]);
  const [bodyRegions, setBodyRegions] = useState<string[]>([]);
  const [primaryMuscles, setPrimaryMuscles] = useState<string[]>([]);

  useEffect(() => {
    if (mode !== 'edit' || !timerId) return;
    let cancelled = false;
    fetchTimerById(userId || SHARED_USER, timerId).then(found => {
      if (cancelled || !found) return;
      setPreviousTimer(isOwnedParam ? found : null);
      setName(isOwnedParam ? found.name : `${found.name} (Copy)`);
      setDescription(found.description || '');
      setIsSearchable(Boolean(found.isSearchable));
      setCoverFile(found.file ?? null);
      setGymId(found.gymId);
      setEquipmentRequired(found.equipmentRequired ?? []);
      setBodyRegions(found.bodyRegions ?? []);
      setPrimaryMuscles(found.primaryMuscles ?? []);
      const hydrated = found.periods.map(p => ({ ...p, id: p.id || newPeriodId() }));
      setPeriods(
        hydrated[0]?.type === 'prepare' ? hydrated : [{ ...DEFAULT_PREPARE_PERIOD }, ...hydrated]
      );
      setIsDirty(!isOwnedParam);
    });
    return () => {
      cancelled = true;
    };
  }, [mode, timerId, userId, isOwnedParam]);

  const formError = useMemo(() => {
    if (!name.trim()) return 'Timer name is required';
    const workOrRest = periods.filter(p => p.type !== 'prepare');
    if (workOrRest.length === 0) return 'At least one work or rest period is required';
    return null;
  }, [name, periods]);

  const handleAddPeriodAfter = useCallback((index: number) => {
    setPeriods(prev => {
      const current = prev[index];
      const nextType = current?.type === 'work' ? 'rest' : 'work';
      const created: Period = {
        id: newPeriodId(),
        name: nextType === 'rest' ? 'Rest' : `Round ${prev.filter(p => p.type === 'work').length + 1}`,
        totalSeconds: nextType === 'rest' ? 10 : 20,
        type: nextType,
      };
      const copy = [...prev];
      copy.splice(index + 1, 0, created);
      return copy;
    });
    setIsDirty(true);
  }, []);

  const handleSavePeriodEdit = useCallback((updated: Period) => {
    setPeriods(prev => prev.map(p => (p.id === updated.id ? updated : p)));
    setEditingPeriod(null);
    setIsDirty(true);
  }, []);

  const handleCoverUpload = useCallback(async (file: File) => {
    const compressed = await compressImageToWebP(file);
    setCoverFile({ key: compressed.key, dataUrl: compressed.dataUrl });
    setIsDirty(true);
  }, []);

  const handlePeriodImageUpload = useCallback(async (periodId: string, file: File) => {
    const compressed = await compressImageToWebP(file);
    const nextFile = { key: compressed.key, dataUrl: compressed.dataUrl };
    setPeriods(prev => prev.map(p => (p.id === periodId ? { ...p, file: nextFile } : p)));
    setEditingPeriod(prev => (prev && prev.id === periodId ? { ...prev, file: nextFile } : prev));
    setIsDirty(true);
  }, []);

  const handlePeriodImageRemove = useCallback((periodId: string) => {
    setPeriods(prev => prev.map(p => (p.id === periodId ? { ...p, file: null } : p)));
    setEditingPeriod(prev => (prev && prev.id === periodId ? { ...prev, file: null } : prev));
    setIsDirty(true);
  }, []);

  const handleToggleSelectId = useCallback((id: string) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const handleSelectAll = useCallback(() => {
    setSelectedIds(prev =>
      prev.size === periods.length ? new Set() : new Set(periods.map(p => p.id))
    );
  }, [periods]);

  const handleDuplicateSelected = useCallback(() => {
    if (selectedIds.size === 0) return;
    setPeriods(prev => {
      const selected = prev.filter(p => selectedIds.has(p.id));
      const clones = selected.map(p => ({ ...p, id: newPeriodId() }));
      return [...prev, ...clones];
    });
    setIsDirty(true);
  }, [selectedIds]);

  const handleDeleteSelected = useCallback(() => {
    if (selectedIds.size === 0) return;
    setPeriods(prev => {
      const remaining = prev.filter(p => !selectedIds.has(p.id));
      return remaining.length > 0 ? remaining : [{ ...DEFAULT_PREPARE_PERIOD }];
    });
    setSelectedIds(new Set());
    setIsDirty(true);
  }, [selectedIds]);

  const handleMoveSelected = useCallback(
    (direction: 'up' | 'down') => {
      if (selectedIds.size === 0) return;
      setPeriods(prev => {
        const arr = [...prev];
        if (direction === 'up') {
          for (let i = 1; i < arr.length; i++) {
            if (selectedIds.has(arr[i].id) && !selectedIds.has(arr[i - 1].id)) {
              [arr[i - 1], arr[i]] = [arr[i], arr[i - 1]];
            }
          }
        } else {
          for (let i = arr.length - 2; i >= 0; i--) {
            if (selectedIds.has(arr[i].id) && !selectedIds.has(arr[i + 1].id)) {
              [arr[i + 1], arr[i]] = [arr[i], arr[i + 1]];
            }
          }
        }
        return arr;
      });
      setIsDirty(true);
    },
    [selectedIds]
  );

  const handleSave = useCallback(async () => {
    if (formError || isSaving) return;
    setIsSaving(true);
    try {
      const saved = await saveTimer({
        user,
        previousTimer,
        timer: {
          id: isOwnedParam && timerId ? timerId : '',
          uid: user && !user.isAnonymous ? user.uid : 'guest',
          name: name.trim(),
          description: description.trim(),
          isSearchable,
          file: coverFile,
          periods,
          gymId,
          equipmentRequired,
          bodyRegions,
          primaryMuscles,
        },
      });
      trackEvent('timer_create', { timer_id: saved.id, periods: saved.periods.length });
      router.push(`/t/${saved.uid}/${saved.id}`);
    } finally {
      setIsSaving(false);
    }
  }, [
    formError,
    isSaving,
    user,
    previousTimer,
    isOwnedParam,
    timerId,
    name,
    description,
    isSearchable,
    coverFile,
    periods,
    router,
  ]);

  const handleDeleteClick = useCallback(async () => {
    if (!confirmDelete) {
      setConfirmDelete(true);
      return;
    }
    if (previousTimer) {
      await deleteTimer({ user, timer: previousTimer });
    }
    router.push('/dashboard');
  }, [confirmDelete, previousTimer, user, router]);

  const handleApplyAiWorkout = useCallback((patch: GeneratedTimerPatch) => {
    setName(patch.name);
    if (patch.description !== undefined) setDescription(patch.description);
    setPeriods(patch.periods);
    if (patch.gymId !== undefined) setGymId(patch.gymId);
    if (patch.equipmentRequired) setEquipmentRequired(patch.equipmentRequired);
    if (patch.bodyRegions) setBodyRegions(patch.bodyRegions);
    if (patch.primaryMuscles) setPrimaryMuscles(patch.primaryMuscles);
    setIsDirty(true);
  }, []);

  const Builder = skin.Builder;
  return (
    <div>
      <div className="mx-auto max-w-xl px-4 pt-3">
        <WorkoutChatPanel
          currentName={name}
          currentDescription={description}
          currentPeriods={periods}
          selectedGymId={gymId}
          onSelectGymId={next => {
            setGymId(next);
            setIsDirty(true);
          }}
          onApplyWorkout={handleApplyAiWorkout}
        />
      </div>
      <Builder
      mode={mode}
      name={name}
      description={description}
      isSearchable={isSearchable}
      coverFile={coverFile}
      periods={periods}
      isGuest={isGuest}
      isDirty={isDirty}
      isSaving={isSaving}
      formError={formError}
      isMultiSelect={isMultiSelect}
      selectedIds={selectedIds}
      editingPeriod={editingPeriod}
      confirmDelete={confirmDelete}
      backHref={timerId && userId ? `/t/${userId}/${timerId}` : '/dashboard'}
      onNameChange={v => {
        setName(v);
        setIsDirty(true);
      }}
      onDescriptionChange={v => {
        setDescription(v);
        setIsDirty(true);
      }}
      onSearchableChange={v => {
        setIsSearchable(v);
        setIsDirty(true);
      }}
      onCoverUpload={handleCoverUpload}
      onCoverRemove={() => {
        setCoverFile(null);
        setIsDirty(true);
      }}
      onAddPeriodAfter={handleAddPeriodAfter}
      onEditPeriod={setEditingPeriod}
      onSavePeriodEdit={handleSavePeriodEdit}
      onClosePeriodSheet={() => setEditingPeriod(null)}
      onPeriodImageUpload={handlePeriodImageUpload}
      onPeriodImageRemove={handlePeriodImageRemove}
      onToggleMultiSelect={() => {
        setIsMultiSelect(v => !v);
        setSelectedIds(new Set());
      }}
      onToggleSelectId={handleToggleSelectId}
      onSelectAll={handleSelectAll}
      onDuplicateSelected={handleDuplicateSelected}
      onDeleteSelected={handleDeleteSelected}
      onMoveSelected={handleMoveSelected}
      onSave={handleSave}
      onDeleteClick={handleDeleteClick}
    />
    </div>
  );
}
