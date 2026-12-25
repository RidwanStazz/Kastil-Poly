import {
  BOARD_TILES,
  BuildingLevel,
  COLOR_GROUPS,
  ColorGroupId,
  GAME_CONSTANTS,
  PLAYER_AVATARS,
  PLAYER_PRESETS,
} from '../data/boardData';
import type { GlobalEventId } from '../context/LanguageContext';

export interface PlayerMatchStats {
  rentCollected: number;
  timesJailed: number;
  chaosCount: number;
  takeoversDone: number;
  landmarksBuilt: number;
  peakCash: number;
}

export interface PlayerState {
  id: number;
  userId?: string;
  name: string;
  avatar: string;
  isBot: boolean;
  color: string;
  lightColor: string;
  badgeText: string;
  position: number;
  cash: number;
  bankrupt: boolean;
  jailTurns: number; // 0 = free, >0 = turns left in quarantine
  shields: number; // Inventory of Rent Shield cards
  stats: PlayerMatchStats;
}

export interface PropertyState {
  ownerId: number | null;
  level: BuildingLevel;
}

export interface TimeBombState {
  tileIndex: number;
  plantedBy: number;
  turnsLeft: number; // Detonates for first player who lands here within 4 turns
}

export interface MoveResult {
  newPosition: number;
  path: number[];
  passedStart: boolean;
  landedExactStart: boolean;
  startBonus: number;
}

export const BOARD_SIDES: Record<'bottom' | 'left' | 'top' | 'right', number[]> = {
  bottom: [1, 2, 4, 5, 6],
  left: [8, 9, 11, 13],
  top: [15, 16, 18, 19, 20],
  right: [22, 23, 25, 27],
};

export const PART1B_CONSTANTS = {
  TAKEOVER_MULTIPLIER: 2,
  SELL_REFUND_RATE: 0.7,
  BOMB_PENALTY: 250,
  BOMB_LIFETIME_TURNS: 4,
  TAX_SABOTAGE_FINE: 100,
  SULTAN_BONUS: 250,
  SHARE_WEALTH_AMOUNT: 80,
  COMPENSATION_AMOUNT: 150,
  BOOM_RENT_MULTIPLIER: 1.5,
  RECESSION_DISCOUNT_RATE: 0.5,
  PAYDAY_START_MULTIPLIER: 2,
  EVENT_INTERVAL_ROUNDS: 5,
  TRIPLE_MONOPOLY_TARGET: 3,
} as const;

export const ROTATING_GLOBAL_EVENTS: GlobalEventId[] = [
  'boom',
  'recession',
  'blackout',
  'payday',
];

export function createEmptyStats(): PlayerMatchStats {
  return {
    rentCollected: 0,
    timesJailed: 0,
    chaosCount: 0,
    takeoversDone: 0,
    landmarksBuilt: 0,
    peakCash: GAME_CONSTANTS.STARTING_CASH,
  };
}

export interface CreatePlayersOptions {
  avatars?: string[];
  isBotFlags?: boolean[];
  userIds?: (string | undefined)[];
}

export function createInitialPlayers(
  count: number,
  names: string[],
  options?: CreatePlayersOptions
): PlayerState[] {
  const safeCount = Math.max(2, Math.min(6, count));
  return Array.from({ length: safeCount }, (_, idx) => {
    const preset = PLAYER_PRESETS[idx];
    const trimmed = (names[idx] ?? '').trim();
    const defaultAvatar = PLAYER_AVATARS[idx % PLAYER_AVATARS.length].emoji;
    return {
      id: idx,
      userId: options?.userIds?.[idx],
      name: trimmed.length > 0 ? trimmed.slice(0, 14) : preset.defaultNameId,
      avatar: options?.avatars?.[idx] ?? defaultAvatar,
      isBot: options?.isBotFlags?.[idx] ?? false,
      color: preset.color,
      lightColor: preset.lightColor,
      badgeText: preset.badgeText,
      position: 0,
      cash: GAME_CONSTANTS.STARTING_CASH,
      bankrupt: false,
      jailTurns: 0,
      shields: 0,
      stats: createEmptyStats(),
    };
  });
}

