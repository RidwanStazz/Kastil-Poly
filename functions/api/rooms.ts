import {
  D1Database,
  ensureBaseTables,
  getAuthUser,
  jsonResponse,
  PagesFunction,
  PublicUser,
} from './_db';
import type { ChaosDeckMode } from '../../src/data/chaosCards';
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
  RoomStatus,
  RoomSummary,
  RoomVisibility,
} from '../../src/game/onlineRoom';
import { computeRankings } from '../../src/game/rules';
import { calculateMatchPointDelta, MIN_TYCOON_POINTS } from '../../src/utils/rankTier';

interface RoomRow {
  room_code: string;
  host_user_id: string;
  status: string;
  visibility: string;
  max_players: number;
  max_rounds: number;
  chaos_mode: string;
  slots_json: string;
  state_json: string | null;
  state_version: number;
  stats_recorded: number;
  created_at: string;
  updated_at: string;
}

interface SocialRow {
  id: string;
  room_code: string;
  sender_user_id: string;
  sender_slot_id: number;
  sender_name: string;
  sender_avatar: string;
  sender_color: string;
  kind: string;
  content: string;
  target_slot_id: number | null;
  audio_data: string | null;
  duration_ms: number | null;
  created_at: number;
}

const BOT_POOL: Array<{ name: string; avatarId: string }> = [
  { name: 'Bot Rubah', avatarId: 'fox' },
  { name: 'Bot Cyborg', avatarId: 'cyborg' },
  { name: 'Bot Singa', avatarId: 'lion' },
  { name: 'Bot Penyihir', avatarId: 'wizard' },
  { name: 'Bot Naga', avatarId: 'dragon' },
];

let roomTablesReady = false;

async function ensureRoomTables(db: D1Database): Promise<void> {
  await ensureBaseTables(db);
  if (roomTablesReady) return;

  await db
    .prepare(
      `CREATE TABLE IF NOT EXISTS poly_rooms (
        room_code TEXT PRIMARY KEY,
        host_user_id TEXT NOT NULL,
        status TEXT NOT NULL,
        visibility TEXT NOT NULL,
        max_players INTEGER NOT NULL,
        max_rounds INTEGER NOT NULL,
        chaos_mode TEXT NOT NULL,
        slots_json TEXT NOT NULL,
        state_json TEXT,
        state_version INTEGER NOT NULL DEFAULT 1,
        stats_recorded INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      )`
    )
    .run();

  await db
    .prepare(
      `CREATE INDEX IF NOT EXISTS idx_poly_rooms_open
       ON poly_rooms(status, visibility, created_at)`
    )
    .run();

  await db
    .prepare(
      `CREATE TABLE IF NOT EXISTS poly_room_social (
        id TEXT PRIMARY KEY,
        room_code TEXT NOT NULL,
        sender_user_id TEXT NOT NULL,
        sender_slot_id INTEGER NOT NULL,
        sender_name TEXT NOT NULL,
        sender_avatar TEXT NOT NULL,
        sender_color TEXT NOT NULL,
        kind TEXT NOT NULL,
        content TEXT NOT NULL,
        target_slot_id INTEGER,
        audio_data TEXT,
        duration_ms INTEGER,
        created_at INTEGER NOT NULL
      )`
    )
    .run();

  await db
    .prepare(
      `CREATE INDEX IF NOT EXISTS idx_poly_room_social_room
       ON poly_room_social(room_code, created_at)`
    )
    .run();

  roomTablesReady = true;
}

