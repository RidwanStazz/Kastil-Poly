import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  apiClient,
  clearStoredAuth,
  getStoredToken,
  getStoredUser,
  persistAuth,
  persistUserOnly,
  type MatchStatUpdate,
  type ServiceMode,
  type UserProfile,
} from '../services/apiClient';
import { useLanguage } from './LanguageContext';

interface AuthActionResult {
  ok: boolean;
  error?: string;
  user?: UserProfile;
}

interface AuthContextValue {
  user: UserProfile | null;
  token: string | null;
  connectionMode: ServiceMode;
  isLoadingSession: boolean;
  toastMessage: string | null;
  clearToast: () => void;
  showAuthToast: (msg: string) => void;
  login: (username: string, password: string) => Promise<AuthActionResult>;
  register: (payload: {
    username: string;
    display_name: string;
    password: string;
    avatar_id: string;
  }) => Promise<AuthActionResult>;
  playAsGuest: (avatarId?: string) => Promise<AuthActionResult>;
  upgradeGuest: (payload: {
    username: string;
    display_name: string;
    password: string;
    avatar_id: string;
  }) => Promise<AuthActionResult>;
  updateProfile: (payload: { display_name: string; avatar_id: string }) => Promise<AuthActionResult>;
  recordMatchResult: (stats: MatchStatUpdate) => Promise<UserProfile | null>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const { t } = useLanguage();
  const [token, setToken] = useState<string | null>(() => getStoredToken());
  const [user, setUser] = useState<UserProfile | null>(() => getStoredUser());
  const [connectionMode, setConnectionMode] = useState<ServiceMode>('offline');
  const [isLoadingSession, setIsLoadingSession] = useState<boolean>(() => Boolean(getStoredToken()));
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showAuthToast = useCallback((msg: string) => {
    setToastMessage(msg);
  }, []);

  const clearToast = useCallback(() => {
    setToastMessage(null);
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const id = window.setTimeout(() => setToastMessage(null), 3600);
    return () => window.clearTimeout(id);
  }, [toastMessage]);

  const validateCurrentSession = useCallback(async () => {
    const storedToken = getStoredToken();
    if (!storedToken) {
      // Probe leaderboard quietly once to detect online vs offline mode cleanly
      const probe = await apiClient.fetchLeaderboard(null);
      setConnectionMode(probe.mode);
      setIsLoadingSession(false);
      return;
    }

    setIsLoadingSession(true);
    const res = await apiClient.validateSession(storedToken);
    setConnectionMode(res.mode);

    if (res.ok && res.data?.user) {
      setToken(storedToken);
      setUser(res.data.user);
      persistUserOnly(res.data.user);
    } else if (res.mode === 'online' && res.status === 401) {
      // Anti ghost session: purge stale credentials immediately
      clearStoredAuth();
      setToken(null);
      setUser(null);
      setToastMessage(t.sessionExpiredToast);
    }
    setIsLoadingSession(false);
  }, [t.sessionExpiredToast]);

  useEffect(() => {
    void validateCurrentSession();
  }, [validateCurrentSession]);

  const login = useCallback(
    async (username: string, password: string): Promise<AuthActionResult> => {
      const res = await apiClient.login({ username, password });
      setConnectionMode(res.mode);
      if (res.ok && res.data) {
        persistAuth(res.data.token, res.data.user);
        setToken(res.data.token);
        setUser(res.data.user);
        return { ok: true, user: res.data.user };
      }
      return { ok: false, error: res.error ?? t.authErrGeneric };
    },
    [t.authErrGeneric]
  );

  const register = useCallback(
    async (payload: {
      username: string;
      display_name: string;
      password: string;
      avatar_id: string;
    }): Promise<AuthActionResult> => {
      const res = await apiClient.register(payload);
      setConnectionMode(res.mode);
      if (res.ok && res.data) {
        persistAuth(res.data.token, res.data.user);
        setToken(res.data.token);
        setUser(res.data.user);
        return { ok: true, user: res.data.user };
      }
      return { ok: false, error: res.error ?? t.authErrGeneric };
    },
    [t.authErrGeneric]
  );

