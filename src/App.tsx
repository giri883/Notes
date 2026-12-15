import { Loader2 } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { AuthPage, type AuthMode } from './components/AuthPage.tsx';
import { Dashboard } from './components/Dashboard.tsx';
import { Logo } from './components/Logo.tsx';
import { ToastContainer } from './components/ToastContainer.tsx';
import { AuthProvider, useAuth } from './context/AuthContext.tsx';
import { ToastProvider } from './context/ToastContext.tsx';

function getAuthModeFromPath(pathname: string): AuthMode {
  return pathname === '/signup' ? 'signup' : 'login';
}

function AppRoutes() {
  const { user, isLoadingSession } = useAuth();
  const [authMode, setAuthMode] = useState<AuthMode>(() =>
    getAuthModeFromPath(window.location.pathname),
  );

  // Sync route state with browser history (SPA navigation without page reload)
  useEffect(() => {
    function handlePopState() {
      setAuthMode(getAuthModeFromPath(window.location.pathname));
    }
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  // Keep URL aligned with protected route state
  useEffect(() => {
    if (isLoadingSession) return;
    const currentPath = window.location.pathname;
    if (user) {
      if (currentPath !== '/dashboard' && currentPath !== '/') {
        window.history.replaceState(null, '', '/dashboard');
      }
    } else if (currentPath !== '/login' && currentPath !== '/signup') {
      window.history.replaceState(null, '', authMode === 'signup' ? '/signup' : '/login');
    }
  }, [user, isLoadingSession, authMode]);

  const handleSwitchAuthMode = useCallback((nextMode: AuthMode) => {
    setAuthMode(nextMode);
    const targetPath = nextMode === 'signup' ? '/signup' : '/login';
    if (window.location.pathname !== targetPath) {
      window.history.pushState(null, '', targetPath);
    }
  }, []);

  if (isLoadingSession) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-[#F6F6FA] px-4">
        <Logo />
        <div className="flex items-center gap-2 text-sm text-[#5A586E]">
          <Loader2 className="h-4 w-4 animate-spin text-[#6D28D9]" aria-hidden="true" />
          <span>Verifying your session...</span>
        </div>
      </div>
    );
  }

  if (!user) {
    return <AuthPage mode={authMode} onSwitchMode={handleSwitchAuthMode} />;
  }

  return <Dashboard />;
}

export default function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <AppRoutes />
        <ToastContainer />
      </AuthProvider>
    </ToastProvider>
  );
}
