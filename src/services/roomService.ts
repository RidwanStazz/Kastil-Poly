import { buildApiUrl } from '../config/api';
import { ChaosDeckMode } from '../data/chaosCards';
import { TradeOffer } from '../data/socialData';
import {
  buildInitialOnlineState,
  generateRoomCode,
  isValidRoomCode,
  normalizeRoomCode,
  OnlineGameState,
  OnlineRoom,
  OnlineSocialItem,
  ROOM_CONSTANTS,
  RoomSlot,
  RoomSummary,
  RoomVisibility,
} from '../game/onlineRoom';
import { computeRankings } from '../game/rules';
import { calculateMatchPointDelta } from '../utils/rankTier';
import { apiClient, getStoredToken, ServiceMode, UserProfile } from './apiClient';

const LOCAL_ROOMS_KEY = 'kastil_poly_local_rooms_v1';
const LOCAL_SOCIAL_KEY = 'kastil_poly_local_social_v1';
const LOCAL_RECORDED_STATS_KEY = 'kastil_poly_local_room_stats_v1';
const BROADCAST_CHANNEL_NAME = 'kastil_poly_mp';

const BOT_POOL: Array<{ name: string; avatarId: string }> = [
  { name: 'Bot Rubah', avatarId: 'fox' },
  { name: 'Bot Cyborg', avatarId: 'cyborg' },
  { name: 'Bot Singa', avatarId: 'lion' },
  { name: 'Bot Penyihir', avatarId: 'wizard' },
  { name: 'Bot Naga', avatarId: 'dragon' },
];

export interface RoomApiResult<T> {
  ok: boolean;
  mode: ServiceMode;
  status: number;
  data?: T;
  error?: string;
}

export interface RoomPayload {
  room: OnlineRoom;
  socialItems: OnlineSocialItem[];
}

function getBroadcastChannel(): BroadcastChannel | null {
  if (typeof window === 'undefined' || typeof BroadcastChannel === 'undefined') return null;
  try {
    return new BroadcastChannel(BROADCAST_CHANNEL_NAME);
  } catch {
    return null;
  }
}

function notifyLocalBroadcast(roomCode: string): void {
  const ch = getBroadcastChannel();
  if (!ch) return;
  try {
    ch.postMessage({ type: 'room_updated', roomCode });
  } finally {
    ch.close();
  }
}

export function subscribeLocalRoomUpdates(
  roomCode: string,
  onUpdate: () => void
): () => void {
  const normalized = normalizeRoomCode(roomCode);
  const ch = getBroadcastChannel();
  const handleChannel = (ev: MessageEvent<{ type?: string; roomCode?: string }>) => {
    if (ev.data?.type === 'room_updated' && ev.data?.roomCode === normalized) {
      onUpdate();
    }
  };
  const handleStorage = (ev: StorageEvent) => {
    if (ev.key === LOCAL_ROOMS_KEY || ev.key === LOCAL_SOCIAL_KEY) {
      onUpdate();
    }
  };
  ch?.addEventListener('message', handleChannel);
  if (typeof window !== 'undefined') {
    window.addEventListener('storage', handleStorage);
  }
  return () => {
    ch?.removeEventListener('message', handleChannel);
    ch?.close();
    if (typeof window !== 'undefined') {
      window.removeEventListener('storage', handleStorage);
    }
  };
}

function readLocalRooms(): Record<string, OnlineRoom> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(LOCAL_ROOMS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, OnlineRoom>;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function writeLocalRooms(map: Record<string, OnlineRoom>): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(LOCAL_ROOMS_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage quota error
  }
}

function readLocalSocial(): Record<string, OnlineSocialItem[]> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(LOCAL_SOCIAL_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, OnlineSocialItem[]>;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function writeLocalSocial(map: Record<string, OnlineSocialItem[]>): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(LOCAL_SOCIAL_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage quota error
  }
}

function readLocalRecordedSet(): Set<string> {
  if (typeof window === 'undefined') return new Set();
  try {
    const raw = window.localStorage.getItem(LOCAL_RECORDED_STATS_KEY);
    if (!raw) return new Set();
    return new Set(JSON.parse(raw) as string[]);
  } catch {
    return new Set();
  }
}

