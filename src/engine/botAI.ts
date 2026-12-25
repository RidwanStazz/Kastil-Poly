import {
  BOARD_TILES,
  COLOR_GROUPS,
  ColorGroupId,
  GAME_CONSTANTS,
} from '../data/boardData';
import { ChaosCardDef } from '../data/chaosCards';
import { GlobalEventId } from '../context/LanguageContext';
import {
  getEffectivePurchasePrice,
  getOwnedColorGroups,
  getOwnedPropertyIndices,
  getSellValue,
  getTakeoverCost,
  getUpgradeCost,
  PlayerState,
  PropertyState,
} from '../game/rules';

export const BOT_THINK_DELAY_MS = 650;

/**
 * Returns true if buying/taking over `tileIndex` completes a color group for `playerId`
 * OR breaks/blocks an opponent who owns the other 2 tiles in that color group.
 */
function isStrategicColorTile(
  playerId: number,
  tileIndex: number,
  properties: Record<number, PropertyState>
): boolean {
  const tile = BOARD_TILES[tileIndex];
  if (!tile || !tile.colorGroup) return false;
  const group = COLOR_GROUPS[tile.colorGroup];
  if (!group) return false;

  const others = group.tileIndices.filter((i) => i !== tileIndex);
  if (others.length === 0) return false;

  // Completes own monopoly
  const ownOthers = others.filter((i) => properties[i]?.ownerId === playerId).length;
  if (ownOthers === others.length) return true;

  // Blocks an opponent who holds all other tiles in this block
  const ownerCounts = new Map<number, number>();
  for (const idx of others) {
    const owner = properties[idx]?.ownerId;
    if (owner !== null && owner !== undefined && owner !== playerId) {
      ownerCounts.set(owner, (ownerCounts.get(owner) ?? 0) + 1);
    }
  }
  for (const count of ownerCounts.values()) {
    if (count === others.length) return true;
  }

  return false;
}

/** Decide whether a jailed Bot should pay 100K fine or roll for double. */
export function decideBotJailAction(
  player: PlayerState,
  round: number,
  maxRounds: number
): 'pay' | 'roll' {
  if (player.cash < GAME_CONSTANTS.JAIL_FINE) return 'roll';
  const isLateGame = round >= Math.max(1, maxRounds - 3);
  if (player.cash > 350 || isLateGame) {
    return 'pay';
  }
  return 'roll';
}

/** Decide whether Bot buys an unowned property. */
export function decideBotBuy(
  player: PlayerState,
  tileIndex: number,
  properties: Record<number, PropertyState>,
  globalEvent: GlobalEventId
): boolean {
  const price = getEffectivePurchasePrice(tileIndex, globalEvent);
  if (player.cash < price) return false;

  // Always buy if strategic (completes own set or blocks opponent monopoly)
  if (isStrategicColorTile(player.id, tileIndex, properties)) {
    return true;
  }

  // Otherwise keep at least 150K cash reserve
  return player.cash - price >= 150;
}

/** Decide whether Bot upgrades its own property (up to Landmark Lv.4). */
export function decideBotUpgrade(
  player: PlayerState,
  tileIndex: number,
  properties: Record<number, PropertyState>,
  globalEvent: GlobalEventId
): boolean {
  const prop = properties[tileIndex];
  const tile = BOARD_TILES[tileIndex];
  if (!prop || !tile || prop.level >= 4) return false;
  const cost = getUpgradeCost(tileIndex, prop.level, globalEvent);
  if (cost === null || player.cash < cost) return false;

  const remaining = player.cash - cost;
  const ownsFullGroup =
    tile.colorGroup !== undefined &&
    getOwnedColorGroups(player.id, properties).includes(tile.colorGroup);

  if (ownsFullGroup && remaining >= 180) {
    return true;
  }
  return remaining >= 250;
}

/** Decide whether Bot performs a hostile Takeover (2x invested value). */
export function decideBotTakeover(
  player: PlayerState,
  tileIndex: number,
  properties: Record<number, PropertyState>
): boolean {
  const cost = getTakeoverCost(tileIndex, properties[tileIndex]?.level ?? 4);
  if (cost === null || player.cash < cost) return false;
  if (player.cash - cost < 200) return false;

  // Only takeover when it completes Bot's color group or breaks/blocks opponent monopoly
  if (isStrategicColorTile(player.id, tileIndex, properties)) {
    return true;
  }

  const tile = BOARD_TILES[tileIndex];
  const prop = properties[tileIndex];
  if (tile?.colorGroup && prop?.ownerId !== null && prop?.ownerId !== player.id) {
    const group = COLOR_GROUPS[tile.colorGroup];
    const ownerCount = group.tileIndices.filter(
      (idx) => properties[idx]?.ownerId === prop.ownerId
    ).length;
    // Take over to break a full monopoly or a dangerous 2/3 near-monopoly threat
    if (ownerCount >= group.tileIndices.length - 1) {
      return true;
    }
  }
  return false;
}

