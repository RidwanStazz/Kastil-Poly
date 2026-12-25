import { buildApiUrl } from '../config/api';
import { INITIAL_TYCOON_POINTS, applyPointDelta } from '../utils/rankTier';

export interface UserProfile {
  id: string;
  username: string;
  display_name: string;
  is_guest: boolean;
  avatar_id: string;
  points: number;
  matches: number;
  wins: number;
  landmarks_built: number;
  takeovers_done: number;
  created_at: string;
  updated_at: string;
}

export interface MatchStatUpdate {
  won: boolean;
  points_delta: number;
  landmarks_built: number;
  takeovers_done: number;
}

export type ServiceMode = 'online' | 'offline';

export interface ApiResult<T> {
  ok: boolean;
  mode: ServiceMode;
  status: number;
  data?: T;
  error?: string;
}

export const AUTH_TOKEN_KEY = 'kastil_poly_auth_token';
export const AUTH_USER_KEY = 'kastil_poly_user';
const LOCAL_ACCOUNTS_KEY = 'kastil_poly_local_accounts_v1';

interface LocalAccountRecord {
  user: UserProfile;
  password: string;
}

const SIMULATED_LEADERBOARD: UserProfile[] = [
  {
    id: 'lb_sim_1',
    username: 'sultan_bali',
    display_name: 'Sultan Bali',
    is_guest: false,
    avatar_id: 'sultan',
    points: 2180,
    matches: 58,
    wins: 41,
    landmarks_built: 34,
    takeovers_done: 29,
    created_at: '2026-01-10T00:00:00.000Z',
    updated_at: '2026-12-20T00:00:00.000Z',
  },
  {
    id: 'lb_sim_2',
    username: 'naga_jakarta',
    display_name: 'Naga Jakarta',
    is_guest: false,
    avatar_id: 'dragon',
    points: 1865,
    matches: 44,
    wins: 29,
    landmarks_built: 24,
    takeovers_done: 21,
    created_at: '2026-02-04T00:00:00.000Z',
    updated_at: '2026-12-21T00:00:00.000Z',
  },
  {
    id: 'lb_sim_3',
    username: 'rubah_tokyo',
    display_name: 'Rubah Tokyo',
    is_guest: false,
    avatar_id: 'fox',
    points: 1640,
    matches: 36,
    wins: 22,
    landmarks_built: 17,
    takeovers_done: 15,
    created_at: '2026-03-15T00:00:00.000Z',
    updated_at: '2026-12-22T00:00:00.000Z',
  },
  {
    id: 'lb_sim_4',
    username: 'penyihir_paris',
    display_name: 'Penyihir Paris',
    is_guest: false,
    avatar_id: 'wizard',
    points: 1490,
    matches: 28,
    wins: 16,
    landmarks_built: 14,
    takeovers_done: 11,
    created_at: '2026-04-20T00:00:00.000Z',
    updated_at: '2026-12-22T00:00:00.000Z',
  },
  {
    id: 'lb_sim_5',
    username: 'singa_london',
    display_name: 'Singa London',
    is_guest: false,
    avatar_id: 'lion',
    points: 1320,
    matches: 21,
    wins: 11,
    landmarks_built: 9,
    takeovers_done: 8,
    created_at: '2026-05-02T00:00:00.000Z',
    updated_at: '2026-12-23T00:00:00.000Z',
  },
  {
    id: 'lb_sim_6',
    username: 'cyborg_seoul',
    display_name: 'Cyborg Seoul',
    is_guest: false,
    avatar_id: 'cyborg',
    points: 1185,
    matches: 15,
    wins: 7,
    landmarks_built: 5,
    takeovers_done: 6,
    created_at: '2026-06-11T00:00:00.000Z',
    updated_at: '2026-12-23T00:00:00.000Z',
  },
];

function readLocalAccounts(): Record<string, LocalAccountRecord> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(LOCAL_ACCOUNTS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, LocalAccountRecord>;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function writeLocalAccounts(map: Record<string, LocalAccountRecord>): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(LOCAL_ACCOUNTS_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage quota error
  }
}

