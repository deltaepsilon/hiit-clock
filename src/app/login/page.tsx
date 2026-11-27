'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useAuth } from '@/core/auth-provider';
import { useActiveSkin } from '@/skins/registry';

export default function LoginPage() {
  const router = useRouter();
  const skin = useActiveSkin();
  const { user, signInWithGoogle, sendMagicLink, signInAsGuest, magicLinkStatus } = useAuth();
  const [email, setEmail] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (user && !user.isAnonymous) {
      router.replace('/dashboard');
    }
  }, [user, router]);

  async function run(action: () => Promise<void>, redirectAfter = false) {
    setBusy(true);
    setErrorMessage(null);
    try {
      await action();
      if (redirectAfter) router.push('/dashboard');
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Sign-in failed');
    } finally {
      setBusy(false);
    }
  }

  const Login = skin.Login;
  return (
    <Login
      email={email}
      onEmailChange={setEmail}
      onGoogleLogin={() => run(signInWithGoogle, true)}
      onMagicLinkSubmit={() => run(() => sendMagicLink(email))}
      onGuestLogin={() => run(signInAsGuest, true)}
      statusMessage={magicLinkStatus}
      errorMessage={errorMessage}
      busy={busy}
    />
  );
}