/** Decide whether Bot uses a Rent Shield card. */
export function decideBotUseShield(player: PlayerState, rentAmount: number): boolean {
  if (player.shields <= 0) return false;
  if (rentAmount >= 200) return true;
  if (player.cash <= 0) return true;
  return rentAmount / player.cash > 0.4;
}

/** Pick Bot's Festival target (highest value owned property). */
export function chooseBotFestivalTile(
  player: PlayerState,
  properties: Record<number, PropertyState>
): number | null {
  const owned = getOwnedPropertyIndices(player.id, properties);
  if (owned.length === 0) return null;
  return owned.sort((a, b) => {
    const rentA = BOARD_TILES[a].rents?.[properties[a].level] ?? 0;
    const rentB = BOARD_TILES[b].rents?.[properties[b].level] ?? 0;
    return rentB - rentA;
  })[0];
}

/** Pick Bot's Flight destination (null means skip flight). */
export function chooseBotFlightTile(
  player: PlayerState,
  properties: Record<number, PropertyState>,
  globalEvent: GlobalEventId,
  bombs: Record<number, { tileIndex: number }>
): number | null {
  if (player.cash < GAME_CONSTANTS.FLIGHT_COST + 120) return null;

  // Low cash? Fly to START for salary
  if (player.cash < 360) {
    return 0;
  }

  // Prefer strategic unowned properties with no bomb
  const unowned = BOARD_TILES.filter(
    (t) =>
      t.type === 'property' &&
      t.index !== GAME_CONSTANTS.FLIGHT_INDEX &&
      properties[t.index]?.ownerId === null &&
      !bombs[t.index] &&
      player.cash - GAME_CONSTANTS.FLIGHT_COST >= getEffectivePurchasePrice(t.index, globalEvent) + 120
  );

  const strategic = unowned.find((t) => isStrategicColorTile(player.id, t.index, properties));
  if (strategic) return strategic.index;

  if (unowned.length > 0) {
    // Pick highest price affordable tile for strong ROI
    unowned.sort((a, b) => (b.price ?? 0) - (a.price ?? 0));
    return unowned[0].index;
  }

  // If no useful unowned property, skip
  return null;
}

/** Choose swap target player for Swap Position chaos card. */
export function chooseBotSwapTarget(
  bot: PlayerState,
  players: PlayerState[],
  randomFn: () => number = Math.random
): number | null {
  const candidates = players.filter((p) => !p.bankrupt && p.id !== bot.id);
  if (candidates.length === 0) return null;
  // Prefer swapping with someone further ahead toward START if bot is behind
  const sorted = [...candidates].sort((a, b) => b.position - a.position);
  if (sorted[0].position > bot.position) {
    return sorted[0].id;
  }
  return candidates[Math.floor(randomFn() * candidates.length)].id;
}

/** Choose own weak non-Landmark tile and opponent strong non-Landmark tile for Fake Deed. */
export function chooseBotFakeDeed(
  bot: PlayerState,
  properties: Record<number, PropertyState>
): { ownTileIdx: number; oppTileIdx: number } | null {
  const own = getOwnedPropertyIndices(bot.id, properties).filter(
    (i) => properties[i].level < 4
  );
  const opp = Object.entries(properties)
    .filter(([, p]) => p.ownerId !== null && p.ownerId !== bot.id && p.level < 4)
    .map(([i]) => Number(i));

  if (own.length === 0 || opp.length === 0) return null;

  const ownSorted = [...own].sort(
    (a, b) =>
      getSellValue(a, properties[a].level) - getSellValue(b, properties[b].level)
  );
  const oppSorted = [...opp].sort(
    (a, b) =>
      getSellValue(b, properties[b].level) - getSellValue(a, properties[a].level)
  );
  return { ownTileIdx: ownSorted[0], oppTileIdx: oppSorted[0] };
}

