'use client';

import type { ReactNode } from 'react';
import { AuthProvider } from '@/core/auth-provider';
import { SettingsProvider } from '@/core/settings-provider';
import { SkinPickerModal } from '@/components/skin-picker';
import { SkinProvider } from '@/skins/skin-provider';

export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <SkinProvider>
      <AuthProvider>
        <SettingsProvider>
          {children}
          <SkinPickerModal />
        </SettingsProvider>
      </AuthProvider>
    </SkinProvider>
  );
}
