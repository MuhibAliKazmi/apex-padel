import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import { api, onAuthChange } from '../lib/api';
import type { User } from '../lib/types';

interface AuthState {
  user: User | null;
  loading: boolean;
  isStaff: boolean;
  signIn: (email: string, password: string) => Promise<User>;
  signUp: (payload: {
    email: string;
    password: string;
    firstName: string;
    lastName: string;
    phone?: string;
  }) => Promise<User>;
  signOut: () => Promise<void>;
  setUser: (u: User) => void;
}

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUserState] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    api.auth.currentUser().then((u) => {
      if (!active) return;
      setUserState(u);
      setLoading(false);
    });
    const unsub = onAuthChange((u) => {
      if (active) setUserState(u);
    });
    return () => {
      active = false;
      unsub();
    };
  }, []);

  const setUser = useCallback((u: User) => setUserState(u), []);

  const signIn = useCallback(async (email: string, password: string) => {
    const res = await api.auth.login(email, password);
    setUserState(res.user);
    return res.user;
  }, []);

  const signUp = useCallback(async (payload: {
    email: string;
    password: string;
    firstName: string;
    lastName: string;
    phone?: string;
  }) => {
    const res = await api.auth.register(payload);
    setUserState(res.user);
    return res.user;
  }, []);

  const signOut = useCallback(async () => {
    await api.auth.logout();
    setUserState(null);
  }, []);

  const isStaff = user?.role === 'STAFF' || user?.role === 'SUPER_ADMIN';

  return (
    <AuthContext.Provider value={{ user, loading, isStaff, signIn, signUp, signOut, setUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}