/** Choose tile for Time Bomb (avoid own tiles, prefer busy/opponent tiles ahead of rivals). */
export function chooseBotBombTile(
  bot: PlayerState,
  players: PlayerState[],
  properties: Record<number, PropertyState>,
  existingBombs: Record<number, { tileIndex: number }>,
  randomFn: () => number = Math.random
): number | null {
  const eligible = BOARD_TILES.filter(
    (t) =>
      t.index !== bot.position &&
      t.type !== 'start' &&
      !existingBombs[t.index] &&
      properties[t.index]?.ownerId !== bot.id
  );
  if (eligible.length === 0) {
    const fallback = BOARD_TILES.find((t) => t.index !== bot.position);
    return fallback ? fallback.index : null;
  }

  // Prefer tiles 3-9 steps ahead of active opponents
  const scored = eligible.map((tile) => {
    let score = 0;
    if (properties[tile.index]?.ownerId !== null && properties[tile.index]?.ownerId !== undefined) {
      score += 2;
    }
    if (tile.type === 'chaos' || tile.type === 'festival') score += 1;
    for (const p of players) {
      if (p.bankrupt || p.id === bot.id) continue;
      const dist = (tile.index - p.position + GAME_CONSTANTS.BOARD_SIZE) % GAME_CONSTANTS.BOARD_SIZE;
      if (dist >= 3 && dist <= 9) score += 3;
    }
    score += randomFn();
    return { index: tile.index, score };
  });

  scored.sort((a, b) => b.score - a.score);
  return scored[0]?.index ?? null;
}

/** Choose best owned property (< Lv.3) for Free Upgrade card. */
export function chooseBotFreeUpgradeTile(
  bot: PlayerState,
  properties: Record<number, PropertyState>
): number | null {
  const owned = getOwnedPropertyIndices(bot.id, properties).filter(
    (i) => properties[i].level < 3
  );
  if (owned.length === 0) return null;

  const fullGroups = new Set<ColorGroupId>(getOwnedColorGroups(bot.id, properties));
  return owned.sort((a, b) => {
    const gA = BOARD_TILES[a].colorGroup;
    const gB = BOARD_TILES[b].colorGroup;
    const bonusA = gA && fullGroups.has(gA) ? 1000 : 0;
    const bonusB = gB && fullGroups.has(gB) ? 1000 : 0;
    const priceA = BOARD_TILES[a].price ?? 0;
    const priceB = BOARD_TILES[b].price ?? 0;
    return bonusB + priceB - (bonusA + priceA);
  })[0];
}

/**
 * Choose which property a Bot should sell during Emergency Asset Sale.
 * Prioritizes cheapest non-monopoly properties first.
 */
export function chooseBotEmergencySellTile(
  bot: PlayerState,
  properties: Record<number, PropertyState>
): number | null {
  const owned = getOwnedPropertyIndices(bot.id, properties);
  if (owned.length === 0) return null;

  const fullGroups = new Set<ColorGroupId>(getOwnedColorGroups(bot.id, properties));
  return owned.sort((a, b) => {
    const gA = BOARD_TILES[a].colorGroup;
    const gB = BOARD_TILES[b].colorGroup;
    const inMonopolyA = gA && fullGroups.has(gA) ? 1 : 0;
    const inMonopolyB = gB && fullGroups.has(gB) ? 1 : 0;
    if (inMonopolyA !== inMonopolyB) return inMonopolyA - inMonopolyB;
    return (
      getSellValue(a, properties[a].level) - getSellValue(b, properties[b].level)
    );
  })[0];
}

/** Resolve any interactive Chaos card cleanly so a Bot never stalls. */
export function planBotChaosResolution(
  card: ChaosCardDef,
  bot: PlayerState,
  players: PlayerState[],
  properties: Record<number, PropertyState>,
  bombs: Record<number, { tileIndex: number }>,
  randomFn: () => number = Math.random
):
  | { action: 'execute' }
  | { action: 'swap'; targetPlayerId: number }
  | { action: 'fake_deed'; ownTileIdx: number; oppTileIdx: number }
  | { action: 'time_bomb'; tileIndex: number }
  | { action: 'free_upgrade'; tileIdx: number } {
  if (card.id === 'swap_position') {
    const targetPlayerId = chooseBotSwapTarget(bot, players, randomFn);
    if (targetPlayerId !== null) return { action: 'swap', targetPlayerId };
    return { action: 'execute' };
  }
  if (card.id === 'fake_deed') {
    const pair = chooseBotFakeDeed(bot, properties);
    if (pair) return { action: 'fake_deed', ...pair };
    return { action: 'execute' };
  }
  if (card.id === 'time_bomb') {
    const tileIndex = chooseBotBombTile(bot, players, properties, bombs, randomFn);
    if (tileIndex !== null) return { action: 'time_bomb', tileIndex };
    return { action: 'execute' };
  }
  if (card.id === 'free_upgrade') {
    const tileIdx = chooseBotFreeUpgradeTile(bot, properties);
    if (tileIdx !== null) return { action: 'free_upgrade', tileIdx };
    return { action: 'execute' };
  }
  return { action: 'execute' };
}