function writeLocalRecordedSet(set: Set<string>): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(LOCAL_RECORDED_STATS_KEY, JSON.stringify(Array.from(set).slice(-50)));
  } catch {
    // Ignore
  }
}

async function fetchRoomJson<T>(
  path: string,
  options: RequestInit = {}
): Promise<{ reachedJson: boolean; status: number; data?: T; error?: string }> {
  try {
    const headers = new Headers(options.headers);
    const token = getStoredToken();
    if (token && !headers.has('Authorization')) {
      headers.set('Authorization', `Bearer ${token}`);
    }
    if (options.body && !headers.has('Content-Type')) {
      headers.set('Content-Type', 'application/json');
    }
    const res = await fetch(buildApiUrl(path), {
      ...options,
      headers,
    });
    const contentType = res.headers.get('content-type') ?? '';
    if (!contentType.toLowerCase().includes('application/json')) {
      return { reachedJson: false, status: res.status };
    }
    const parsed = (await res.json()) as T & { error?: string };
    if (!res.ok) {
      return {
        reachedJson: true,
        status: res.status,
        data: parsed,
        error: typeof parsed?.error === 'string' ? parsed.error : undefined,
      };
    }
    return { reachedJson: true, status: res.status, data: parsed };
  } catch {
    return { reachedJson: false, status: 0 };
  }
}

function makeSlot(user: UserProfile, isHost: boolean): RoomSlot {
  return {
    userId: user.id,
    displayName: user.display_name,
    avatarId: user.avatar_id,
    points: user.points,
    isBot: false,
    isHost,
    joinedAt: Date.now(),
  };
}

