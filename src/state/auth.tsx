import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';

export type AuthUser = {
  id: number | string;
  uuid: string;
  email: string;
  first_name: string;
  last_name: string;
  created_at: string;
  updated_at: string;
};

export type AuthSession = {
  user: AuthUser;
  token: string;
  expires_in: number;
  refresh_token: string;
  refresh_expires_in?: number;
};

type AuthContextValue = {
  session: AuthSession | null;
  isAuthenticated: boolean;
  login: (session: AuthSession) => void;
  logout: () => void;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export const STORAGE_KEY = 'social:session';

export const getStoredSession = (): AuthSession | null => {
  if (typeof window === 'undefined') return null;
  const raw = window.localStorage.getItem(STORAGE_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as AuthSession;
  } catch (error) {
    console.error('Failed to parse session', error);
    return null;
  }
};

const persistSession = (value: AuthSession | null) => {
  if (typeof window === 'undefined') return;
  if (value) {
    const serialized = JSON.stringify(value);
    window.localStorage.setItem(STORAGE_KEY, serialized);
    // Forzar que el resto de la app se entere en la misma pestaña.
    window.dispatchEvent(new StorageEvent('storage', { key: STORAGE_KEY, newValue: serialized }));
  } else {
    window.localStorage.removeItem(STORAGE_KEY);
    window.dispatchEvent(new StorageEvent('storage', { key: STORAGE_KEY, newValue: null }));
  }
};

export const AuthProvider: React.FC<React.PropsWithChildren> = ({ children }) => {
  const [session, setSession] = useState<AuthSession | null>(() => {
    return getStoredSession();
  });

  const login = (value: AuthSession) => {
    setSession(value);
    persistSession(value);
  };

  const logout = () => {
    setSession(null);
    persistSession(null);
  };

  useEffect(() => {
    // Sync between tabs
    const handler = (event: StorageEvent) => {
      if (event.key === STORAGE_KEY) {
        const value = event.newValue ? (JSON.parse(event.newValue) as AuthSession) : null;
        setSession(value);
      }
    };
    window.addEventListener('storage', handler);
    return () => window.removeEventListener('storage', handler);
  }, []);

  const value = useMemo<AuthContextValue>(() => ({
    session,
    isAuthenticated: Boolean(session?.token),
    login,
    logout,
  }), [session]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};
