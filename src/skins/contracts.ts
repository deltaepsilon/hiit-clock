import type { ComponentType, ReactNode } from 'react';
import type { Period, Timer, TimerCycle, UserSettings } from '@/core/types';
import type { TimerEngine } from '@/core/use-timer-engine';
import type { CategoryMeta } from '@/data/presets';
import type { SkinId } from './types';

export interface LandingViewProps {
  categories: readonly CategoryMeta[];
  featuredTimers: Timer[];
  isSignedIn: boolean;
}

export interface BrowseViewProps {
  category: CategoryMeta;
  timers: Timer[];
  searchQuery: string;
  onSearchChange: (q: string) => void;
}

export interface LoginViewProps {
  email: string;
  onEmailChange: (email: string) => void;
  onGoogleLogin: () => void;
  onMagicLinkSubmit: () => void;
  onGuestLogin: () => void;
  statusMessage: string | null;
  errorMessage: string | null;
  busy: boolean;
}

export interface DashboardViewProps {
  userTimers: Timer[];
  presetTimers: Timer[];
  searchQuery: string;
  onSearchChange: (q: string) => void;
  isGuest: boolean;
  loading: boolean;
}

export interface DetailViewProps {
  timer: Timer;
  cycles: TimerCycle[];
  totalSeconds: number;
  isOwned: boolean;
  playHref: string;
  editOrCloneHref: string;
  onShare: () => void;
  shareNotice: string | null;
}

export interface PlayerViewProps {
  timer: Timer;
  engine: TimerEngine;
  backHref: string;
  onShare: () => void;
  shareNotice: string | null;
  onOpenLog: () => void;
  howToContent: ReactNode;
}

export interface BuilderViewProps {
  mode: 'create' | 'edit';
  name: string;
  description: string;
  isSearchable: boolean;
  coverFile: Timer['file'];
  periods: Period[];
  isGuest: boolean;
  isDirty: boolean;
  isSaving: boolean;
  formError: string | null;
  isMultiSelect: boolean;
  selectedIds: Set<string>;
  editingPeriod: Period | null;
  confirmDelete: boolean;
  backHref: string;
  onNameChange: (v: string) => void;
  onDescriptionChange: (v: string) => void;
  onSearchableChange: (v: boolean) => void;
  onCoverUpload: (file: File) => void;
  onCoverRemove: () => void;
  onAddPeriodAfter: (index: number) => void;
  onEditPeriod: (period: Period) => void;
  onSavePeriodEdit: (period: Period) => void;
  onClosePeriodSheet: () => void;
  onPeriodImageUpload: (periodId: string, file: File) => void;
  onPeriodImageRemove: (periodId: string) => void;
  onToggleMultiSelect: () => void;
  onToggleSelectId: (id: string) => void;
  onSelectAll: () => void;
  onDuplicateSelected: () => void;
  onDeleteSelected: () => void;
  onMoveSelected: (direction: 'up' | 'down') => void;
  onSave: () => void;
  onDeleteClick: () => void;
}

export interface SettingsViewProps {
  isGuest: boolean;
  username: string;
  settings: UserSettings;
  skin: SkinId;
  onUsernameChange: (v: string) => void;
  onToggleSound: (enabled: boolean) => void;
  onToggleFlash: (enabled: boolean) => void;
  onSelectSound: (index: number) => void;
  onSelectSkin: (skin: SkinId) => void;
  onLinkGoogle: () => void;
  onGoToLogin: () => void;
  onSignOut: () => void;
}

export interface SupportViewProps {
  faqs: ReadonlyArray<{ question: string; answer: string }>;
}

export interface SkinBundle {
  id: SkinId;
  Landing: ComponentType<LandingViewProps>;
  Browse: ComponentType<BrowseViewProps>;
  Login: ComponentType<LoginViewProps>;
  Dashboard: ComponentType<DashboardViewProps>;
  Detail: ComponentType<DetailViewProps>;
  Player: ComponentType<PlayerViewProps>;
  Builder: ComponentType<BuilderViewProps>;
  Settings: ComponentType<SettingsViewProps>;
  Support: ComponentType<SupportViewProps>;
}