export const roomService = {
  async listOpenRooms(): Promise<RoomApiResult<{ rooms: RoomSummary[] }>> {
    const res = await fetchRoomJson<{ rooms: RoomSummary[] }>('/api/rooms?list=open', {
      method: 'GET',
    });
    if (res.reachedJson && res.data?.rooms) {
      return { ok: true, mode: 'online', status: res.status, data: res.data };
    }

    const cutoffMs = Date.now() - ROOM_CONSTANTS.OPEN_ROOM_TTL_MS;
    const rooms = Object.values(readLocalRooms())
      .filter(
        (r) =>
          r.status === 'waiting' &&
          r.visibility === 'public' &&
          new Date(r.createdAt).getTime() >= cutoffMs
      )
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, 10)
      .map((r) => {
        const host = r.slots.find((s) => s.userId === r.hostUserId) ?? r.slots[0];
        return {
          roomCode: r.roomCode,
          hostName: host?.displayName ?? 'Host',
          hostAvatarId: host?.avatarId ?? 'sultan',
          hostPoints: host?.points ?? 1000,
          playerCount: r.slots.length,
          maxPlayers: r.maxPlayers,
          maxRounds: r.maxRounds,
          chaosMode: r.chaosMode,
          createdAt: r.createdAt,
        };
      });

    return { ok: true, mode: 'offline', status: 200, data: { rooms } };
  },

  async getRoom(roomCode: string): Promise<RoomApiResult<RoomPayload>> {
    const code = normalizeRoomCode(roomCode);
    if (!isValidRoomCode(code)) {
      return { ok: false, mode: 'offline', status: 400, error: 'Invalid room code.' };
    }

    const res = await fetchRoomJson<RoomPayload>(
      `/api/rooms?code=${encodeURIComponent(code)}`,
      { method: 'GET' }
    );
    if (res.reachedJson) {
      if (res.data?.room) {
        return { ok: true, mode: 'online', status: res.status, data: res.data };
      }
      return { ok: false, mode: 'online', status: res.status, error: res.error };
    }

    const rooms = readLocalRooms();
    const room = rooms[code];
    if (!room) {
      return { ok: false, mode: 'offline', status: 404, error: 'Room not found.' };
    }
    const socialMap = readLocalSocial();
    return {
      ok: true,
      mode: 'offline',
      status: 200,
      data: { room, socialItems: socialMap[code] ?? [] },
    };
  },

  async createRoom(
    user: UserProfile,
    options: {
      maxPlayers: number;
      maxRounds: number;
      chaosMode: ChaosDeckMode;
      visibility: RoomVisibility;
    }
  ): Promise<RoomApiResult<RoomPayload>> {
    const res = await fetchRoomJson<RoomPayload>('/api/rooms', {
      method: 'POST',
      body: JSON.stringify({ action: 'create', ...options }),
    });
    if (res.reachedJson) {
      if (res.data?.room) {
        return { ok: true, mode: 'online', status: res.status, data: res.data };
      }
      return { ok: false, mode: 'online', status: res.status, error: res.error };
    }

    const rooms = readLocalRooms();
    let code = generateRoomCode();
    for (let i = 0; i < 6; i++) {
      if (!rooms[code]) break;
      code = generateRoomCode();
    }
    const nowIso = new Date().toISOString();
    const room: OnlineRoom = {
      roomCode: code,
      hostUserId: user.id,
      status: 'waiting',
      visibility: options.visibility,
      maxPlayers: Math.max(2, Math.min(6, options.maxPlayers)),
      maxRounds: options.maxRounds === 25 ? 25 : 15,
      chaosMode: options.chaosMode,
      slots: [makeSlot(user, true)],
      state: null,
      stateVersion: 1,
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    rooms[code] = room;
    writeLocalRooms(rooms);
    notifyLocalBroadcast(code);
    return { ok: true, mode: 'offline', status: 201, data: { room, socialItems: [] } };
  },

  async joinRoom(user: UserProfile, roomCode: string): Promise<RoomApiResult<RoomPayload>> {
    const code = normalizeRoomCode(roomCode);
    if (!isValidRoomCode(code)) {
      return { ok: false, mode: 'offline', status: 400, error: 'Invalid room code.' };
    }

    const res = await fetchRoomJson<RoomPayload>('/api/rooms', {
      method: 'POST',
      body: JSON.stringify({ action: 'join', roomCode: code }),
    });
    if (res.reachedJson) {
      if (res.data?.room) {
        return { ok: true, mode: 'online', status: res.status, data: res.data };
      }
      return { ok: false, mode: 'online', status: res.status, error: res.error };
    }

    const rooms = readLocalRooms();
    const room = rooms[code];
    if (!room) {
      return { ok: false, mode: 'offline', status: 404, error: 'Room not found.' };
    }
    const socialItems = readLocalSocial()[code] ?? [];
    if (room.slots.some((s) => s.userId === user.id)) {
      return { ok: true, mode: 'offline', status: 200, data: { room, socialItems } };
    }
    if (room.status !== 'waiting') {
      return { ok: false, mode: 'offline', status: 409, error: 'Match already started.' };
    }
    if (room.slots.length >= room.maxPlayers) {
      return { ok: false, mode: 'offline', status: 409, error: 'Room is full.' };
    }

    const updated: OnlineRoom = {
      ...room,
      slots: [...room.slots, makeSlot(user, false)],
      stateVersion: room.stateVersion + 1,
      updatedAt: new Date().toISOString(),
    };
    rooms[code] = updated;
    writeLocalRooms(rooms);
    notifyLocalBroadcast(code);
    return { ok: true, mode: 'offline', status: 200, data: { room: updated, socialItems } };
  },

  async addBot(roomCode: string): Promise<RoomApiResult<RoomPayload>> {
    const code = normalizeRoomCode(roomCode);
    const res = await fetchRoomJson<RoomPayload>('/api/rooms', {
      method: 'POST',
      body: JSON.stringify({ action: 'add_bot', roomCode: code }),
    });
    if (res.reachedJson) {
      if (res.data?.room) {
        return { ok: true, mode: 'online', status: res.status, data: res.data };
      }
      return { ok: false, mode: 'online', status: res.status, error: res.error };
    }

    const rooms = readLocalRooms();
    const room = rooms[code];
    if (!room) return { ok: false, mode: 'offline', status: 404, error: 'Room not found.' };
    if (room.slots.length >= room.maxPlayers) {
      return { ok: false, mode: 'offline', status: 409, error: 'Room is full.' };
    }
    const used = new Set(room.slots.map((s) => s.displayName));
    const pick =
      BOT_POOL.find((b) => !used.has(b.name)) ??
      BOT_POOL[room.slots.length % BOT_POOL.length];
    const botSlot: RoomSlot = {
      userId: `bot_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
      displayName: used.has(pick.name) ? `${pick.name} ${room.slots.length + 1}` : pick.name,
      avatarId: pick.avatarId,
      points: 1000,
      isBot: true,
      isHost: false,
      joinedAt: Date.now(),
    };
    const updated: OnlineRoom = {
      ...room,
      slots: [...room.slots, botSlot],
      stateVersion: room.stateVersion + 1,
      updatedAt: new Date().toISOString(),
    };
    rooms[code] = updated;
    writeLocalRooms(rooms);
    notifyLocalBroadcast(code);
    return {
      ok: true,
      mode: 'offline',
      status: 200,
      data: { room: updated, socialItems: readLocalSocial()[code] ?? [] },
    };
  },

  async removeBot(roomCode: string, botUserId: string): Promise<RoomApiResult<RoomPayload>> {
    const code = normalizeRoomCode(roomCode);
    const res = await fetchRoomJson<RoomPayload>('/api/rooms', {
      method: 'POST',
      body: JSON.stringify({ action: 'remove_bot', roomCode: code, botUserId }),
    });
    if (res.reachedJson) {
      if (res.data?.room) {
        return { ok: true, mode: 'online', status: res.status, data: res.data };
      }
      return { ok: false, mode: 'online', status: res.status, error: res.error };
    }

    const rooms = readLocalRooms();
    const room = rooms[code];
    if (!room) return { ok: false, mode: 'offline', status: 404, error: 'Room not found.' };
    const updated: OnlineRoom = {
      ...room,
      slots: room.slots.filter((s) => !(s.isBot && s.userId === botUserId)),
      stateVersion: room.stateVersion + 1,
      updatedAt: new Date().toISOString(),
    };
    rooms[code] = updated;
    writeLocalRooms(rooms);
    notifyLocalBroadcast(code);
    return {
      ok: true,
      mode: 'offline',
      status: 200,
      data: { room: updated, socialItems: readLocalSocial()[code] ?? [] },
    };
  },

  async startMatch(roomCode: string): Promise<RoomApiResult<RoomPayload>> {
    const code = normalizeRoomCode(roomCode);
    const res = await fetchRoomJson<RoomPayload>('/api/rooms', {
      method: 'POST',
      body: JSON.stringify({ action: 'start', roomCode: code }),
    });
    if (res.reachedJson) {
      if (res.data?.room) {
        return { ok: true, mode: 'online', status: res.status, data: res.data };
      }
      return { ok: false, mode: 'online', status: res.status, error: res.error };
    }

    const rooms = readLocalRooms();
    const room = rooms[code];
    if (!room) return { ok: false, mode: 'offline', status: 404, error: 'Room not found.' };
    if (room.slots.length < 2) {
      return { ok: false, mode: 'offline', status: 400, error: 'Need at least 2 players.' };
    }
    const updated: OnlineRoom = {
      ...room,
      status: 'playing',
      state: buildInitialOnlineState(room.slots, room.maxRounds, room.chaosMode, Date.now()),
      stateVersion: room.stateVersion + 1,
      updatedAt: new Date().toISOString(),
    };
    rooms[code] = updated;
    writeLocalRooms(rooms);
    notifyLocalBroadcast(code);
    return {
      ok: true,
      mode: 'offline',
      status: 200,
      data: { room: updated, socialItems: readLocalSocial()[code] ?? [] },
    };
  },

  async syncState(
    roomCode: string,
    state: OnlineGameState,
    expectedVersion: number,
    localUser?: UserProfile | null
  ): Promise<RoomApiResult<RoomPayload>> {
    const code = normalizeRoomCode(roomCode);
    const res = await fetchRoomJson<RoomPayload>('/api/rooms', {
      method: 'POST',
      body: JSON.stringify({
        action: 'sync_state',
        roomCode: code,
        state,
        expectedVersion,
      }),
    });
    if (res.reachedJson) {
      if (res.status === 200 && res.data?.room) {
        return { ok: true, mode: 'online', status: 200, data: res.data };
      }
      return {
        ok: false,
        mode: 'online',
        status: res.status,
        data: res.data,
        error: res.error,
      };
    }

    const rooms = readLocalRooms();
    const room = rooms[code];
    if (!room) return { ok: false, mode: 'offline', status: 404, error: 'Room not found.' };
    if (room.stateVersion !== expectedVersion) {
      return {
        ok: false,
        mode: 'offline',
        status: 409,
        data: { room, socialItems: readLocalSocial()[code] ?? [] },
        error: 'State conflict.',
      };
    }
    const nextStatus = state.winnerId !== null ? 'finished' : 'playing';
    const updated: OnlineRoom = {
      ...room,
      status: nextStatus,
      state,
      stateVersion: room.stateVersion + 1,
      updatedAt: new Date().toISOString(),
    };
    rooms[code] = updated;
    writeLocalRooms(rooms);

    // Offline local stats recording once per match finish
    if (nextStatus === 'finished' && localUser) {
      const statKey = `${code}_v${updated.stateVersion}_${state.winnerId}`;
      const recorded = readLocalRecordedSet();
      if (!recorded.has(code)) {
        recorded.add(code);
        writeLocalRecordedSet(recorded);
        const rankings = computeRankings(state.players, state.properties);
        const myRankIdx = rankings.findIndex((r) => r.player.userId === localUser.id);
        if (myRankIdx !== -1) {
          const me = rankings[myRankIdx].player;
          const token = getStoredToken() ?? 'offline';
          void apiClient.recordMatch(token, localUser, {
            won: state.winnerId === me.id,
            points_delta: calculateMatchPointDelta(myRankIdx + 1),
            landmarks_built: me.stats.landmarksBuilt,
            takeovers_done: me.stats.takeoversDone,
          });
        }
      }
      void statKey;
    }

    notifyLocalBroadcast(code);
    return {
      ok: true,
      mode: 'offline',
      status: 200,
      data: { room: updated, socialItems: readLocalSocial()[code] ?? [] },
    };
  },

  async sendSocial(
    roomCode: string,
    payload: {
      senderUserId: string;
      senderSlotId: number;
      senderName: string;
      senderAvatar: string;
      senderColor: string;
      kind: OnlineSocialItem['kind'];
      content: string;
      targetSlotId?: number;
      audioData?: string;
      durationMs?: number;
    }
  ): Promise<RoomApiResult<{ socialItems: OnlineSocialItem[]; id: string }>> {
    const code = normalizeRoomCode(roomCode);
    const res = await fetchRoomJson<{ socialItems: OnlineSocialItem[]; id: string }>(
      '/api/rooms',
      {
        method: 'POST',
        body: JSON.stringify({ action: 'send_social', roomCode: code, ...payload }),
      }
    );
    if (res.reachedJson) {
      if (res.data) {
        return { ok: true, mode: 'online', status: res.status, data: res.data };
      }
      return { ok: false, mode: 'online', status: res.status, error: res.error };
    }

    const socialMap = readLocalSocial();
    const list = socialMap[code] ?? [];
    const id = `soc_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
    const nextItem: OnlineSocialItem = {
      id,
      roomCode: code,
      senderUserId: payload.senderUserId,
      senderSlotId: payload.senderSlotId,
      senderName: payload.senderName,
      senderAvatar: payload.senderAvatar,
      senderColor: payload.senderColor,
      kind: payload.kind,
      content: payload.content,
      targetSlotId: payload.targetSlotId,
      audioData: payload.audioData,
      durationMs: payload.durationMs,
      createdAt: Date.now(),
    };
    const nextList = [...list, nextItem];
    // Prune max 15 voice + max 45 total locally too
    let voiceCount = 0;
    const prunedRev: OnlineSocialItem[] = [];
    for (let i = nextList.length - 1; i >= 0; i--) {
      const item = nextList[i];
      if (item.kind === 'voice') {
        if (voiceCount >= ROOM_CONSTANTS.MAX_VOICE_ITEMS) continue;
        voiceCount++;
      }
      prunedRev.push(item);
      if (prunedRev.length >= ROOM_CONSTANTS.MAX_SOCIAL_ITEMS) break;
    }
    const finalItems = prunedRev.reverse();
    socialMap[code] = finalItems;
    writeLocalSocial(socialMap);
    notifyLocalBroadcast(code);
    return { ok: true, mode: 'offline', status: 201, data: { socialItems: finalItems, id } };
  },

  async proposeTrade(roomCode: string, offer: TradeOffer): Promise<RoomApiResult<RoomPayload>> {
    const code = normalizeRoomCode(roomCode);
    const res = await fetchRoomJson<RoomPayload>('/api/rooms', {
      method: 'POST',
      body: JSON.stringify({ action: 'propose_trade', roomCode: code, offer }),
    });
    if (res.reachedJson) {
      if (res.data?.room) {
        return { ok: true, mode: 'online', status: res.status, data: res.data };
      }
      return { ok: false, mode: 'online', status: res.status, error: res.error };
    }

    const rooms = readLocalRooms();
    const room = rooms[code];
    if (!room || !room.state) {
      return { ok: false, mode: 'offline', status: 404, error: 'Room not found.' };
    }
    const updated: OnlineRoom = {
      ...room,
      state: { ...room.state, pendingTrade: offer },
      stateVersion: room.stateVersion + 1,
      updatedAt: new Date().toISOString(),
    };
    rooms[code] = updated;
    writeLocalRooms(rooms);
    notifyLocalBroadcast(code);
    return {
      ok: true,
      mode: 'offline',
      status: 200,
      data: { room: updated, socialItems: readLocalSocial()[code] ?? [] },
    };
  },

  async respondTrade(roomCode: string, accept: boolean): Promise<RoomApiResult<RoomPayload>> {
    const code = normalizeRoomCode(roomCode);
    const res = await fetchRoomJson<RoomPayload>('/api/rooms', {
      method: 'POST',
      body: JSON.stringify({ action: 'respond_trade', roomCode: code, accept }),
    });
    if (res.reachedJson) {
      if (res.data?.room) {
        return { ok: true, mode: 'online', status: res.status, data: res.data };
      }
      return { ok: false, mode: 'online', status: res.status, error: res.error };
    }

    const rooms = readLocalRooms();
    const room = rooms[code];
    if (!room || !room.state) {
      return { ok: false, mode: 'offline', status: 404, error: 'Room not found.' };
    }
    const trade = room.state.pendingTrade;
    if (!trade) {
      return {
        ok: true,
        mode: 'offline',
        status: 200,
        data: { room, socialItems: readLocalSocial()[code] ?? [] },
      };
    }

    const nextPlayers = room.state.players.map((p) => ({ ...p, stats: { ...p.stats } }));
    const nextProperties = { ...room.state.properties };
    const fromP = nextPlayers.find((p) => p.id === trade.fromPlayerId);
    const toP = nextPlayers.find((p) => p.id === trade.toPlayerId);
    let acceptedApplied = false;
    if (accept && fromP && toP) {
      if (
        fromP.cash >= trade.offerCash &&
        toP.cash >= trade.requestCash &&
        trade.offerPropertyIds.every(
          (i) => nextProperties[i]?.ownerId === fromP.id && nextProperties[i]?.level < 4
        ) &&
        trade.requestPropertyIds.every(
          (i) => nextProperties[i]?.ownerId === toP.id && nextProperties[i]?.level < 4
        )
      ) {
        fromP.cash = fromP.cash - trade.offerCash + trade.requestCash;
        toP.cash = toP.cash - trade.requestCash + trade.offerCash;
        for (const i of trade.offerPropertyIds) {
          nextProperties[i] = { ...nextProperties[i], ownerId: toP.id };
        }
        for (const i of trade.requestPropertyIds) {
          nextProperties[i] = { ...nextProperties[i], ownerId: fromP.id };
        }
        acceptedApplied = true;
      }
    }

    const nextState: OnlineGameState = {
      ...room.state,
      players: nextPlayers,
      properties: nextProperties,
      pendingTrade: null,
      lastAction: {
        actionId: `tr_${Date.now().toString(36)}`,
        type: 'trade_accept',
        actorId: trade.toPlayerId,
        amount: acceptedApplied ? 1 : 0,
        floatingDeltas: acceptedApplied
          ? [
              { playerId: trade.fromPlayerId, delta: trade.requestCash - trade.offerCash },
              { playerId: trade.toPlayerId, delta: trade.offerCash - trade.requestCash },
            ]
          : undefined,
        createdAt: Date.now(),
      },
    };
    const updated: OnlineRoom = {
      ...room,
      state: nextState,
      stateVersion: room.stateVersion + 1,
      updatedAt: new Date().toISOString(),
    };
    rooms[code] = updated;
    writeLocalRooms(rooms);
    notifyLocalBroadcast(code);
    return {
      ok: true,
      mode: 'offline',
      status: 200,
      data: { room: updated, socialItems: readLocalSocial()[code] ?? [] },
    };
  },

  async rematch(roomCode: string): Promise<RoomApiResult<RoomPayload>> {
    const code = normalizeRoomCode(roomCode);
    const res = await fetchRoomJson<RoomPayload>('/api/rooms', {
      method: 'POST',
      body: JSON.stringify({ action: 'rematch', roomCode: code }),
    });
    if (res.reachedJson) {
      if (res.data?.room) {
        return { ok: true, mode: 'online', status: res.status, data: res.data };
      }
      return { ok: false, mode: 'online', status: res.status, error: res.error };
    }

    const rooms = readLocalRooms();
    const room = rooms[code];
    if (!room) return { ok: false, mode: 'offline', status: 404, error: 'Room not found.' };
    const nextState = buildInitialOnlineState(room.slots, room.maxRounds, room.chaosMode, Date.now());
    nextState.lastAction = {
      actionId: `rm_${Date.now().toString(36)}`,
      type: 'rematch',
      actorId: 0,
      createdAt: Date.now(),
    };
    const recorded = readLocalRecordedSet();
    recorded.delete(code);
    writeLocalRecordedSet(recorded);

    const updated: OnlineRoom = {
      ...room,
      status: 'playing',
      state: nextState,
      stateVersion: room.stateVersion + 1,
      updatedAt: new Date().toISOString(),
    };
    rooms[code] = updated;
    writeLocalRooms(rooms);
    notifyLocalBroadcast(code);
    return {
      ok: true,
      mode: 'offline',
      status: 200,
      data: { room: updated, socialItems: readLocalSocial()[code] ?? [] },
    };
  },

  async leaveRoom(roomCode: string, userId: string): Promise<void> {
    const code = normalizeRoomCode(roomCode);
    const res = await fetchRoomJson('/api/rooms', {
      method: 'POST',
      body: JSON.stringify({ action: 'leave', roomCode: code }),
    });
    if (res.reachedJson) return;

    const rooms = readLocalRooms();
    const room = rooms[code];
    if (!room) return;
    if (room.status === 'waiting') {
      if (room.hostUserId === userId) {
        delete rooms[code];
      } else {
        rooms[code] = {
          ...room,
          slots: room.slots.filter((s) => s.userId !== userId),
          stateVersion: room.stateVersion + 1,
          updatedAt: new Date().toISOString(),
        };
      }
      writeLocalRooms(rooms);
      notifyLocalBroadcast(code);
      return;
    }

    if (room.state) {
      const nextPlayers = room.state.players.map((p) =>
        p.userId === userId ? { ...p, isBot: true } : p
      );
      const nextHost =
        room.hostUserId === userId
          ? room.slots.find((s) => !s.isBot && s.userId !== userId)?.userId ?? room.hostUserId
          : room.hostUserId;
      rooms[code] = {
        ...room,
        hostUserId: nextHost,
        slots: room.slots.map((s) =>
          s.userId === userId ? { ...s, isBot: true, isHost: false } : { ...s, isHost: s.userId === nextHost }
        ),
        state: { ...room.state, players: nextPlayers },
        stateVersion: room.stateVersion + 1,
        updatedAt: new Date().toISOString(),
      };
      writeLocalRooms(rooms);
      notifyLocalBroadcast(code);
    }
  },

  async cancelRoom(roomCode: string): Promise<void> {
    const code = normalizeRoomCode(roomCode);
    const res = await fetchRoomJson('/api/rooms', {
      method: 'POST',
      body: JSON.stringify({ action: 'cancel', roomCode: code }),
    });
    if (res.reachedJson) return;

    const rooms = readLocalRooms();
    delete rooms[code];
    writeLocalRooms(rooms);
    const socialMap = readLocalSocial();
    delete socialMap[code];
    writeLocalSocial(socialMap);
    notifyLocalBroadcast(code);
  },
};
