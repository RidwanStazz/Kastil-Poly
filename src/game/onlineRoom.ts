import { PLAYER_AVATARS } from '../data/boardData';
import type { ChaosCardId, ChaosDeckMode } from '../data/chaosCards';
import type { TradeOffer } from '../data/socialData';
import type { GlobalEventId } from '../context/LanguageContext';
import {
  createInitialPlayers,
  createInitialProperties,
  PlayerState,
  PropertyState,
  TimeBombState,
  WinReason,
} from './rules';

export const ROOM_CONSTANTS = {
  ROOM_CODE_LENGTH: 6,
  ROOM_CODE_CHARS: 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789',
  MIN_PLAYERS: 2,
  MAX_PLAYERS: 6,
  TURN_TIMEOUT_SEC: 35,
  POLL_INTERVAL_MS: 1500,
  MAX_SOCIAL_ITEMS: 45,
  MAX_VOICE_ITEMS: 15,
  MAX_AUDIO_CHARS: 220000,
  OPEN_ROOM_TTL_MS: 2 * 60 * 60 * 1000,
} as const;

export type RoomStatus = 'waiting' | 'playing' | 'finished';
export type RoomVisibility = 'public' | 'private';

export interface RoomSlot {
  userId: string;
  displayName: string;
  avatarId: string;
  points: number;
  isBot: boolean;
  isHost: boolean;
  joinedAt: number;
}

export type OnlineActionType =
  | 'roll'
  | 'buy'
  | 'upgrade'
  | 'landmark'
  | 'takeover'
  | 'chaos'
  | 'bomb'
  | 'trade_accept'
  | 'bankrupt'
  | 'jail'
  | 'festival'
  | 'flight'
  | 'skip'
  | 'chaos_done'
  | 'end_turn'
  | 'pass_turn'
  | 'rematch';

export interface LastActionMeta {
  actionId: string;
  type: OnlineActionType;
  actorId: number;
  dice?: [number, number];
  fromTile?: number;
  toTile?: number;
  tileIndex?: number;
  amount?: number;
  cardId?: ChaosCardId;
  floatingDeltas?: Array<{ playerId: number; delta: number }>;
  particleKind?: 'buy' | 'landmark' | 'takeover' | 'bomb' | 'victory';
  particleTileIndex?: number | null;
  logTextId?: string;
  createdAt: number;
}

export interface OnlineGameState {
  players: PlayerState[];
  properties: Record<number, PropertyState>;
  bombs: Record<number, TimeBombState>;
  festivalTileIndex: number | null;
  globalEvent: GlobalEventId;
  roundNumber: number;
  maxRounds: number;
  chaosMode: ChaosDeckMode;
  currentTurn: number;
  consecutiveDoubles: number;
  diceValues: [number, number];
  turnStartedAt: number;
  pendingDecision: unknown | null;
  pendingTrade: TradeOffer | null;
  winnerId: number | null;
  winReason: WinReason | null;
  lastAction: LastActionMeta | null;
  logSummary: Array<{ id: string; text: string; tone: 'neutral' | 'good' | 'bad' | 'special' }>;
}

export interface OnlineRoom {
  roomCode: string;
  hostUserId: string;
  status: RoomStatus;
  visibility: RoomVisibility;
  maxPlayers: number;
  maxRounds: number;
  chaosMode: ChaosDeckMode;
  slots: RoomSlot[];
  state: OnlineGameState | null;
  stateVersion: number;
  createdAt: string;
  updatedAt: string;
}

export interface RoomSummary {
  roomCode: string;
  hostName: string;
  hostAvatarId: string;
  hostPoints: number;
  playerCount: number;
  maxPlayers: number;
  maxRounds: number;
  chaosMode: ChaosDeckMode;
  createdAt: string;
}

export interface OnlineSocialItem {
  id: string;
  roomCode: string;
  senderUserId: string;
  senderSlotId: number;
  senderName: string;
  senderAvatar: string;
  senderColor: string;
  kind: 'text' | 'quick' | 'emote' | 'throw' | 'voice';
  content: string;
  targetSlotId?: number;
  audioData?: string;
  durationMs?: number;
  createdAt: number;
}

export function normalizeRoomCode(raw: string): string {
  return raw.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, ROOM_CONSTANTS.ROOM_CODE_LENGTH);
}

export function isValidRoomCode(raw: string): boolean {
  return /^[A-Z0-9]{6}$/.test(normalizeRoomCode(raw));
}

export function generateRoomCode(randomFn: () => number = Math.random): string {
  const chars = ROOM_CONSTANTS.ROOM_CODE_CHARS;
  let code = '';
  for (let i = 0; i < ROOM_CONSTANTS.ROOM_CODE_LENGTH; i++) {
    const idx = Math.floor(randomFn() * chars.length);
    code += chars[idx] ?? 'K';
  }
  return code;
}

