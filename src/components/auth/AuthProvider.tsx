'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import type { AuthUser } from '@/types/trip';
import { AuthModal, extractAuthUser } from './AuthModal';

const AUTH_BROADCAST_CHANNEL = 'tripsplit_auth';

export interface AuthModalOptions {
  tab?: 'login' | 'signup';
  title?: string;
  subtitle?: string;
  onSuccess?: (user: AuthUser) => void;
}

export interface AuthContextValue {
  user: AuthUser | null;
  loading: boolean;
  refreshAuth: () => Promise<AuthUser | null>;
  logout: () => Promise<void>;
  openAuthModal: (options?: AuthModalOptions) => void;
  closeAuthModal: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalOptions, setModalOptions] = useState<AuthModalOptions | null>(null);

  const mountedRef = useRef(true);
  const authEpochRef = useRef(0);
  const channelRef = useRef<BroadcastChannel | null>(null);

  const broadcastAuthState = useCallback((nextUser: AuthUser | null) => {
    try {
      channelRef.current?.postMessage({ type: 'auth_state', user: nextUser });
    } catch {
      // Ignore BroadcastChannel errors in restricted contexts
    }
  }, []);

  const refreshAuth = useCallback(async (): Promise<AuthUser | null> => {
    const startEpoch = authEpochRef.current;
    try {
      const response = await fetch('/api/auth/me', {
        method: 'GET',
        cache: 'no-store',
      });

      let nextUser: AuthUser | null = null;
      if (response.ok) {
        const body = (await response.json().catch(() => null)) as unknown;
        nextUser = extractAuthUser(body);
      }

      if (mountedRef.current) {
        if (authEpochRef.current === startEpoch) {
          setUser(nextUser);
        }
        setLoading(false);
      }
      return nextUser;
    } catch {
      if (mountedRef.current) {
        if (authEpochRef.current === startEpoch) {
          setUser(null);
        }
        setLoading(false);
      }
      return null;
    }
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    void refreshAuth();

    if (typeof window !== 'undefined' && typeof BroadcastChannel !== 'undefined') {
      try {
        const channel = new BroadcastChannel(AUTH_BROADCAST_CHANNEL);
        channelRef.current = channel;
        channel.onmessage = (event: MessageEvent) => {
          if (!mountedRef.current) return;
          const payload = event.data as { type?: string; user?: unknown } | null;
          if (payload && typeof payload === 'object' && 'user' in payload) {
            const incomingUser =
              payload.user === null ? null : extractAuthUser(payload.user);
            authEpochRef.current += 1;
            setUser(incomingUser);
            setLoading(false);
            return;
          }
          void refreshAuth();
        };
      } catch {
        channelRef.current = null;
      }
    }

    return () => {
      mountedRef.current = false;
      try {
        channelRef.current?.close();
      } catch {
        // Ignore cleanup errors
      }
      channelRef.current = null;
    };
  }, [refreshAuth]);

  const logout = useCallback(async () => {
    authEpochRef.current += 1;
    try {
      await fetch('/api/auth/logout', {
        method: 'POST',
        cache: 'no-store',
      });
    } catch {
      // Clear local session state even if network request fails
    } finally {
      if (mountedRef.current) {
        setUser(null);
        setLoading(false);
      }
      broadcastAuthState(null);
    }
  }, [broadcastAuthState]);

  const openAuthModal = useCallback((options?: AuthModalOptions) => {
    setModalOptions(options ?? {});
    setIsModalOpen(true);
  }, []);

  const closeAuthModal = useCallback(() => {
    setIsModalOpen(false);
    setModalOptions(null);
  }, []);

  const handleAuthSuccess = useCallback(
    (loggedInUser: AuthUser) => {
      authEpochRef.current += 1;
      if (mountedRef.current) {
        setUser(loggedInUser);
        setLoading(false);
      }
      broadcastAuthState(loggedInUser);

      const onSuccessCallback = modalOptions?.onSuccess;
      setIsModalOpen(false);
      setModalOptions(null);
      onSuccessCallback?.(loggedInUser);
    },
    [broadcastAuthState, modalOptions]
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      loading,
      refreshAuth,
      logout,
      openAuthModal,
      closeAuthModal,
    }),
    [user, loading, refreshAuth, logout, openAuthModal, closeAuthModal]
  );

  return (
    <AuthContext.Provider value={value}>
      {children}
      <AuthModal
        isOpen={isModalOpen}
        initialTab={modalOptions?.tab ?? 'login'}
        title={modalOptions?.title}
        subtitle={modalOptions?.subtitle}
        onClose={closeAuthModal}
        onSuccess={handleAuthSuccess}
      />
    </AuthContext.Provider>
  );
}

/**
 * Accesses the active TripSplit authentication state and modal controls.
 */
export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

export default AuthProvider;
