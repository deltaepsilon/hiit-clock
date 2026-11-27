'use client';

import { useRouter } from 'next/navigation';
import { useAuth } from '@/core/auth-provider';
import { useSettings } from '@/core/settings-provider';
import { useAudioAlerts } from '@/core/use-audio-alerts';
import { useActiveSkin } from '@/skins/registry';
import { useSkin } from '@/skins/skin-provider';

export default function SettingsPage() {
  const router = useRouter();
  const activeSkin = useActiveSkin();
  const { skin, setSkin } = useSkin();
  const { isGuest, profile, saveUsername, syncSkinToProfile, signInWithGoogle, signOut } =
    useAuth();
  const { settings, updateSettings } = useSettings();
  const { playChime } = useAudioAlerts();

  const Settings = activeSkin.Settings;
  return (
    <Settings
      isGuest={isGuest}
      username={profile.username}
      settings={settings}
      skin={skin}
      onUsernameChange={v => {
        void saveUsername(v);
      }}
      onToggleSound={enabled => updateSettings({ soundAlertsEnabled: enabled })}
      onToggleFlash={enabled => updateSettings({ flashAlertsEnabled: enabled })}
      onSelectSound={index => {
        updateSettings({ soundIndex: index });
        playChime(index);
      }}
      onSelectSkin={next => {
        setSkin(next);
        void syncSkinToProfile(next);
      }}
      onLinkGoogle={() => {
        void signInWithGoogle();
      }}
      onGoToLogin={() => router.push('/login')}
      onSignOut={() => {
        void signOut();
      }}
    />
  );
}