export function createInitialProperties(): Record<number, PropertyState> {
  const map: Record<number, PropertyState> = {};
  for (const tile of BOARD_TILES) {
    if (tile.type === 'property') {
      map[tile.index] = { ownerId: null, level: 0 };
    }
  }
  return map;
}

export function pickNextGlobalEvent(
  currentEvent: GlobalEventId,
  randomFn: () => number = Math.random
): GlobalEventId {
  const candidates = ROTATING_GLOBAL_EVENTS.filter((e) => e !== currentEvent);
  const idx = Math.floor(randomFn() * candidates.length);
  return candidates[idx] ?? 'boom';
}

export function shouldTriggerGlobalEvent(roundNumber: number): boolean {
  return roundNumber > PART1B_CONSTANTS.EVENT_INTERVAL_ROUNDS && (roundNumber - 1) % PART1B_CONSTANTS.EVENT_INTERVAL_ROUNDS === 0;
}

export function getStartBonus(
  landedExact: boolean,
  passedStart: boolean,
  globalEvent: GlobalEventId = 'normal'
): number {
  const base = landedExact
    ? GAME_CONSTANTS.LAND_START_BONUS
    : passedStart
      ? GAME_CONSTANTS.PASS_START_BONUS
      : 0;
  if (base === 0) return 0;
  return globalEvent === 'payday' ? base * PART1B_CONSTANTS.PAYDAY_START_MULTIPLIER : base;
}

export function calculateMove(
  fromPosition: number,
  steps: number,
  globalEvent: GlobalEventId = 'normal'
): MoveResult {
  const size = GAME_CONSTANTS.BOARD_SIZE;
  const path: number[] = [];
  let passedStart = false;
  if (steps >= 0) {
    for (let i = 1; i <= steps; i++) {
      const pos = (fromPosition + i) % size;
      path.push(pos);
      if (pos === 0 && i < steps) {
        passedStart = true;
      }
    }
  } else {
    const absSteps = Math.abs(steps);
    for (let i = 1; i <= absSteps; i++) {
      const pos = (fromPosition - i + size * 4) % size;
      path.push(pos);
    }
  }
  const newPosition = (fromPosition + steps + size * 4) % size;
  const landedExactStart = steps > 0 && newPosition === 0;
  const startBonus = steps > 0 ? getStartBonus(landedExactStart, passedStart, globalEvent) : 0;

  return {
    newPosition,
    path,
    passedStart,
    landedExactStart,
    startBonus,
  };
}

export function getEffectivePurchasePrice(
  tileIndex: number,
  globalEvent: GlobalEventId = 'normal'
): number {
  const tile = BOARD_TILES[tileIndex];
  if (!tile || !tile.price) return 0;
  const factor = globalEvent === 'recession' ? PART1B_CONSTANTS.RECESSION_DISCOUNT_RATE : 1;
  return Math.max(10, Math.round((tile.price * factor) / 5) * 5);
}

export function getUpgradeCost(
  tileIndex: number,
  currentLevel: BuildingLevel,
  globalEvent: GlobalEventId = 'normal'
): number | null {
  const tile = BOARD_TILES[tileIndex];
  if (!tile || tile.type !== 'property' || !tile.upgradeCosts || currentLevel === 4) {
    return null;
  }
  const raw = tile.upgradeCosts[currentLevel];
  const factor = globalEvent === 'recession' ? PART1B_CONSTANTS.RECESSION_DISCOUNT_RATE : 1;
  return Math.max(10, Math.round((raw * factor) / 5) * 5);
}

export function getPropertyInvestmentValue(
  tileIndex: number,
  level: BuildingLevel
): number {
  const tile = BOARD_TILES[tileIndex];
  if (!tile || tile.type !== 'property' || !tile.price || !tile.upgradeCosts) return 0;
  let total = tile.price;
  for (let lv = 0; lv < level; lv++) {
    total += tile.upgradeCosts[lv];
  }
  return total;
}

export function getTakeoverCost(tileIndex: number, level: BuildingLevel): number | null {
  if (level >= 4) return null; // LANDMARK is immune to Takeover
  const invested = getPropertyInvestmentValue(tileIndex, level);
  return invested > 0 ? invested * PART1B_CONSTANTS.TAKEOVER_MULTIPLIER : null;
}