function makeOfflineId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

async function fetchJsonSafe<T>(
  path: string,
  options: RequestInit = {}
): Promise<{ reachedJson: boolean; status: number; data?: T; error?: string }> {
  try {
    const headers = new Headers(options.headers);
    if (options.body && !headers.has('Content-Type')) {
      headers.set('Content-Type', 'application/json');
    }
    const res = await fetch(buildApiUrl(path), {
      ...options,
      headers,
    });
    const contentType = res.headers.get('content-type') ?? '';
    if (!contentType.toLowerCase().includes('application/json')) {
      // Static preview or non-JSON proxy response -> trigger clean offline fallback
      return { reachedJson: false, status: res.status };
    }
    const parsed = (await res.json()) as T & { error?: string };
    if (!res.ok) {
      return {
        reachedJson: true,
        status: res.status,
        error: typeof parsed?.error === 'string' ? parsed.error : undefined,
      };
    }
    return { reachedJson: true, status: res.status, data: parsed };
  } catch {
    return { reachedJson: false, status: 0 };
  }
}

export function getStoredToken(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage.getItem(AUTH_TOKEN_KEY);
  } catch {
    return null;
  }
}

export function getStoredUser(): UserProfile | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(AUTH_USER_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as UserProfile;
  } catch {
    return null;
  }
}

export function persistAuth(token: string, user: UserProfile): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(AUTH_TOKEN_KEY, token);
    window.localStorage.setItem(AUTH_USER_KEY, JSON.stringify(user));
  } catch {
    // Ignore storage error
  }
}

export function persistUserOnly(user: UserProfile): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(AUTH_USER_KEY, JSON.stringify(user));
  } catch {
    // Ignore storage error
  }
}

export function clearStoredAuth(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(AUTH_TOKEN_KEY);
    window.localStorage.removeItem(AUTH_USER_KEY);
  } catch {
    // Ignore storage error
  }
}

function buildOfflineLeaderboard(currentUser: UserProfile | null): UserProfile[] {
  const accounts = Object.values(readLocalAccounts()).map((a) => a.user);
  const byId = new Map<string, UserProfile>();
  for (const row of SIMULATED_LEADERBOARD) {
    byId.set(row.id, row);
  }
  for (const row of accounts) {
    byId.set(row.id, row);
  }
  if (currentUser) {
    byId.set(currentUser.id, currentUser);
  }
  return Array.from(byId.values())
    .sort((a, b) => (b.points !== a.points ? b.points - a.points : b.wins - a.wins))
    .slice(0, 20);
}