export function buildOnlineInviteUrl(origin: string, roomCode: string): string {
  const cleanOrigin = origin.replace(/\/+$/, '');
  const code = normalizeRoomCode(roomCode);
  return `${cleanOrigin}/?room=${encodeURIComponent(code)}`;
}

export function extractRoomCodeFromSearch(search: string): string | null {
  if (!search) return null;
  try {
    const params = new URLSearchParams(search.startsWith('?') ? search : `?${search}`);
    const raw = params.get('room');
    if (!raw) return null;
    const clean = normalizeRoomCode(raw);
    return isValidRoomCode(clean) ? clean : null;
  } catch {
    return null;
  }
}

export function avatarIdToEmoji(avatarId: string): string {
  return PLAYER_AVATARS.find((a) => a.id === avatarId)?.emoji ?? '👑';
}

export function buildInitialOnlineState(
  slots: RoomSlot[],
  maxRounds: number,
  chaosMode: ChaosDeckMode,
  now: number = Date.now()
): OnlineGameState {
  const clamped = slots.slice(0, ROOM_CONSTANTS.MAX_PLAYERS);
  const names = clamped.map((s) => s.displayName);
  const avatars = clamped.map((s) => avatarIdToEmoji(s.avatarId));
  const isBotFlags = clamped.map((s) => s.isBot);
  const userIds = clamped.map((s) => s.userId);

  const players = createInitialPlayers(clamped.length, names, {
    avatars,
    isBotFlags,
    userIds,
  });

  return {
    players,
    properties: createInitialProperties(),
    bombs: {},
    festivalTileIndex: null,
    globalEvent: 'normal',
    roundNumber: 1,
    maxRounds,
    chaosMode,
    currentTurn: 0,
    consecutiveDoubles: 0,
    diceValues: [1, 1],
    turnStartedAt: now,
    pendingDecision: null,
    pendingTrade: null,
    winnerId: null,
    winReason: null,
    lastAction: null,
    logSummary: [],
  };
}

export function computeTurnRemainingSec(
  turnStartedAt: number,
  now: number = Date.now(),
  timeoutSec: number = ROOM_CONSTANTS.TURN_TIMEOUT_SEC
): number {
  if (!turnStartedAt || turnStartedAt <= 0) return timeoutSec;
  const elapsedSec = Math.floor(Math.max(0, now - turnStartedAt) / 1000);
  return Math.max(0, timeoutSec - elapsedSec);
}

export function getLocalPlayerSlotId(
  players: PlayerState[],
  currentUserId: string | null | undefined
): number | null {
  if (!currentUserId) return null;
  const found = players.find((p) => p.userId === currentUserId);
  return found ? found.id : null;
}

export function canControlCurrentTurn(
  players: PlayerState[],
  currentTurnIndex: number,
  currentUserId: string | null | undefined
): boolean {
  if (!currentUserId) return false;
  const active = players[currentTurnIndex];
  if (!active || active.bankrupt || active.isBot) return false;
  return active.userId === currentUserId;
}

/**
 * Only one active human player (preferring the host) drives Bot AI turns so clients never race.
 */
export function canHostDriveBot(
  players: PlayerState[],
  currentTurnIndex: number,
  currentUserId: string | null | undefined,
  hostUserId: string | null | undefined
): boolean {
  if (!currentUserId) return false;
  const active = players[currentTurnIndex];
  if (!active || active.bankrupt || !active.isBot) return false;

  const activeHumans = players.filter((p) => !p.bankrupt && !p.isBot && p.userId);
  if (activeHumans.length === 0) return false;
  const hostHuman = activeHumans.find((p) => p.userId === hostUserId);
  const driver = hostHuman ?? activeHumans[0];
  return driver.userId === currentUserId;
}

export function shouldReplayAction(
  lastAction: LastActionMeta | null | undefined,
  seenActionIds: Set<string>
): boolean {
  if (!lastAction || !lastAction.actionId) return false;
  return !seenActionIds.has(lastAction.actionId);
}

/**
 * Strict anti-replay guard specifically for online dice roll animations.
 * Polling updates after OK/buy/upgrade/skip/chaos_done/end_turn must NEVER replay an old roll.
 */
export function shouldReplayDiceRoll(
  lastAction: LastActionMeta | null | undefined,
  lastRollActionId: string | null,
  seenActionIds: Set<string>
): boolean {
  if (!lastAction || !lastAction.actionId) return false;
  if (lastAction.type !== 'roll') return false;
  if (!Array.isArray(lastAction.dice) || lastAction.dice.length !== 2) return false;
  if (seenActionIds.has(lastAction.actionId)) return false;
  if (lastRollActionId !== null && lastAction.actionId === lastRollActionId) return false;
  return true;
}