export function getSellValue(tileIndex: number, level: BuildingLevel): number {
  const invested = getPropertyInvestmentValue(tileIndex, level);
  return Math.round((invested * PART1B_CONSTANTS.SELL_REFUND_RATE) / 5) * 5;
}

export function playerOwnsColorGroup(
  playerId: number,
  colorGroup: ColorGroupId,
  properties: Record<number, PropertyState>
): boolean {
  const group = COLOR_GROUPS[colorGroup];
  if (!group) return false;
  return group.tileIndices.every((tileIdx) => properties[tileIdx]?.ownerId === playerId);
}

export function getOwnedColorGroups(
  playerId: number,
  properties: Record<number, PropertyState>
): ColorGroupId[] {
  return (Object.keys(COLOR_GROUPS) as ColorGroupId[]).filter((groupId) =>
    playerOwnsColorGroup(playerId, groupId, properties)
  );
}

export function getCompletedSides(
  playerId: number,
  properties: Record<number, PropertyState>
): Array<'bottom' | 'left' | 'top' | 'right'> {
  return (Object.keys(BOARD_SIDES) as Array<'bottom' | 'left' | 'top' | 'right'>).filter((side) =>
    BOARD_SIDES[side].every((idx) => properties[idx]?.ownerId === playerId)
  );
}

export function getOwnedPropertyIndices(
  playerId: number,
  properties: Record<number, PropertyState>
): number[] {
  return Object.entries(properties)
    .filter(([, prop]) => prop.ownerId === playerId)
    .map(([idx]) => Number(idx))
    .sort((a, b) => a - b);
}

export function calculateRent(
  tileIndex: number,
  properties: Record<number, PropertyState>,
  festivalTileIndex: number | null,
  globalEvent: GlobalEventId = 'normal'
): number {
  const tile = BOARD_TILES[tileIndex];
  const prop = properties[tileIndex];
  if (
    !tile ||
    tile.type !== 'property' ||
    !tile.rents ||
    !tile.colorGroup ||
    !prop ||
    prop.ownerId === null
  ) {
    return 0;
  }
  let rent = tile.rents[prop.level];
  if (playerOwnsColorGroup(prop.ownerId, tile.colorGroup, properties)) {
    rent *= GAME_CONSTANTS.MONOPOLY_MULTIPLIER;
  }
  if (festivalTileIndex === tileIndex) {
    rent *= GAME_CONSTANTS.FESTIVAL_MULTIPLIER;
  }
  if (globalEvent === 'boom') {
    rent *= PART1B_CONSTANTS.BOOM_RENT_MULTIPLIER;
  }
  return Math.round(rent);
}

export function calculateTax(cash: number): number {
  if (cash <= 0) return 0;
  return Math.round((cash * GAME_CONSTANTS.TAX_RATE) / 5) * 5;
}

export function calculateChaosAmount(randomValue: number): { isBonus: boolean; amount: number } {
  const isBonus = randomValue >= 0.5;
  return {
    isBonus,
    amount: isBonus ? GAME_CONSTANTS.CHAOS_BONUS : -GAME_CONSTANTS.CHAOS_PENALTY,
  };
}

export function calculatePlayerAssetValue(
  playerId: number,
  properties: Record<number, PropertyState>
): number {
  let total = 0;
  for (const tile of BOARD_TILES) {
    if (tile.type !== 'property') continue;
    const prop = properties[tile.index];
    if (prop && prop.ownerId === playerId) {
      total += getPropertyInvestmentValue(tile.index, prop.level);
    }
  }
  return total;
}

export function getTotalEmergencyLiquidity(
  player: PlayerState,
  properties: Record<number, PropertyState>
): number {
  const owned = getOwnedPropertyIndices(player.id, properties);
  const sellable = owned.reduce(
    (sum, idx) => sum + getSellValue(idx, properties[idx].level),
    0
  );
  return player.cash + sellable;
}

