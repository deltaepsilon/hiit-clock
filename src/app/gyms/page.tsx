'use client';

import Link from 'next/link';
import { ArrowLeft, Check, Dumbbell, Loader2, Plus, Sparkles, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useAuth } from '@/core/auth-provider';
import {
  deleteUserGym,
  fetchUserGyms,
  loadLocalGyms,
  saveUserGym,
  type UserGym,
} from '@/core/gyms-store';
import { EQUIPMENT_CATALOG, EQUIPMENT_ZONES } from '@/data/equipment';
import { GYM_TEMPLATES } from '@/data/gym-templates';

export default function GymsPage() {
  const { user } = useAuth();
  const [gyms, setGyms] = useState<UserGym[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [templateId, setTemplateId] = useState<string | undefined>(undefined);
  const [equipment, setEquipment] = useState<Set<string>>(new Set());
  const [notes, setNotes] = useState('');
  const [freeText, setFreeText] = useState('');
  const [parsing, setParsing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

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

  function startFromTemplate(tplId: string) {
    const tpl = GYM_TEMPLATES.find(t => t.id === tplId);
    if (!tpl) return;
    setEditingId(null);
    setTemplateId(tpl.id);
    setName(tpl.name);
    setEquipment(new Set(tpl.equipment));
    setNotes(tpl.notes || '');
    setNotice(`Loaded ${tpl.name} baseline (${tpl.equipment.length} items). Toggle anything to customize.`);
  }

  function startEditing(gym: UserGym) {
    setEditingId(gym.id);
    setTemplateId(gym.templateId);
    setName(gym.name);
    setEquipment(new Set(gym.equipment));
    setNotes(gym.notes || '');
    setNotice(null);
  }

  function toggleEquipment(slug: string) {
    setEquipment(prev => {
      const next = new Set(prev);
      if (next.has(slug)) next.delete(slug);
      else next.add(slug);
      return next;
    });
  }

  async function handleParseFreeText() {
    if (!freeText.trim() || parsing) return;
    setParsing(true);
    setNotice(null);
    try {
      const res = await fetch('/api/ai/parse-gym', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          description: freeText,
          currentEquipment: Array.from(equipment),
        }),
      });
      const data = (await res.json()) as {
        suggestedName?: string;
        equipment?: string[];
        notes?: string;
        error?: string;
      };
      if (!res.ok) throw new Error(data.error || 'Could not parse equipment');
      if (data.suggestedName && !name) setName(data.suggestedName);
      if (Array.isArray(data.equipment)) setEquipment(new Set(data.equipment));
      if (data.notes) setNotes(data.notes);
      setFreeText('');
      setNotice(`Updated equipment checklist (${data.equipment?.length ?? 0} items matched).`);
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Parse failed');
    } finally {
      setParsing(false);
    }
  }

  async function handleSave() {
    if (!name.trim() || saving) return;
    setSaving(true);
    try {
      const saved = await saveUserGym({
        user,
        gym: {
          id: editingId ?? undefined,
          name,
          templateId,
          equipment: Array.from(equipment),
          notes,
        },
      });
      setGyms(prev => [saved, ...prev.filter(g => g.id !== saved.id)]);
      setEditingId(saved.id);
      setNotice(`Saved "${saved.name}" (${saved.equipment.length} items).`);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(gymId: string) {
    await deleteUserGym({ user, gymId });
    setGyms(prev => prev.filter(g => g.id !== gymId));
    if (editingId === gymId) {
      setEditingId(null);
      setName('');
      setEquipment(new Set());
      setNotes('');
    }
  }

  return (
    <div
      className="min-h-screen"
      style={{ backgroundColor: 'var(--skin-bg)', color: 'var(--skin-ink)' }}
    >
      <div className="mx-auto max-w-2xl space-y-6 px-4 pb-20 pt-4">
        <header className="flex items-center justify-between gap-3">
          <Link href="/dashboard" aria-label="Back" className="p-2">
            <ArrowLeft className="h-5 w-5" />
          </Link>
          <h1
            className="flex-1 text-2xl font-extrabold uppercase"
            style={{ fontFamily: 'var(--skin-font-display)' }}
          >
            My Gyms &amp; Equipment
          </h1>
          <Link href="/timer/create" className="text-xs font-bold underline">
            Build Workout
          </Link>
        </header>

        {/* Saved Gyms */}
        {gyms.length > 0 && (
          <section className="space-y-2">
            <h2 className="text-xs font-bold tracking-wider uppercase opacity-75">Saved Gyms</h2>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {gyms.map(g => (
                <div
                  key={g.id}
                  className="flex items-center justify-between gap-2 p-3"
                  style={{
                    backgroundColor: 'var(--skin-surface)',
                    border:
                      editingId === g.id
                        ? '2px solid var(--skin-accent)'
                        : '1.5px solid var(--skin-border)',
                    borderRadius: 'var(--skin-radius)',
                    boxShadow: 'var(--skin-shadow)',
                  }}
                >
                  <button
                    type="button"
                    onClick={() => startEditing(g)}
                    className="min-w-0 flex-1 cursor-pointer text-left"
                  >
                    <div className="truncate text-sm font-extrabold">{g.name}</div>
                    <div className="text-xs opacity-70">{g.equipment.length} equipment items</div>
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDelete(g.id)}
                    aria-label={`Delete ${g.name}`}
                    className="cursor-pointer p-1.5 opacity-70 hover:opacity-100"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Commercial & Home Presets */}
        <section className="space-y-2">
          <h2 className="text-xs font-bold tracking-wider uppercase opacity-75">
            Start from a Commercial or Home Gym Template
          </h2>
          <div className="flex flex-wrap gap-2">
            {GYM_TEMPLATES.map(tpl => (
              <button
                key={tpl.id}
                type="button"
                onClick={() => startFromTemplate(tpl.id)}
                className="inline-flex cursor-pointer items-center gap-1.5 px-3 py-1.5 text-xs font-bold"
                style={{
                  backgroundColor: 'var(--skin-surface)',
                  border: '1.5px solid var(--skin-border)',
                  borderRadius: 'var(--skin-radius)',
                }}
              >
                <Plus className="h-3.5 w-3.5" />
                <span>{tpl.name}</span>
              </button>
            ))}
          </div>
        </section>

        {/* Gym Editor */}
        <section
          className="space-y-4 p-4"
          style={{
            backgroundColor: 'var(--skin-surface)',
            border: '1.5px solid var(--skin-border)',
            borderRadius: 'var(--skin-radius)',
            boxShadow: 'var(--skin-shadow)',
          }}
        >
          <div className="flex items-center gap-2 text-sm font-extrabold uppercase">
            <Dumbbell className="h-4 w-4" />
            <span>{editingId ? `Editing ${name}` : 'Configure Gym'}</span>
          </div>

          {/* Free-text AI parser */}
          <div className="space-y-1.5">
            <label className="flex items-center gap-1.5 text-xs font-bold">
              <Sparkles className="h-3.5 w-3.5" style={{ color: 'var(--skin-accent)' }} />
              <span>Describe equipment in plain English (or tweak a preset)</span>
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={freeText}
                onChange={e => setFreeText(e.target.value)}
                placeholder='e.g. "Home garage with squat rack, barbell, dumbbells to 50lb, Concept2 rower"'
                className="flex-1 px-3 py-2 text-xs outline-none"
                style={{
                  backgroundColor: 'var(--skin-bg)',
                  color: 'var(--skin-ink)',
                  border: '1.5px solid var(--skin-border)',
                  borderRadius: 'var(--skin-radius)',
                }}
              />
              <button
                type="button"
                disabled={parsing || !freeText.trim()}
                onClick={() => void handleParseFreeText()}
                className="inline-flex cursor-pointer items-center gap-1 px-3 py-2 text-xs font-bold uppercase disabled:opacity-40"
                style={{
                  backgroundColor: 'var(--skin-accent)',
                  color: 'var(--skin-accent-ink)',
                  border: '1.5px solid var(--skin-border)',
                  borderRadius: 'var(--skin-radius)',
                }}
              >
                {parsing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : 'Parse'}
              </button>
            </div>
          </div>

          {notice && (
            <div
              className="rounded px-3 py-2 text-xs font-semibold"
              style={{ backgroundColor: 'var(--skin-bg)', border: '1px solid var(--skin-border)' }}
            >
              {notice}
            </div>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <input
              type="text"
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder="Gym name (e.g. My VASA, Home Garage)"
              className="px-3 py-2 text-sm font-bold outline-none"
              style={{
                backgroundColor: 'var(--skin-bg)',
                color: 'var(--skin-ink)',
                border: '1.5px solid var(--skin-border)',
                borderRadius: 'var(--skin-radius)',
              }}
            />
            <input
              type="text"
              value={notes}
              onChange={e => setNotes(e.target.value)}
              placeholder="Notes (e.g. Dumbbells cap at 50 lb)"
              className="px-3 py-2 text-xs outline-none"
              style={{
                backgroundColor: 'var(--skin-bg)',
                color: 'var(--skin-ink)',
                border: '1.5px solid var(--skin-border)',
                borderRadius: 'var(--skin-radius)',
              }}
            />
          </div>

          {/* Zone checklists */}
          <div className="space-y-4">
            {EQUIPMENT_ZONES.map(zone => {
              const items = EQUIPMENT_CATALOG.filter(e => e.zone === zone.id);
              return (
                <div key={zone.id} className="space-y-1.5">
                  <div className="text-[11px] font-bold tracking-wider uppercase opacity-70">
                    {zone.label}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {items.map(item => {
                      const active = equipment.has(item.slug);
                      return (
                        <button
                          key={item.slug}
                          type="button"
                          onClick={() => toggleEquipment(item.slug)}
                          className="inline-flex cursor-pointer items-center gap-1 px-2.5 py-1 text-xs font-semibold"
                          style={{
                            backgroundColor: active ? 'var(--skin-accent)' : 'var(--skin-bg)',
                            color: active ? 'var(--skin-accent-ink)' : 'var(--skin-ink)',
                            border: '1px solid var(--skin-border)',
                            borderRadius: 'var(--skin-radius)',
                          }}
                        >
                          {active && <Check className="h-3 w-3" />}
                          <span>{item.name}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="button"
              disabled={!name.trim() || saving}
              onClick={() => void handleSave()}
              className="cursor-pointer px-5 py-2.5 text-xs font-extrabold uppercase disabled:opacity-40"
              style={{
                backgroundColor: 'var(--skin-accent)',
                color: 'var(--skin-accent-ink)',
                border: '1.5px solid var(--skin-border)',
                borderRadius: 'var(--skin-radius)',
              }}
            >
              {saving ? 'Saving...' : 'Save Gym'}
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
