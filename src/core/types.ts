export type PeriodType = 'prepare' | 'work' | 'rest';

export interface StoredFile {
  key: string;
  downloadURL?: string;
  dataUrl?: string;
  storagePath?: string;
  totalBytes?: number;
  metadata?: {
    fullPath?: string;
    contentType?: string;
    [key: string]: unknown;
  };
}

export interface Period {
  id: string;
  name: string;
  totalSeconds: number;
  type: PeriodType;
  file?: StoredFile | null;
  exerciseSlug?: string;
  targetReps?: number;
}

export interface Timer {
  id: string;
  uid: string;
  name: string;
  description?: string;
  tags?: string[];
  periods: Period[];
  file?: StoredFile | null;
  isSearchable?: boolean;
  lastAccessed?: number;
  gymId?: string;
  equipmentRequired?: string[];
  bodyRegions?: string[];
  primaryMuscles?: string[];
}

export interface CyclePeriod extends Period {
  periodIndex: number;
  cycleIndex: number;
  startSecond: number;
  endSecond: number;
}

export interface TimerCycle {
  index: number;
  colorIndex: number;
  isPrepare: boolean;
  startSecond: number;
  endSecond: number;
  totalSeconds: number;
  periods: CyclePeriod[];
}

export interface PlaybackSnapshot {
  secondsElapsed: number;
  totalSeconds: number;
  progress: number; // 0..1
  isComplete: boolean;
  cycleIndex: number;
  cycle: TimerCycle | null;
  cycleSecondsElapsed: number;
  cycleSecondsRemaining: number;
  cycleProgress: number; // 0..1
  periodIndex: number;
  period: CyclePeriod | null;
  periodSecondsElapsed: number;
  periodSecondsRemaining: number;
  periodProgress: number; // 0..1
}

export type PlayState = 'stopped' | 'playing' | 'paused';

export type ReadoutMode = 'COUNTDOWN' | 'PERIOD' | 'CYCLE' | 'TIME' | 'DESCRIPTION' | 'IMAGE';

export const READOUT_MODES: readonly ReadoutMode[] = [
  'COUNTDOWN',
  'PERIOD',
  'CYCLE',
  'TIME',
  'DESCRIPTION',
  'IMAGE',
] as const;

export const SHARED_USER = 'shared-user';

export const DEFAULT_PREPARE_PERIOD: Period = {
  id: 'prepare',
  name: 'Prepare',
  totalSeconds: 10,
  type: 'prepare',
};

export interface SoundOption {
  index: number;
  name: string;
  src: string;
}

export const SOUNDS: readonly SoundOption[] = [
  { index: 0, name: 'Chime', src: '/sounds/double-chime.mp3' },
  { index: 1, name: 'Heartbeat', src: '/sounds/heartbeat.mp3' },
  { index: 2, name: 'Reverb', src: '/sounds/reverb-chime.mp3' },
] as const;

export interface UserSettings {
  soundAlertsEnabled: boolean;
  flashAlertsEnabled: boolean;
  soundIndex: number;
}

export const DEFAULT_SETTINGS: UserSettings = {
  soundAlertsEnabled: true,
  flashAlertsEnabled: true,
  soundIndex: 0,
};
