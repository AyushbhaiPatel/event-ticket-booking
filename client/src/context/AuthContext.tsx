import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import { authApi } from '../api/auth';
import { setAuthToken, setUnauthorizedHandler } from '../api/client';
import type { AuthResponse, User } from '../api/types';

export const AUTH_STORAGE_KEY = 'etb.session';

interface AuthContextValue {
  user: User | null;
  isAdmin: boolean;
  login: (email: string, password: string) => Promise<User>;
  register: (name: string, email: string, password: string) => Promise<User>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function readSession(): AuthResponse | null {
  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as AuthResponse) : null;
  } catch {
    return null;
  }
}

/** Holds the logged-in user, persists the session and keeps the API client's token in sync. */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<AuthResponse | null>(() => {
    const stored = readSession();
    setAuthToken(stored?.token ?? null);
    return stored;
  });

  const persist = useCallback((next: AuthResponse | null) => {
    setAuthToken(next?.token ?? null);
    if (next) localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(next));
    else localStorage.removeItem(AUTH_STORAGE_KEY);
    setSession(next);
  }, []);

  const logout = useCallback(() => persist(null), [persist]);
  setUnauthorizedHandler(logout);

  const value = useMemo<AuthContextValue>(
    () => ({
      user: session?.user ?? null,
      isAdmin: session?.user.role === 'admin',
      login: async (email, password) => {
        const result = await authApi.login({ email, password });
        persist(result);
        return result.user;
      },
      register: async (name, email, password) => {
        const result = await authApi.register({ name, email, password });
        persist(result);
        return result.user;
      },
      logout,
    }),
    [session, persist, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside <AuthProvider>');
  return context;
}