export const apiClient = {
  async validateSession(token: string): Promise<ApiResult<{ user: UserProfile }>> {
    const res = await fetchJsonSafe<{ user: UserProfile }>('/api/profile', {
      method: 'GET',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.reachedJson) {
      if (res.data?.user) {
        return { ok: true, mode: 'online', status: res.status, data: res.data };
      }
      return { ok: false, mode: 'online', status: res.status, error: res.error };
    }
    const cached = getStoredUser();
    if (cached) {
      return { ok: true, mode: 'offline', status: 200, data: { user: cached } };
    }
    return { ok: false, mode: 'offline', status: 0 };
  },

  async register(payload: {
    username: string;
    display_name: string;
    password: string;
    avatar_id: string;
  }): Promise<ApiResult<{ token: string; user: UserProfile }>> {
    const res = await fetchJsonSafe<{ token: string; user: UserProfile }>('/api/auth', {
      method: 'POST',
      body: JSON.stringify({ action: 'register', ...payload }),
    });
    if (res.reachedJson) {
      if (res.data) {
        return { ok: true, mode: 'online', status: res.status, data: res.data };
      }
      return { ok: false, mode: 'online', status: res.status, error: res.error };
    }

    // Offline fallback using localStorage
    const key = payload.username.trim().toLowerCase();
    const accounts = readLocalAccounts();
    if (!/^[a-z0-9_]{3,20}$/.test(key)) {
      return {
        ok: false,
        mode: 'offline',
        status: 400,
        error: 'Username harus 3–20 karakter huruf/angka.',
      };
    }
    if (payload.password.length < 4) {
      return {
        ok: false,
        mode: 'offline',
        status: 400,
        error: 'Password minimal 4 karakter.',
      };
    }
    if (accounts[key]) {
      return {
        ok: false,
        mode: 'offline',
        status: 409,
        error: 'Username sudah digunakan.',
      };
    }
    const now = new Date().toISOString();
    const user: UserProfile = {
      id: makeOfflineId('loc'),
      username: key,
      display_name: payload.display_name.trim().slice(0, 24) || key,
      is_guest: false,
      avatar_id: payload.avatar_id || 'sultan',
      points: INITIAL_TYCOON_POINTS,
      matches: 0,
      wins: 0,
      landmarks_built: 0,
      takeovers_done: 0,
      created_at: now,
      updated_at: now,
    };
    const token = makeOfflineId('offtok');
    accounts[key] = { user, password: payload.password };
    writeLocalAccounts(accounts);
    return { ok: true, mode: 'offline', status: 201, data: { token, user } };
  },

  async login(payload: {
    username: string;
    password: string;
  }): Promise<ApiResult<{ token: string; user: UserProfile }>> {
    const res = await fetchJsonSafe<{ token: string; user: UserProfile }>('/api/auth', {
      method: 'POST',
      body: JSON.stringify({ action: 'login', ...payload }),
    });
    if (res.reachedJson) {
      if (res.data) {
        return { ok: true, mode: 'online', status: res.status, data: res.data };
      }
      return { ok: false, mode: 'online', status: res.status, error: res.error };
    }

    const key = payload.username.trim().toLowerCase();
    const accounts = readLocalAccounts();
    const record = accounts[key];
    if (!record || record.password !== payload.password) {
      return {
        ok: false,
        mode: 'offline',
        status: 401,
        error: 'Username atau password salah.',
      };
    }
    const token = makeOfflineId('offtok');
    return { ok: true, mode: 'offline', status: 200, data: { token, user: record.user } };
  },

  async guest(avatarId = 'sultan'): Promise<ApiResult<{ token: string; user: UserProfile }>> {
    const res = await fetchJsonSafe<{ token: string; user: UserProfile }>('/api/auth', {
      method: 'POST',
      body: JSON.stringify({ action: 'guest', avatar_id: avatarId }),
    });
    if (res.reachedJson) {
      if (res.data) {
        return { ok: true, mode: 'online', status: res.status, data: res.data };
      }
      return { ok: false, mode: 'online', status: res.status, error: res.error };
    }

    const suffix = Math.floor(1000 + Math.random() * 9000);
    const now = new Date().toISOString();
    const user: UserProfile = {
      id: makeOfflineId('guest'),
      username: `guest_${suffix}_${Math.random().toString(36).slice(2, 5)}`,
      display_name: `Guest-${suffix}`,
      is_guest: true,
      avatar_id: avatarId,
      points: INITIAL_TYCOON_POINTS,
      matches: 0,
      wins: 0,
      landmarks_built: 0,
      takeovers_done: 0,
      created_at: now,
      updated_at: now,
    };
    const token = makeOfflineId('offtok');
    return { ok: true, mode: 'offline', status: 201, data: { token, user } };
  },

  async upgradeGuest(
    token: string,
    currentUser: UserProfile,
    payload: { username: string; display_name: string; password: string; avatar_id: string }
  ): Promise<ApiResult<{ user: UserProfile }>> {
    const res = await fetchJsonSafe<{ user: UserProfile }>('/api/auth', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify({ action: 'upgrade', ...payload }),
    });
    if (res.reachedJson) {
      if (res.data) {
        return { ok: true, mode: 'online', status: res.status, data: res.data };
      }
      return { ok: false, mode: 'online', status: res.status, error: res.error };
    }

    const key = payload.username.trim().toLowerCase();
    if (!/^[a-z0-9_]{3,20}$/.test(key)) {
      return {
        ok: false,
        mode: 'offline',
        status: 400,
        error: 'Username harus 3–20 karakter huruf/angka.',
      };
    }
    if (payload.password.length < 4) {
      return {
        ok: false,
        mode: 'offline',
        status: 400,
        error: 'Password minimal 4 karakter.',
      };
    }
    const accounts = readLocalAccounts();
    if (accounts[key]) {
      return {
        ok: false,
        mode: 'offline',
        status: 409,
        error: 'Username sudah digunakan.',
      };
    }
    const upgraded: UserProfile = {
      ...currentUser,
      username: key,
      display_name: payload.display_name.trim().slice(0, 24) || currentUser.display_name,
      avatar_id: payload.avatar_id || currentUser.avatar_id,
      is_guest: false,
      updated_at: new Date().toISOString(),
    };
    accounts[key] = { user: upgraded, password: payload.password };
    writeLocalAccounts(accounts);
    return { ok: true, mode: 'offline', status: 200, data: { user: upgraded } };
  },

  async logout(token: string | null): Promise<void> {
    if (!token) return;
    await fetchJsonSafe('/api/auth', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify({ action: 'logout' }),
    });
  },

  async updateProfile(
    token: string,
    currentUser: UserProfile,
    payload: { display_name: string; avatar_id: string }
  ): Promise<ApiResult<{ user: UserProfile }>> {
    const res = await fetchJsonSafe<{ user: UserProfile }>('/api/profile', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify({ action: 'update_profile', ...payload }),
    });
    if (res.reachedJson) {
      if (res.data) {
        return { ok: true, mode: 'online', status: res.status, data: res.data };
      }
      return { ok: false, mode: 'online', status: res.status, error: res.error };
    }

    const updated: UserProfile = {
      ...currentUser,
      display_name: payload.display_name.trim().slice(0, 24) || currentUser.display_name,
      avatar_id: payload.avatar_id || currentUser.avatar_id,
      updated_at: new Date().toISOString(),
    };
    const accounts = readLocalAccounts();
    if (!updated.is_guest && accounts[updated.username]) {
      accounts[updated.username] = { ...accounts[updated.username], user: updated };
      writeLocalAccounts(accounts);
    }
    return { ok: true, mode: 'offline', status: 200, data: { user: updated } };
  },

  async recordMatch(
    token: string,
    currentUser: UserProfile,
    stats: MatchStatUpdate
  ): Promise<ApiResult<{ user: UserProfile }>> {
    const res = await fetchJsonSafe<{ user: UserProfile }>('/api/profile', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify({ action: 'record_match', ...stats }),
    });
    if (res.reachedJson) {
      if (res.data) {
        return { ok: true, mode: 'online', status: res.status, data: res.data };
      }
      return { ok: false, mode: 'online', status: res.status, error: res.error };
    }

    const updated: UserProfile = {
      ...currentUser,
      matches: currentUser.matches + 1,
      wins: currentUser.wins + (stats.won ? 1 : 0),
      landmarks_built: currentUser.landmarks_built + Math.max(0, stats.landmarks_built),
      takeovers_done: currentUser.takeovers_done + Math.max(0, stats.takeovers_done),
      points: applyPointDelta(currentUser.points, stats.points_delta),
      updated_at: new Date().toISOString(),
    };
    const accounts = readLocalAccounts();
    if (!updated.is_guest && accounts[updated.username]) {
      accounts[updated.username] = { ...accounts[updated.username], user: updated };
      writeLocalAccounts(accounts);
    }
    return { ok: true, mode: 'offline', status: 200, data: { user: updated } };
  },

  async fetchLeaderboard(
    currentUser: UserProfile | null
  ): Promise<ApiResult<{ leaderboard: UserProfile[] }>> {
    const res = await fetchJsonSafe<{ leaderboard: UserProfile[] }>('/api/leaderboard', {
      method: 'GET',
    });
    if (res.reachedJson && res.data?.leaderboard) {
      return { ok: true, mode: 'online', status: res.status, data: res.data };
    }
    return {
      ok: true,
      mode: 'offline',
      status: 200,
      data: { leaderboard: buildOfflineLeaderboard(currentUser) },
    };
  },
};
