'use client';

import {
  createContext,
  use,
  useEffect,
  useState,
  useCallback,
  useMemo,
  type ReactNode,
} from 'react';
import {
  type User,
  signInWithPopup,
  signOut as firebaseSignOut,
  onAuthStateChanged,
} from 'firebase/auth';
import { auth, googleProvider, ALLOWED_EMAILS } from '@/lib/firebase';

interface AuthContextType {
  user: User | null;
  loading: boolean;
  signInWithGoogle: () => Promise<void>;
  signOut: () => Promise<void>;
  isAllowedUser: (email: string | null) => boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

async function signOut() {
  await firebaseSignOut(auth);
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const isAllowedUser = useCallback((email: string | null): boolean => {
    return email ? ALLOWED_EMAILS.includes(email) : false;
  }, []);

  useEffect(() => {
    const timeout = window.setTimeout(() => setLoading(false), 4000);
    const unsubscribe = onAuthStateChanged(auth, async firebaseUser => {
      window.clearTimeout(timeout);
      if (firebaseUser && !isAllowedUser(firebaseUser.email)) {
        await firebaseSignOut(auth);
        setUser(null);
        setLoading(false);
        return;
      }
      setUser(firebaseUser);
      setLoading(false);
    });

    return () => {
      window.clearTimeout(timeout);
      unsubscribe();
    };
  }, [isAllowedUser]);

  const signInWithGoogle = useCallback(async () => {
    const result = await signInWithPopup(auth, googleProvider);
    if (!isAllowedUser(result.user.email)) {
      await firebaseSignOut(auth);
      throw new Error(
        'Pääsy estetty. Tämä sovellus on saatavilla vain valtuutetuille käyttäjille.'
      );
    }
  }, [isAllowedUser]);

  const value = useMemo(
    () => ({
      user,
      loading,
      signInWithGoogle,
      signOut,
      isAllowedUser,
    }),
    [user, loading, signInWithGoogle, isAllowedUser]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = use(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
