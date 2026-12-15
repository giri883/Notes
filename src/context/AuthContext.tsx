import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import {
  authApi,
  registerSessionExpiredHandler,
  setAuthToken,
} from '../services/api.ts';
import type { User } from '../types/index.ts';
import { useToast } from './ToastContext.tsx';

interface AuthContextValue {
  user: User | null;
  isLoadingSession: boolean;
  signup: (payload: { name: string; email: string; password: string }) => Promise<void>;
  login: (payload: { email: string; password: string }) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoadingSession, setIsLoadingSession] = useState(true);
  const { showToast } = useToast();

  // Restore session on initial load via GET /api/auth/me (if HttpOnly cookie exists)
  useEffect(() => {
    let active = true;

    async function checkSession() {
      try {
        const res = await authApi.me();
        if (!active) return;
        if (res.token) {
          setAuthToken(res.token);
        }
        setUser(res.user);
      } catch {
        if (!active) return;
        setAuthToken(null);
        setUser(null);
      } finally {
        if (active) {
          setIsLoadingSession(false);
        }
      }
    }

    void checkSession();

    return () => {
      active = false;
    };
  }, []);

  // Register global 401 handler for expired or invalidated JWT sessions
  useEffect(() => {
    registerSessionExpiredHandler((message) => {
      setAuthToken(null);
      setUser(null);
      showToast(message, 'error');
    });

    return () => {
      registerSessionExpiredHandler(null);
    };
  }, [showToast]);

  const signup = useCallback(
    async (payload: { name: string; email: string; password: string }) => {
      const res = await authApi.signup(payload);
      setAuthToken(res.token);
      setUser(res.user);
      showToast(`Welcome to MyNotes, ${res.user.name.split(' ')[0]}!`, 'success');
    },
    [showToast],
  );

  const login = useCallback(
    async (payload: { email: string; password: string }) => {
      const res = await authApi.login(payload);
      setAuthToken(res.token);
      setUser(res.user);
      showToast(`Signed in as ${res.user.name}.`, 'success');
    },
    [showToast],
  );

  const logout = useCallback(async () => {
    try {
      await authApi.logout();
    } catch {
      // Clear local session state even if network call fails
    } finally {
      setAuthToken(null);
      setUser(null);
      showToast('You have been signed out.', 'info');
    }
  }, [showToast]);

  return (
    <AuthContext.Provider value={{ user, isLoadingSession, signup, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
