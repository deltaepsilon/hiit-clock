'use client';

import {
  GoogleAuthProvider,
  isSignInWithEmailLink,
  linkWithPopup,
  onAuthStateChanged,
  sendSignInLinkToEmail,
  signInAnonymously,
  signInWithEmailLink,
  signInWithPopup,
  signOut as firebaseSignOut,
  type User,
} from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { copyGuestSessions } from '@/core/sessions-store';
import { getFirebaseClients } from '@/lib/firebase';
import { useSkin } from '@/skins/skin-provider';
import { isSkinId, type SkinId } from '@/skins/types';

const MAGIC_LINK_EMAIL_KEY = 'hiit-magic-link-email';

export interface UserProfile {
  username: string;
  skin?: SkinId;
}

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  isGuest: boolean;
  profile: UserProfile;
  signInWithGoogle: () => Promise<void>;
  sendMagicLink: (email: string) => Promise<void>;
  signInAsGuest: () => Promise<void>;
  signOut: () => Promise<void>;
  saveUsername: (username: string) => Promise<void>;
  syncSkinToProfile: (skin: SkinId) => Promise<void>;
  magicLinkStatus: string | null;
}

const AuthContext = createContext<AuthContextValue>({
  user: null,
  loading: true,
  isGuest: true,
  profile: { username: '' },
  signInWithGoogle: async () => {},
  sendMagicLink: async () => {},
  signInAsGuest: async () => {},
  signOut: async () => {},
  saveUsername: async () => {},
  syncSkinToProfile: async () => {},
  magicLinkStatus: null,
});

/** Logs that fail to copy stay on the device and are tried again next time the app opens. */
function copyGuestLogs(user: User) {
  copyGuestSessions(user).catch(err => console.error('Could not copy guest workout logs', err));
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<UserProfile>({ username: '' });
  const [magicLinkStatus, setMagicLinkStatus] = useState<string | null>(null);
  const { setSkin } = useSkin();

  useEffect(() => {
    const { auth, db } = getFirebaseClients();

    // Complete pending magic link sign-in if returning from email
    if (typeof window !== 'undefined' && isSignInWithEmailLink(auth, window.location.href)) {
      let email = window.localStorage.getItem(MAGIC_LINK_EMAIL_KEY) || '';
      if (!email) {
        email = window.prompt('Confirm your email address to complete sign-in:') || '';
      }
      if (email) {
        signInWithEmailLink(auth, email, window.location.href)
          .then(() => {
            window.localStorage.removeItem(MAGIC_LINK_EMAIL_KEY);
            setMagicLinkStatus('Signed in via email link.');
            const cleanUrl = new URL(window.location.href);
            cleanUrl.search = '';
            window.history.replaceState({}, '', cleanUrl.toString());
          })
          .catch(err => {
            setMagicLinkStatus(`Email link sign-in failed: ${err?.message || 'Unknown error'}`);
          });
      }
    }

    const unsub = onAuthStateChanged(auth, async nextUser => {
      setUser(nextUser);
      setLoading(false);

      if (nextUser && !nextUser.isAnonymous) {
        copyGuestLogs(nextUser);
        try {
          const snap = await getDoc(doc(db, 'profiles', nextUser.uid));
          if (snap.exists()) {
            const data = snap.data() as Partial<UserProfile>;
            setProfile({ username: data.username || '', skin: data.skin });
            if (isSkinId(data.skin) && !new URLSearchParams(window.location.search).get('skin')) {
              setSkin(data.skin);
            }
          } else {
            setProfile({ username: nextUser.displayName || '' });
          }
        } catch {
          setProfile({ username: nextUser.displayName || '' });
        }
      } else {
        setProfile({ username: '' });
      }
    });

    return () => unsub();
  }, [setSkin]);

  const signInWithGoogle = useCallback(async () => {
    const { auth } = getFirebaseClients();
    const provider = new GoogleAuthProvider();
    if (auth.currentUser?.isAnonymous) {
      try {
        const { user: linkedUser } = await linkWithPopup(auth.currentUser, provider);
        // Linking keeps the same user, so onAuthStateChanged does not run.
        copyGuestLogs(linkedUser);
        return;
      } catch {
        // Account already exists — fall through to normal signInWithPopup
      }
    }
    await signInWithPopup(auth, provider);
  }, []);

  const sendMagicLink = useCallback(async (email: string) => {
    const trimmed = email.trim();
    if (!trimmed) throw new Error('Please enter an email address.');
    const { auth } = getFirebaseClients();
    const redirectUrl = `${window.location.origin}/login`;
    await sendSignInLinkToEmail(auth, trimmed, {
      url: redirectUrl,
      handleCodeInApp: true,
    });
    window.localStorage.setItem(MAGIC_LINK_EMAIL_KEY, trimmed);
    setMagicLinkStatus(`Sign-in link sent to ${trimmed}. Check your inbox.`);
  }, []);

  const signInAsGuest = useCallback(async () => {
    const { auth } = getFirebaseClients();
    await signInAnonymously(auth);
  }, []);

  const signOut = useCallback(async () => {
    const { auth } = getFirebaseClients();
    await firebaseSignOut(auth);
  }, []);

  const saveUsername = useCallback(async (username: string) => {
    setProfile(prev => ({ ...prev, username }));
    const { auth, db } = getFirebaseClients();
    const current = auth.currentUser;
    if (current && !current.isAnonymous) {
      await setDoc(doc(db, 'profiles', current.uid), { username }, { merge: true });
    }
  }, []);

  const syncSkinToProfile = useCallback(async (skin: SkinId) => {
    setProfile(prev => ({ ...prev, skin }));
    const { auth, db } = getFirebaseClients();
    const current = auth.currentUser;
    if (current && !current.isAnonymous) {
      await setDoc(doc(db, 'profiles', current.uid), { skin }, { merge: true }).catch(() => {});
    }
  }, []);

  const isGuest = !user || user.isAnonymous;

  const value = useMemo(
    () => ({
      user,
      loading,
      isGuest,
      profile,
      signInWithGoogle,
      sendMagicLink,
      signInAsGuest,
      signOut,
      saveUsername,
      syncSkinToProfile,
      magicLinkStatus,
    }),
    [
      user,
      loading,
      isGuest,
      profile,
      signInWithGoogle,
      sendMagicLink,
      signInAsGuest,
      signOut,
      saveUsername,
      syncSkinToProfile,
      magicLinkStatus,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  return useContext(AuthContext);
}