export function releasePlayerProperties(
  playerId: number,
  properties: Record<number, PropertyState>,
  festivalTileIndex: number | null
): { properties: Record<number, PropertyState>; festivalTileIndex: number | null } {
  const nextProps: Record<number, PropertyState> = {};
  let nextFestival = festivalTileIndex;
  for (const [k, v] of Object.entries(properties)) {
    const idx = Number(k);
    if (v.ownerId === playerId) {
      nextProps[idx] = { ownerId: null, level: 0 };
      if (nextFestival === idx) {
        nextFestival = null;
      }
    } else {
      nextProps[idx] = v;
    }
  }
  return { properties: nextProps, festivalTileIndex: nextFestival };
}

export function calculateRobinHoodTransfer(players: PlayerState[]): {
  richestId: number;
  poorestId: number;
  amount: number;
} | null {
  const active = players.filter((p) => !p.bankrupt);
  if (active.length < 2) return null;
  const sortedByCash = [...active].sort((a, b) => b.cash - a.cash);
  const richest = sortedByCash[0];
  const poorest = sortedByCash[sortedByCash.length - 1];
  if (richest.id === poorest.id || richest.cash <= 0) return null;
  const amount = Math.round((richest.cash * 0.2) / 5) * 5;
  if (amount <= 0) return null;
  return { richestId: richest.id, poorestId: poorest.id, amount };
}

export function findQuakeTargetTile(
  casterId: number,
  players: PlayerState[],
  properties: Record<number, PropertyState>,
  randomFn: () => number = Math.random
): number | null {
  const opponents = players.filter((p) => !p.bankrupt && p.id !== casterId);
  const opponentsWithTargets = opponents.filter((opp) =>
    getOwnedPropertyIndices(opp.id, properties).some((idx) => {
      const lv = properties[idx].level;
      return lv >= 1 && lv < 4;
    })
  );
  if (opponentsWithTargets.length === 0) return null;
  const chosenOpp = opponentsWithTargets[Math.floor(randomFn() * opponentsWithTargets.length)];
  const eligibleTiles = getOwnedPropertyIndices(chosenOpp.id, properties).filter((idx) => {
    const lv = properties[idx].level;
    return lv >= 1 && lv < 4;
  });
  if (eligibleTiles.length === 0) return null;
  return eligibleTiles.sort(
    (a, b) =>
      getPropertyInvestmentValue(b, properties[b].level) -
      getPropertyInvestmentValue(a, properties[a].level)
  )[0];
}

export function tickBombs(bombs: Record<number, TimeBombState>): Record<number, TimeBombState> {
  const next: Record<number, TimeBombState> = {};
  for (const [k, bomb] of Object.entries(bombs)) {
    const left = bomb.turnsLeft - 1;
    if (left > 0) {
      next[Number(k)] = { ...bomb, turnsLeft: left };
    }
  }
  return next;
}

export type WinReason = 'last_standing' | 'triple_monopoly' | 'line_monopoly' | 'round_limit';

export function checkInstantWin(
  players: PlayerState[],
  properties: Record<number, PropertyState>
): { winnerId: number; reason: WinReason } | null {
  const active = players.filter((p) => !p.bankrupt);
  if (active.length === 1) {
    return { winnerId: active[0].id, reason: 'last_standing' };
  }
  for (const p of active) {
    if (getOwnedColorGroups(p.id, properties).length >= PART1B_CONSTANTS.TRIPLE_MONOPOLY_TARGET) {
      return { winnerId: p.id, reason: 'triple_monopoly' };
    }
    if (getCompletedSides(p.id, properties).length >= 1) {
      return { winnerId: p.id, reason: 'line_monopoly' };
    }
  }
  return null;
}