function safeParseJson<T>(raw: string | null, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function rowToRoom(row: RoomRow): OnlineRoom {
  const slots = safeParseJson<RoomSlot[]>(row.slots_json, []);
  const state = safeParseJson<OnlineGameState | null>(row.state_json, null);
  return {
    roomCode: row.room_code,
    hostUserId: row.host_user_id,
    status: (row.status as RoomStatus) || 'waiting',
    visibility: (row.visibility as RoomVisibility) || 'public',
    maxPlayers: Number(row.max_players ?? 4),
    maxRounds: Number(row.max_rounds ?? 15),
    chaosMode: (row.chaos_mode as ChaosDeckMode) || 'full',
    slots,
    state,
    stateVersion: Number(row.state_version ?? 1),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function rowToSocial(row: SocialRow): OnlineSocialItem {
  return {
    id: row.id,
    roomCode: row.room_code,
    senderUserId: row.sender_user_id,
    senderSlotId: Number(row.sender_slot_id ?? 0),
    senderName: row.sender_name,
    senderAvatar: row.sender_avatar,
    senderColor: row.sender_color,
    kind: (row.kind as OnlineSocialItem['kind']) || 'text',
    content: row.content,
    targetSlotId: row.target_slot_id !== null ? Number(row.target_slot_id) : undefined,
    audioData: row.audio_data ?? undefined,
    durationMs: row.duration_ms !== null ? Number(row.duration_ms) : undefined,
    createdAt: Number(row.created_at),
  };
}

async function fetchSocialForRoom(db: D1Database, roomCode: string): Promise<OnlineSocialItem[]> {
  const res = await db
    .prepare(
      `SELECT id, room_code, sender_user_id, sender_slot_id, sender_name, sender_avatar,
              sender_color, kind, content, target_slot_id, audio_data, duration_ms, created_at
       FROM poly_room_social
       WHERE room_code = ?
       ORDER BY created_at ASC
       LIMIT ?`
    )
    .bind(roomCode, ROOM_CONSTANTS.MAX_SOCIAL_ITEMS)
    .all<SocialRow>();

  return (res.results ?? []).map(rowToSocial);
}

async function fetchRoomByCode(db: D1Database, roomCode: string): Promise<RoomRow | null> {
  return db
    .prepare(
      `SELECT room_code, host_user_id, status, visibility, max_players, max_rounds,
              chaos_mode, slots_json, state_json, state_version, stats_recorded,
              created_at, updated_at
       FROM poly_rooms
       WHERE room_code = ?
       LIMIT 1`
    )
    .bind(roomCode)
    .first<RoomRow>();
}

function makeSlotFromUser(user: PublicUser, isHost: boolean): RoomSlot {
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

async function recordFinishedRoomStats(
  db: D1Database,
  roomCode: string,
  state: OnlineGameState
): Promise<void> {
  if (state.winnerId === null) return;
  const lockRes = await db
    .prepare(
      `UPDATE poly_rooms
       SET stats_recorded = 1
       WHERE room_code = ? AND stats_recorded = 0`
    )
    .bind(roomCode)
    .run();

  if ((lockRes.meta?.changes ?? 0) !== 1) return;

  const rankings = computeRankings(state.players, state.properties);
  const nowIso = new Date().toISOString();

  for (let idx = 0; idx < rankings.length; idx++) {
    const entry = rankings[idx];
    const p = entry.player;
    if (p.isBot || !p.userId) continue;

    const rank = idx + 1;
    const isWinner = state.winnerId === p.id;
    const delta = calculateMatchPointDelta(rank);
    const landmarks = Math.max(0, Math.min(28, Number(p.stats?.landmarksBuilt ?? 0)));
    const takeovers = Math.max(0, Math.min(100, Number(p.stats?.takeoversDone ?? 0)));

    await db
      .prepare(
        `UPDATE users
         SET matches = matches + 1,
             wins = wins + ?,
             landmarks_built = landmarks_built + ?,
             takeovers_done = takeovers_done + ?,
             points = MAX(?, points + ?),
             updated_at = ?
         WHERE id = ?`
      )
      .bind(
        isWinner ? 1 : 0,
        landmarks,
        takeovers,
        MIN_TYCOON_POINTS,
        delta,
        nowIso,
        p.userId
      )
      .run();
  }
}

export const onRequestGet: PagesFunction = async ({ request, env }) => {
  try {
    await ensureRoomTables(env.DB);
    const url = new URL(request.url);
    const listType = url.searchParams.get('list');

    if (listType === 'open') {
      const cutoffIso = new Date(Date.now() - ROOM_CONSTANTS.OPEN_ROOM_TTL_MS).toISOString();
      const res = await env.DB.prepare(
        `SELECT room_code, host_user_id, status, visibility, max_players, max_rounds,
                chaos_mode, slots_json, state_json, state_version, stats_recorded,
                created_at, updated_at
         FROM poly_rooms
         WHERE status = 'waiting' AND visibility = 'public' AND created_at >= ?
         ORDER BY created_at DESC
         LIMIT 10`
      )
        .bind(cutoffIso)
        .all<RoomRow>();

      const rooms: RoomSummary[] = (res.results ?? []).map((row) => {
        const room = rowToRoom(row);
        const hostSlot =
          room.slots.find((s) => s.userId === room.hostUserId) ?? room.slots[0];
        return {
          roomCode: room.roomCode,
          hostName: hostSlot?.displayName ?? 'Host',
          hostAvatarId: hostSlot?.avatarId ?? 'sultan',
          hostPoints: hostSlot?.points ?? 1000,
          playerCount: room.slots.length,
          maxPlayers: room.maxPlayers,
          maxRounds: room.maxRounds,
          chaosMode: room.chaosMode,
          createdAt: room.createdAt,
        };
      });
      return jsonResponse({ rooms });
    }

    const code = normalizeRoomCode(url.searchParams.get('code') ?? '');
    if (!isValidRoomCode(code)) {
      return jsonResponse({ error: 'Invalid room code.' }, 400);
    }

    const row = await fetchRoomByCode(env.DB, code);
    if (!row) {
      return jsonResponse({ error: 'Room not found.' }, 404);
    }
    const socialItems = await fetchSocialForRoom(env.DB, code);
    return jsonResponse({ room: rowToRoom(row), socialItems });
  } catch (err) {
    console.error('GET /api/rooms error:', err);
    return jsonResponse({ error: 'Failed to load room data.' }, 500);
  }
};

export const onRequestPost: PagesFunction = async ({ request, env }) => {
  try {
    await ensureRoomTables(env.DB);
    const auth = await getAuthUser(request, env);
    if (!auth) {
      return jsonResponse({ error: 'Unauthorized.' }, 401);
    }

    const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
    const action = typeof body.action === 'string' ? body.action : '';
    const nowIso = new Date().toISOString();

    if (action === 'create') {
      const maxPlayers = Math.max(
        ROOM_CONSTANTS.MIN_PLAYERS,
        Math.min(ROOM_CONSTANTS.MAX_PLAYERS, Number(body.maxPlayers ?? 4) || 4)
      );
      const maxRounds = Number(body.maxRounds) === 25 ? 25 : 15;
      const chaosMode: ChaosDeckMode = body.chaosMode === 'chill' ? 'chill' : 'full';
      const visibility: RoomVisibility =
        body.visibility === 'private' ? 'private' : 'public';

      let roomCode = generateRoomCode();
      for (let attempt = 0; attempt < 6; attempt++) {
        const existing = await fetchRoomByCode(env.DB, roomCode);
        if (!existing) break;
        roomCode = generateRoomCode();
      }

      const slots: RoomSlot[] = [makeSlotFromUser(auth.user, true)];

      await env.DB.prepare(
        `INSERT INTO poly_rooms (
           room_code, host_user_id, status, visibility, max_players, max_rounds,
           chaos_mode, slots_json, state_json, state_version, stats_recorded,
           created_at, updated_at
         ) VALUES (?, ?, 'waiting', ?, ?, ?, ?, ?, NULL, 1, 0, ?, ?)`
      )
        .bind(
          roomCode,
          auth.user.id,
          visibility,
          maxPlayers,
          maxRounds,
          chaosMode,
          JSON.stringify(slots),
          nowIso,
          nowIso
        )
        .run();

      const created = await fetchRoomByCode(env.DB, roomCode);
      if (!created) {
        return jsonResponse({ error: 'Failed to create room.' }, 500);
      }
      return jsonResponse({ room: rowToRoom(created), socialItems: [] }, 201);
    }

    const code = normalizeRoomCode(String(body.roomCode ?? body.code ?? ''));
    if (!isValidRoomCode(code)) {
      return jsonResponse({ error: 'Invalid room code.' }, 400);
    }

    const row = await fetchRoomByCode(env.DB, code);
    if (!row) {
      return jsonResponse({ error: 'Room not found.' }, 404);
    }
    const room = rowToRoom(row);

    if (action === 'join') {
      const existingIdx = room.slots.findIndex((s) => s.userId === auth.user.id);
      if (existingIdx !== -1) {
        const socialItems = await fetchSocialForRoom(env.DB, code);
        return jsonResponse({ room, socialItems });
      }
      if (room.status !== 'waiting') {
        return jsonResponse({ error: 'Match already started.' }, 409);
      }
      if (room.slots.length >= room.maxPlayers) {
        return jsonResponse({ error: 'Room is full.' }, 409);
      }

      const nextSlots = [...room.slots, makeSlotFromUser(auth.user, false)];
      await env.DB.prepare(
        `UPDATE poly_rooms
         SET slots_json = ?, state_version = state_version + 1, updated_at = ?
         WHERE room_code = ?`
      )
        .bind(JSON.stringify(nextSlots), nowIso, code)
        .run();

      const updated = await fetchRoomByCode(env.DB, code);
      const socialItems = await fetchSocialForRoom(env.DB, code);
      return jsonResponse({ room: updated ? rowToRoom(updated) : room, socialItems });
    }

    if (action === 'add_bot') {
      if (room.hostUserId !== auth.user.id) {
        return jsonResponse({ error: 'Only host can add bots.' }, 403);
      }
      if (room.status !== 'waiting') {
        return jsonResponse({ error: 'Cannot add bot after start.' }, 409);
      }
      if (room.slots.length >= room.maxPlayers) {
        return jsonResponse({ error: 'Room is full.' }, 409);
      }

      const usedNames = new Set(room.slots.map((s) => s.displayName));
      const candidate =
        BOT_POOL.find((b) => !usedNames.has(b.name)) ??
        BOT_POOL[room.slots.length % BOT_POOL.length];

      const botSlot: RoomSlot = {
        userId: `bot_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
        displayName: usedNames.has(candidate.name)
          ? `${candidate.name} ${room.slots.length + 1}`
          : candidate.name,
        avatarId: candidate.avatarId,
        points: 1000,
        isBot: true,
        isHost: false,
        joinedAt: Date.now(),
      };

      const nextSlots = [...room.slots, botSlot];
      await env.DB.prepare(
        `UPDATE poly_rooms
         SET slots_json = ?, state_version = state_version + 1, updated_at = ?
         WHERE room_code = ?`
      )
        .bind(JSON.stringify(nextSlots), nowIso, code)
        .run();

      const updated = await fetchRoomByCode(env.DB, code);
      const socialItems = await fetchSocialForRoom(env.DB, code);
      return jsonResponse({ room: updated ? rowToRoom(updated) : room, socialItems });
    }

    if (action === 'remove_bot') {
      if (room.hostUserId !== auth.user.id) {
        return jsonResponse({ error: 'Only host can remove bots.' }, 403);
      }
      if (room.status !== 'waiting') {
        return jsonResponse({ error: 'Cannot remove bot after start.' }, 409);
      }
      const targetBotId = typeof body.botUserId === 'string' ? body.botUserId : '';
      let nextSlots: RoomSlot[];
      if (targetBotId) {
        nextSlots = room.slots.filter((s) => !(s.isBot && s.userId === targetBotId));
      } else {
        const lastBotIdx = [...room.slots].reverse().findIndex((s) => s.isBot);
        if (lastBotIdx === -1) {
          nextSlots = room.slots;
        } else {
          const realIdx = room.slots.length - 1 - lastBotIdx;
          nextSlots = room.slots.filter((_, i) => i !== realIdx);
        }
      }

      await env.DB.prepare(
        `UPDATE poly_rooms
         SET slots_json = ?, state_version = state_version + 1, updated_at = ?
         WHERE room_code = ?`
      )
        .bind(JSON.stringify(nextSlots), nowIso, code)
        .run();

      const updated = await fetchRoomByCode(env.DB, code);
      const socialItems = await fetchSocialForRoom(env.DB, code);
      return jsonResponse({ room: updated ? rowToRoom(updated) : room, socialItems });
    }

    if (action === 'start') {
      if (room.hostUserId !== auth.user.id) {
        return jsonResponse({ error: 'Only host can start.' }, 403);
      }
      if (room.status !== 'waiting') {
        const socialItems = await fetchSocialForRoom(env.DB, code);
        return jsonResponse({ room, socialItems });
      }
      if (room.slots.length < ROOM_CONSTANTS.MIN_PLAYERS) {
        return jsonResponse({ error: 'Need at least 2 players to start.' }, 400);
      }

      const initialState = buildInitialOnlineState(
        room.slots,
        room.maxRounds,
        room.chaosMode,
        Date.now()
      );

      await env.DB.prepare(
        `UPDATE poly_rooms
         SET status = 'playing', state_json = ?, state_version = state_version + 1,
             stats_recorded = 0, updated_at = ?
         WHERE room_code = ?`
      )
        .bind(JSON.stringify(initialState), nowIso, code)
        .run();

      const updated = await fetchRoomByCode(env.DB, code);
      const socialItems = await fetchSocialForRoom(env.DB, code);
      return jsonResponse({ room: updated ? rowToRoom(updated) : room, socialItems });
    }

    const isMember = room.slots.some((s) => s.userId === auth.user.id);
    if (!isMember) {
      return jsonResponse({ error: 'You are not in this room.' }, 403);
    }

    if (action === 'sync_state') {
      const nextState = body.state as OnlineGameState | undefined;
      if (!nextState || !Array.isArray(nextState.players)) {
        return jsonResponse({ error: 'Invalid game state.' }, 400);
      }
      const expectedVersion = Number(body.expectedVersion ?? 0);
      const nextStatus: RoomStatus =
        nextState.winnerId !== null ? 'finished' : 'playing';

      const updateRes = await env.DB.prepare(
        `UPDATE poly_rooms
         SET status = ?, state_json = ?, state_version = state_version + 1, updated_at = ?
         WHERE room_code = ? AND state_version = ?`
      )
        .bind(nextStatus, JSON.stringify(nextState), nowIso, code, expectedVersion)
        .run();

      if ((updateRes.meta?.changes ?? 0) !== 1) {
        const latest = await fetchRoomByCode(env.DB, code);
        const socialItems = await fetchSocialForRoom(env.DB, code);
        return jsonResponse(
          {
            error: 'State conflict.',
            room: latest ? rowToRoom(latest) : room,
            socialItems,
          },
          409
        );
      }

      if (nextStatus === 'finished') {
        await recordFinishedRoomStats(env.DB, code, nextState);
      }

      const updated = await fetchRoomByCode(env.DB, code);
      const socialItems = await fetchSocialForRoom(env.DB, code);
      return jsonResponse({ room: updated ? rowToRoom(updated) : room, socialItems });
    }

    if (action === 'send_social') {
      const kindRaw = String(body.kind ?? 'text');
      const allowedKinds = new Set(['text', 'quick', 'emote', 'throw', 'voice']);
      const kind = (allowedKinds.has(kindRaw) ? kindRaw : 'text') as OnlineSocialItem['kind'];

      const rawContent = typeof body.content === 'string' ? body.content : '';
      const content = rawContent.replace(/\s+/g, ' ').trim().slice(0, 150);
      const audioData =
        typeof body.audioData === 'string' ? body.audioData : undefined;
      if (audioData && audioData.length > ROOM_CONSTANTS.MAX_AUDIO_CHARS) {
        return jsonResponse({ error: 'Voice clip exceeds size limit.' }, 400);
      }
      if (!content && !audioData) {
        return jsonResponse({ error: 'Message cannot be empty.' }, 400);
      }

      const slotIdx = room.slots.findIndex((s) => s.userId === auth.user.id);
      const senderSlot = room.slots[slotIdx];
      const senderSlotId =
        typeof body.senderSlotId === 'number' ? body.senderSlotId : Math.max(0, slotIdx);
      const senderColor =
        typeof body.senderColor === 'string' && body.senderColor.startsWith('#')
          ? body.senderColor.slice(0, 16)
          : '#f59e0b';
      const targetSlotId =
        typeof body.targetSlotId === 'number' ? body.targetSlotId : null;
      const durationMs =
        typeof body.durationMs === 'number'
          ? Math.max(0, Math.min(15000, Math.round(body.durationMs)))
          : null;

      const msgId = `soc_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
      const createdAt = Date.now();

      await env.DB.prepare(
        `INSERT INTO poly_room_social (
           id, room_code, sender_user_id, sender_slot_id, sender_name, sender_avatar,
           sender_color, kind, content, target_slot_id, audio_data, duration_ms, created_at
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
        .bind(
          msgId,
          code,
          auth.user.id,
          senderSlotId,
          senderSlot?.displayName ?? auth.user.display_name,
          typeof body.senderAvatar === 'string' ? body.senderAvatar.slice(0, 8) : '👑',
          senderColor,
          kind,
          content || '🎙️',
          targetSlotId,
          audioData ?? null,
          durationMs,
          createdAt
        )
        .run();

      if (kind === 'voice') {
        await env.DB.prepare(
          `DELETE FROM poly_room_social
           WHERE room_code = ? AND kind = 'voice'
             AND id NOT IN (
               SELECT id FROM poly_room_social
               WHERE room_code = ? AND kind = 'voice'
               ORDER BY created_at DESC
               LIMIT ?
             )`
        )
          .bind(code, code, ROOM_CONSTANTS.MAX_VOICE_ITEMS)
          .run();
      }

      await env.DB.prepare(
        `DELETE FROM poly_room_social
         WHERE room_code = ?
           AND id NOT IN (
             SELECT id FROM poly_room_social
             WHERE room_code = ?
             ORDER BY created_at DESC
             LIMIT ?
           )`
      )
        .bind(code, code, ROOM_CONSTANTS.MAX_SOCIAL_ITEMS)
        .run();

      const socialItems = await fetchSocialForRoom(env.DB, code);
      return jsonResponse({ ok: true, id: msgId, socialItems }, 201);
    }

    if (action === 'propose_trade') {
      if (room.status !== 'playing' || !room.state) {
        return jsonResponse({ error: 'Match not active.' }, 409);
      }
      const offer = body.offer as OnlineGameState['pendingTrade'];
      if (!offer || typeof offer.fromPlayerId !== 'number' || typeof offer.toPlayerId !== 'number') {
        return jsonResponse({ error: 'Invalid trade offer.' }, 400);
      }
      const nextState: OnlineGameState = {
        ...room.state,
        pendingTrade: offer,
      };
      await env.DB.prepare(
        `UPDATE poly_rooms
         SET state_json = ?, state_version = state_version + 1, updated_at = ?
         WHERE room_code = ?`
      )
        .bind(JSON.stringify(nextState), nowIso, code)
        .run();

      const updated = await fetchRoomByCode(env.DB, code);
      const socialItems = await fetchSocialForRoom(env.DB, code);
      return jsonResponse({ room: updated ? rowToRoom(updated) : room, socialItems });
    }

    if (action === 'respond_trade') {
      if (room.status !== 'playing' || !room.state) {
        return jsonResponse({ error: 'Match not active.' }, 409);
      }
      const trade = room.state.pendingTrade;
      if (!trade) {
        const socialItems = await fetchSocialForRoom(env.DB, code);
        return jsonResponse({ room, socialItems });
      }
      const accept = Boolean(body.accept);
      const nextPlayers = room.state.players.map((p) => ({ ...p, stats: { ...p.stats } }));
      const nextProperties = { ...room.state.properties };
      const fromP = nextPlayers.find((p) => p.id === trade.fromPlayerId);
      const toP = nextPlayers.find((p) => p.id === trade.toPlayerId);

      let acceptedApplied = false;
      if (accept && fromP && toP) {
        const canAffordFrom = fromP.cash >= trade.offerCash;
        const canAffordTo = toP.cash >= trade.requestCash;
        const ownsAllFrom = trade.offerPropertyIds.every(
          (idx) => nextProperties[idx]?.ownerId === fromP.id && nextProperties[idx]?.level < 4
        );
        const ownsAllTo = trade.requestPropertyIds.every(
          (idx) => nextProperties[idx]?.ownerId === toP.id && nextProperties[idx]?.level < 4
        );
        if (canAffordFrom && canAffordTo && ownsAllFrom && ownsAllTo) {
          fromP.cash = fromP.cash - trade.offerCash + trade.requestCash;
          toP.cash = toP.cash - trade.requestCash + trade.offerCash;
          fromP.stats.peakCash = Math.max(fromP.stats.peakCash, fromP.cash);
          toP.stats.peakCash = Math.max(toP.stats.peakCash, toP.cash);
          for (const idx of trade.offerPropertyIds) {
            nextProperties[idx] = { ...nextProperties[idx], ownerId: toP.id };
          }
          for (const idx of trade.requestPropertyIds) {
            nextProperties[idx] = { ...nextProperties[idx], ownerId: fromP.id };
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
          actionId: `tr_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
          type: 'trade_accept',
          actorId: toP?.id ?? trade.toPlayerId,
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

      await env.DB.prepare(
        `UPDATE poly_rooms
         SET state_json = ?, state_version = state_version + 1, updated_at = ?
         WHERE room_code = ?`
      )
        .bind(JSON.stringify(nextState), nowIso, code)
        .run();

      const updated = await fetchRoomByCode(env.DB, code);
      const socialItems = await fetchSocialForRoom(env.DB, code);
      return jsonResponse({ room: updated ? rowToRoom(updated) : room, socialItems });
    }

    if (action === 'rematch') {
      if (room.hostUserId !== auth.user.id) {
        return jsonResponse({ error: 'Only host can start rematch.' }, 403);
      }
      const nextState = buildInitialOnlineState(
        room.slots,
        room.maxRounds,
        room.chaosMode,
        Date.now()
      );
      nextState.lastAction = {
        actionId: `rm_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
        type: 'rematch',
        actorId: 0,
        createdAt: Date.now(),
      };

      await env.DB.prepare(
        `UPDATE poly_rooms
         SET status = 'playing', state_json = ?, state_version = state_version + 1,
             stats_recorded = 0, updated_at = ?
         WHERE room_code = ?`
      )
        .bind(JSON.stringify(nextState), nowIso, code)
        .run();

      const updated = await fetchRoomByCode(env.DB, code);
      const socialItems = await fetchSocialForRoom(env.DB, code);
      return jsonResponse({ room: updated ? rowToRoom(updated) : room, socialItems });
    }

    if (action === 'cancel') {
      if (room.hostUserId !== auth.user.id) {
        return jsonResponse({ error: 'Only host can cancel room.' }, 403);
      }
      await env.DB.prepare(`DELETE FROM poly_room_social WHERE room_code = ?`).bind(code).run();
      await env.DB.prepare(`DELETE FROM poly_rooms WHERE room_code = ?`).bind(code).run();
      return jsonResponse({ ok: true, cancelled: true });
    }

    if (action === 'leave') {
      if (room.status === 'waiting') {
        if (room.hostUserId === auth.user.id) {
          await env.DB.prepare(`DELETE FROM poly_room_social WHERE room_code = ?`).bind(code).run();
          await env.DB.prepare(`DELETE FROM poly_rooms WHERE room_code = ?`).bind(code).run();
          return jsonResponse({ ok: true, cancelled: true });
        }
        const nextSlots = room.slots.filter((s) => s.userId !== auth.user.id);
        await env.DB.prepare(
          `UPDATE poly_rooms
           SET slots_json = ?, state_version = state_version + 1, updated_at = ?
           WHERE room_code = ?`
        )
          .bind(JSON.stringify(nextSlots), nowIso, code)
          .run();
        return jsonResponse({ ok: true });
      }

      if (room.state) {
        const nextPlayers = room.state.players.map((p) =>
          p.userId === auth.user.id ? { ...p, isBot: true } : p
        );
        const remainingHumans = room.slots.filter(
          (s) => !s.isBot && s.userId !== auth.user.id
        );
        const nextHostId =
          room.hostUserId === auth.user.id
            ? remainingHumans[0]?.userId ?? room.hostUserId
            : room.hostUserId;

        const nextSlots = room.slots.map((s) =>
          s.userId === auth.user.id
            ? { ...s, isBot: true, isHost: false }
            : { ...s, isHost: s.userId === nextHostId }
        );

        const nextState: OnlineGameState = {
          ...room.state,
          players: nextPlayers,
        };

        await env.DB.prepare(
          `UPDATE poly_rooms
           SET host_user_id = ?, slots_json = ?, state_json = ?,
               state_version = state_version + 1, updated_at = ?
           WHERE room_code = ?`
        )
          .bind(nextHostId, JSON.stringify(nextSlots), JSON.stringify(nextState), nowIso, code)
          .run();
      }
      return jsonResponse({ ok: true });
    }

    return jsonResponse({ error: 'Unknown action.' }, 400);
  } catch (err) {
    console.error('POST /api/rooms error:', err);
    return jsonResponse({ error: 'Failed to process room action.' }, 500);
  }
};