  const playAsGuest = useCallback(
    async (avatarId = 'sultan'): Promise<AuthActionResult> => {
      const res = await apiClient.guest(avatarId);
      setConnectionMode(res.mode);
      if (res.ok && res.data) {
        persistAuth(res.data.token, res.data.user);
        setToken(res.data.token);
        setUser(res.data.user);
        return { ok: true, user: res.data.user };
      }
      return { ok: false, error: res.error ?? t.authErrGeneric };
    },
    [t.authErrGeneric]
  );

  const upgradeGuest = useCallback(
    async (payload: {
      username: string;
      display_name: string;
      password: string;
      avatar_id: string;
    }): Promise<AuthActionResult> => {
      if (!token || !user) return { ok: false, error: t.sessionExpiredToast };
      const res = await apiClient.upgradeGuest(token, user, payload);
      setConnectionMode(res.mode);
      if (res.ok && res.data) {
        persistUserOnly(res.data.user);
        setUser(res.data.user);
        showAuthToast(t.profileUpgradeSuccess);
        return { ok: true, user: res.data.user };
      }
      if (res.mode === 'online' && res.status === 401) {
        clearStoredAuth();
        setToken(null);
        setUser(null);
        showAuthToast(t.sessionExpiredToast);
      }
      return { ok: false, error: res.error ?? t.authErrGeneric };
    },
    [showAuthToast, t.authErrGeneric, t.profileUpgradeSuccess, t.sessionExpiredToast, token, user]
  );

  const updateProfile = useCallback(
    async (payload: { display_name: string; avatar_id: string }): Promise<AuthActionResult> => {
      if (!token || !user) return { ok: false, error: t.sessionExpiredToast };
      const res = await apiClient.updateProfile(token, user, payload);
      setConnectionMode(res.mode);
      if (res.ok && res.data) {
        persistUserOnly(res.data.user);
        setUser(res.data.user);
        showAuthToast(t.profileSavedToast);
        return { ok: true, user: res.data.user };
      }
      if (res.mode === 'online' && res.status === 401) {
        clearStoredAuth();
        setToken(null);
        setUser(null);
        showAuthToast(t.sessionExpiredToast);
      }
      return { ok: false, error: res.error ?? t.authErrGeneric };
    },
    [showAuthToast, t.authErrGeneric, t.profileSavedToast, t.sessionExpiredToast, token, user]
  );

  const recordMatchResult = useCallback(
    async (stats: MatchStatUpdate): Promise<UserProfile | null> => {
      if (!token || !user) return null;
      const res = await apiClient.recordMatch(token, user, stats);
      setConnectionMode(res.mode);
      if (res.ok && res.data?.user) {
        persistUserOnly(res.data.user);
        setUser(res.data.user);
        showAuthToast(t.matchRecordedToast(stats.points_delta, res.data.user.points));
        return res.data.user;
      }
      if (res.mode === 'online' && res.status === 401) {
        clearStoredAuth();
        setToken(null);
        setUser(null);
        showAuthToast(t.sessionExpiredToast);
      }
      return null;
    },
    [showAuthToast, t, token, user]
  );

  const signOut = useCallback(async () => {
    const activeToken = token;
    clearStoredAuth();
    setToken(null);
    setUser(null);
    await apiClient.logout(activeToken);
  }, [token]);

  const refreshProfile = useCallback(async () => {
    await validateCurrentSession();
  }, [validateCurrentSession]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      token,
      connectionMode,
      isLoadingSession,
      toastMessage,
      clearToast,
      showAuthToast,
      login,
      register,
      playAsGuest,
      upgradeGuest,
      updateProfile,
      recordMatchResult,
      signOut,
      refreshProfile,
    }),
    [
      clearToast,
      connectionMode,
      isLoadingSession,
      login,
      playAsGuest,
      recordMatchResult,
      refreshProfile,
      register,
      showAuthToast,
      signOut,
      toastMessage,
      token,
      updateProfile,
      upgradeGuest,
      user,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return ctx;
}