/** Returns true if player is just 1 property away from Triple Monopoly OR Line Monopoly */
export function isPlayerNearWin(
  playerId: number,
  properties: Record<number, PropertyState>
): boolean {
  const completedGroups = getOwnedColorGroups(playerId, properties).length;
  if (completedGroups === PART1B_CONSTANTS.TRIPLE_MONOPOLY_TARGET - 1) {
    const hasOneAwayGroup = (Object.keys(COLOR_GROUPS) as ColorGroupId[]).some((gId) => {
      const indices = COLOR_GROUPS[gId].tileIndices;
      const owned = indices.filter((i) => properties[i]?.ownerId === playerId).length;
      return owned === indices.length - 1;
    });
    if (hasOneAwayGroup) return true;
  }

  const nearLine = (Object.keys(BOARD_SIDES) as Array<'bottom' | 'left' | 'top' | 'right'>).some(
    (side) => {
      const indices = BOARD_SIDES[side];
      const owned = indices.filter((i) => properties[i]?.ownerId === playerId).length;
      return owned === indices.length - 1;
    }
  );
  return nearLine;
}

export interface PlayerRanking {
  player: PlayerState;
  assetValue: number;
  propertyCount: number;
  netWorth: number;
}

export type FunTitleId =
  | 'tycoon'
  | 'rent_shark'
  | 'jail_regular'
  | 'chaos_magnet'
  | 'raider'
  | 'architect'
  | 'traveler';

/**
 * Assigns 1 unique funny award title per player based on match statistics.
 */
export function assignFunTitles(rankings: PlayerRanking[]): Record<number, FunTitleId> {
  const assigned: Record<number, FunTitleId> = {};
  const used = new Set<FunTitleId>();

  const claimBest = (
    title: FunTitleId,
    getScore: (entry: PlayerRanking, rankIdx: number) => number,
    minPositive = true
  ) => {
    let bestId: number | null = null;
    let bestScore = minPositive ? 0 : -Infinity;
    rankings.forEach((entry, idx) => {
      if (assigned[entry.player.id] !== undefined) return;
      const score = getScore(entry, idx);
      if (minPositive ? score > bestScore : score > bestScore) {
        bestScore = score;
        bestId = entry.player.id;
      }
    });
    if (bestId !== null && !used.has(title)) {
      assigned[bestId] = title;
      used.add(title);
    }
  };

  // Winner / highest peak cash -> Sultan Dadakan / Instant Tycoon
  claimBest(
    'tycoon',
    (e, idx) => (idx === 0 ? e.player.stats.peakCash + 1_000_000 : e.player.stats.peakCash),
    false
  );
  claimBest('rent_shark', (e) => e.player.stats.rentCollected, true);
  claimBest('raider', (e) => e.player.stats.takeoversDone, true);
  claimBest('architect', (e) => e.player.stats.landmarksBuilt, true);
  claimBest('chaos_magnet', (e) => e.player.stats.chaosCount, true);
  claimBest('jail_regular', (e) => e.player.stats.timesJailed, true);

  for (const entry of rankings) {
    if (assigned[entry.player.id] === undefined) {
      assigned[entry.player.id] = 'traveler';
    }
  }
  return assigned;
}

export function computeRankings(
  players: PlayerState[],
  properties: Record<number, PropertyState>
): PlayerRanking[] {
  return players
    .map((player) => {
      const assetValue = player.bankrupt ? 0 : calculatePlayerAssetValue(player.id, properties);
      const propertyCount = player.bankrupt ? 0 : getOwnedPropertyIndices(player.id, properties).length;
      const netWorth = player.bankrupt ? 0 : player.cash + assetValue;
      return { player, assetValue, propertyCount, netWorth };
    })
    .sort((a, b) => {
      if (a.player.bankrupt !== b.player.bankrupt) return a.player.bankrupt ? 1 : -1;
      if (b.netWorth !== a.netWorth) return b.netWorth - a.netWorth;
      return b.player.cash - a.player.cash;
    });
}

export function findNextActivePlayerIndex(
  currentIndex: number,
  players: PlayerState[]
): { nextIndex: number; wrappedRound: boolean } {
  const count = players.length;
  for (let offset = 1; offset <= count; offset++) {
    const idx = (currentIndex + offset) % count;
    if (!players[idx].bankrupt) {
      const wrappedRound = idx <= currentIndex;
      return { nextIndex: idx, wrappedRound };
    }
  }
  return { nextIndex: currentIndex, wrappedRound: false };
}

export function getActivePlayerCount(players: PlayerState[]): number {
  return players.filter((p) => !p.bankrupt).length;
}
