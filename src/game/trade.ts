import { BOARD_TILES, COLOR_GROUPS } from '../data/boardData';
import { TRADE_CONSTANTS, TradeOffer } from '../data/socialData';
import { PropertyState } from './rules';

/** Total invested value (land price + built upgrades) for fair trade estimates. */
export function getPropertyInvestedValue(tileIndex: number, level: number): number {
  const tile = BOARD_TILES[tileIndex];
  if (!tile || tile.type !== 'property' || !tile.price) return 0;
  let total = tile.price;
  if (tile.upgradeCosts) {
    for (let lv = 0; lv < Math.min(level, tile.upgradeCosts.length); lv++) {
      total += tile.upgradeCosts[lv];
    }
  }
  return total;
}

/** Returns all owned properties eligible for trading (non-Landmark, Lv.0..Lv.3). */
export function getTradeableProperties(
  playerId: number,
  properties: Record<number, PropertyState>
): number[] {
  const out: number[] = [];
  for (const tile of BOARD_TILES) {
    if (tile.type !== 'property') continue;
    const prop = properties[tile.index];
    if (prop && prop.ownerId === playerId && prop.level < 4) {
      out.push(tile.index);
    }
  }
  return out;
}

/** Returns owned Landmark (Lv.4) properties that are locked from trading. */
export function getLockedLandmarkProperties(
  playerId: number,
  properties: Record<number, PropertyState>
): number[] {
  const out: number[] = [];
  for (const tile of BOARD_TILES) {
    if (tile.type !== 'property') continue;
    const prop = properties[tile.index];
    if (prop && prop.ownerId === playerId && prop.level >= 4) {
      out.push(tile.index);
    }
  }
  return out;
}

/** Nominal sum of cash + invested value of selected properties. */
export function calculateTradeSideValue(
  cash: number,
  propertyIds: number[],
  properties: Record<number, PropertyState>
): number {
  let total = Math.max(0, cash);
  for (const tileIdx of propertyIds) {
    const prop = properties[tileIdx];
    total += getPropertyInvestedValue(tileIdx, prop?.level ?? 0);
  }
  return total;
}

/** Check if gaining a specific tile completes a full color block after accounting for trade swaps. */
export function wouldTileCompleteGroup(
  playerId: number,
  tileIndex: number,
  gainingIds: number[],
  losingIds: number[],
  properties: Record<number, PropertyState>
): boolean {
  const tile = BOARD_TILES[tileIndex];
  if (!tile || !tile.colorGroup) return false;
  const group = COLOR_GROUPS[tile.colorGroup];
  if (!group) return false;

  const gainSet = new Set(gainingIds);
  const loseSet = new Set(losingIds);

  return group.tileIndices.every((idx) => {
    if (loseSet.has(idx)) return false;
    if (gainSet.has(idx)) return true;
    return properties[idx]?.ownerId === playerId;
  });
}

export interface BotTradeEvaluation {
  accept: boolean;
  receivedValue: number;
  givenValue: number;
  ratio: number;
}

/**
 * Smart Bot AI trade evaluation:
 * - Properties completing Bot's color block are valued at 1.6x.
 * - Properties that would give the opponent a full color block cost 2.0x to give up.
 * - Accepts when receivedValue >= 95% of givenValue (and trade is non-empty).
 */
export function evaluateBotTradeOffer(
  offer: TradeOffer,
  properties: Record<number, PropertyState>
): BotTradeEvaluation {
  const botId = offer.toPlayerId;
  const senderId = offer.fromPlayerId;

  const hasContent =
    offer.offerCash > 0 ||
    offer.requestCash > 0 ||
    offer.offerPropertyIds.length > 0 ||
    offer.requestPropertyIds.length > 0;

  if (!hasContent) {
    return { accept: false, receivedValue: 0, givenValue: 0, ratio: 0 };
  }

  // Value Bot receives (sender's offer)
  let receivedValue = Math.max(0, offer.offerCash);
  for (const tileIdx of offer.offerPropertyIds) {
    const base = getPropertyInvestedValue(tileIdx, properties[tileIdx]?.level ?? 0);
    const completesBotSet = wouldTileCompleteGroup(
      botId,
      tileIdx,
      offer.offerPropertyIds,
      offer.requestPropertyIds,
      properties
    );
    receivedValue += completesBotSet
      ? Math.round(base * TRADE_CONSTANTS.BOT_SELF_MONOPOLY_MULT)
      : base;
  }

  // Value Bot gives away (sender's request)
  let givenValue = Math.max(0, offer.requestCash);
  for (const tileIdx of offer.requestPropertyIds) {
    const base = getPropertyInvestedValue(tileIdx, properties[tileIdx]?.level ?? 0);
    const completesSenderSet = wouldTileCompleteGroup(
      senderId,
      tileIdx,
      offer.requestPropertyIds,
      offer.offerPropertyIds,
      properties
    );
    givenValue += completesSenderSet
      ? Math.round(base * TRADE_CONSTANTS.BOT_ANTI_MONOPOLY_MULT)
      : base;
  }

  if (givenValue === 0) {
    return {
      accept: receivedValue > 0,
      receivedValue,
      givenValue,
      ratio: receivedValue > 0 ? Infinity : 0,
    };
  }

  const ratio = receivedValue / givenValue;
  return {
    accept: ratio >= TRADE_CONSTANTS.BOT_ACCEPT_RATIO,
    receivedValue,
    givenValue,
    ratio,
  };
}
