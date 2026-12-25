import test from 'node:test';
import assert from 'node:assert/strict';
import { BOARD_TILES, COLOR_GROUPS, GAME_CONSTANTS } from '../data/boardData';
import {
  BOARD_THEME_ORDER,
  BOARD_THEMES,
  getThemedBuildingLabel,
  getThemedColorGroup,
  getThemedTileCopy,
  isValidThemeId,
} from '../data/boardThemes';
import { CHAOS_CARDS, createShuffledDeck, drawChaosCard } from '../data/chaosCards';
import {
  calculateChaosAmount,
  calculateMove,
  calculatePlayerAssetValue,
  calculateRent,
  calculateRobinHoodTransfer,
  calculateTax,
  checkInstantWin,
  computeRankings,
  createInitialPlayers,
  createInitialProperties,
  findNextActivePlayerIndex,
  findQuakeTargetTile,
  getEffectivePurchasePrice,
  getSellValue,
  getTakeoverCost,
  getTotalEmergencyLiquidity,
  getUpgradeCost,
  isPlayerNearWin,
  pickNextGlobalEvent,
  playerOwnsColorGroup,
  releasePlayerProperties,
  shouldTriggerGlobalEvent,
  tickBombs,
} from './rules';

test('board has exactly 28 unique clockwise perimeter tiles', () => {
  assert.equal(BOARD_TILES.length, 28);
  const coords = new Set(BOARD_TILES.map((t) => `${t.row},${t.col}`));
  assert.equal(coords.size, 28);

  const props = BOARD_TILES.filter((t) => t.type === 'property');
  const chaos = BOARD_TILES.filter((t) => t.type === 'chaos');
  const tax = BOARD_TILES.filter((t) => t.type === 'tax');
  assert.equal(props.length, 18);
  assert.equal(chaos.length, 4);
  assert.equal(tax.length, 2);
  assert.equal(BOARD_TILES[0].type, 'start');
  assert.equal(BOARD_TILES[7].type, 'jail');
  assert.equal(BOARD_TILES[14].type, 'festival');
  assert.equal(BOARD_TILES[21].type, 'flight');
  for (const group of Object.values(COLOR_GROUPS)) {
    assert.equal(group.tileIndices.length, 3);
  }
});

test('14 unique Chaos cards draw and reshuffle cleanly', () => {
  assert.equal(CHAOS_CARDS.length, 14);
  const deck = createShuffledDeck(() => 0.3);
  assert.equal(new Set(deck).size, 14);
  const drawn = drawChaosCard([], () => 0.1);
  assert.ok(drawn.card);
  assert.equal(drawn.remainingDeck.length, 13);
});

test('movement awards START bonuses and supports backward retreat and Payday 2x', () => {
  const pass = calculateMove(25, 5);
  assert.equal(pass.newPosition, 2);
  assert.equal(pass.startBonus, GAME_CONSTANTS.PASS_START_BONUS);

  const paydayExact = calculateMove(24, 4, 'payday');
  assert.equal(paydayExact.newPosition, 0);
  assert.equal(paydayExact.startBonus, GAME_CONSTANTS.LAND_START_BONUS * 2);

  const retreat = calculateMove(1, -3);
  assert.equal(retreat.newPosition, 26);
  assert.deepEqual(retreat.path, [0, 27, 26]);
  assert.equal(retreat.startBonus, 0);
});

test('rent applies monopoly 1.5x, festival 2x, and Boom 1.5x', () => {
  const props = createInitialProperties();
  props[1] = { ownerId: 0, level: 0 };
  const baseHanoi = BOARD_TILES[1].rents![0];
  assert.equal(calculateRent(1, props, null, 'normal'), baseHanoi);
  assert.equal(calculateRent(1, props, 1, 'normal'), baseHanoi * 2);

  props[2] = { ownerId: 0, level: 0 };
  props[4] = { ownerId: 0, level: 0 };
  assert.equal(playerOwnsColorGroup(0, 'cyan', props), true);
  assert.equal(calculateRent(1, props, null, 'boom'), Math.round(baseHanoi * 1.5 * 1.5));
});

test('recession discounts purchase and upgrade costs by 50%', () => {
  assert.equal(getEffectivePurchasePrice(27, 'normal'), 550);
  assert.equal(getEffectivePurchasePrice(27, 'recession'), 275);
  assert.equal(getUpgradeCost(27, 4), null);
  assert.equal(
    getUpgradeCost(1, 0, 'recession'),
    Math.max(10, Math.round((BOARD_TILES[1].upgradeCosts![0] * 0.5) / 5) * 5)
  );
});

test('takeover is 2x investment and immune at Lv.4 LANDMARK; sell is 70%', () => {
  const base = BOARD_TILES[1].price!; // 100
  assert.equal(getTakeoverCost(1, 0), base * 2);
  assert.equal(getTakeoverCost(1, 4), null);
  assert.equal(getSellValue(1, 0), Math.round((base * 0.7) / 5) * 5);

  const players = createInitialPlayers(2, ['A', 'B']);
  const props = createInitialProperties();
  players[0].cash = 50;
  props[1] = { ownerId: 0, level: 0 };
  assert.equal(getTotalEmergencyLiquidity(players[0], props), 50 + 70);
});

test('robin hood, quake, and bomb timer behave accurately', () => {
  const players = createInitialPlayers(3, ['Rich', 'Mid', 'Poor']);
  players[0].cash = 2000;
  players[1].cash = 1000;
  players[2].cash = 200;
  const rh = calculateRobinHoodTransfer(players);
  assert.deepEqual(rh, { richestId: 0, poorestId: 2, amount: 400 });

  const props = createInitialProperties();
  props[27] = { ownerId: 1, level: 4 }; // Landmark immune to quake
  props[25] = { ownerId: 1, level: 2 }; // Eligible
  props[1] = { ownerId: 1, level: 1 }; // Eligible
  assert.equal(findQuakeTargetTile(0, players, props, () => 0), 25);

  const bombs = tickBombs({
    3: { tileIndex: 3, plantedBy: 0, turnsLeft: 1 },
    10: { tileIndex: 10, plantedBy: 0, turnsLeft: 3 },
  });
  assert.equal(bombs[3], undefined);
  assert.equal(bombs[10].turnsLeft, 2);
});

test('global events rotate every 5 rounds without immediate repeat', () => {
  assert.equal(shouldTriggerGlobalEvent(5), false);
  assert.equal(shouldTriggerGlobalEvent(6), true);
  assert.equal(shouldTriggerGlobalEvent(11), true);
  const next = pickNextGlobalEvent('boom', () => 0);
  assert.notEqual(next, 'boom');
});

test('instant win checks Triple Monopoly, Line Monopoly, and near-win alert', () => {
  const players = createInitialPlayers(2, ['A', 'B']);
  const props = createInitialProperties();

  // Line Monopoly on bottom: [1, 2, 4, 5, 6]
  for (const idx of [1, 2, 4, 5]) {
    props[idx] = { ownerId: 0, level: 0 };
  }
  assert.equal(isPlayerNearWin(0, props), true);
  assert.equal(checkInstantWin(players, props), null);
  props[6] = { ownerId: 0, level: 0 };
  assert.deepEqual(checkInstantWin(players, props), { winnerId: 0, reason: 'line_monopoly' });

  // Triple Monopoly across non-adjacent groups
  const props2 = createInitialProperties();
  for (const g of ['cyan', 'amber', 'violet'] as const) {
    for (const idx of COLOR_GROUPS[g].tileIndices) {
      props2[idx] = { ownerId: 1, level: 0 };
    }
  }
  assert.deepEqual(checkInstantWin(players, props2), { winnerId: 1, reason: 'triple_monopoly' });
});

test('tax, chaos, bankruptcy, turn skip, and rankings still hold', () => {
  assert.equal(calculateTax(1500), 150);
  assert.deepEqual(calculateChaosAmount(0.8), { isBonus: true, amount: 150 });

  const players = createInitialPlayers(3, ['A', 'B', 'C']);
  players[1].bankrupt = true;
  assert.equal(findNextActivePlayerIndex(0, players).nextIndex, 2);

  const props = createInitialProperties();
  props[27] = { ownerId: 0, level: 0 };
  assert.equal(calculatePlayerAssetValue(0, props), 550);
  const released = releasePlayerProperties(0, props, 27);
  assert.equal(released.festivalTileIndex, null);
  assert.equal(computeRankings(players, props)[0].player.id, 0);
});

import { CHILL_CHAOS_IDS } from '../data/chaosCards';
import { assignFunTitles } from './rules';
import {
  BOT_THINK_DELAY_MS,
  chooseBotBombTile,
  chooseBotEmergencySellTile,
  chooseBotFestivalTile,
  chooseBotFlightTile,
  decideBotBuy,
  decideBotJailAction,
  decideBotTakeover,
  decideBotUpgrade,
  decideBotUseShield,
  planBotChaosResolution,
} from '../engine/botAI';

test('supports 6 players with unique colors, avatars, and Bot flags', () => {
  const players = createInitialPlayers(6, ['P1', 'P2', 'P3', 'P4', 'P5', 'P6'], {
    isBotFlags: [false, true, true, true, true, true],
  });
  assert.equal(players.length, 6);
  assert.equal(new Set(players.map((p) => p.color)).size, 6);
  assert.equal(players[0].isBot, false);
  assert.equal(players[5].isBot, true);
  assert.ok(players[0].avatar.length > 0);
});

test('chill chaos deck excludes Time Bomb and Fake Deed', () => {
  const deck = createShuffledDeck(() => 0.4, 'chill');
  assert.equal(deck.includes('time_bomb'), false);
  assert.equal(deck.includes('fake_deed'), false);
  assert.equal(deck.length, CHILL_CHAOS_IDS.length);
});

test('bot AI tactical decisions and anti-freeze fallbacks work properly', () => {
  const players = createInitialPlayers(3, ['Human', 'Bot1', 'Bot2'], {
    isBotFlags: [false, true, true],
  });
  const bot = players[1];
  const props = createInitialProperties();

  // Jail decision
  bot.cash = 400;
  assert.equal(decideBotJailAction(bot, 2, 15), 'pay');
  bot.cash = 200;
  assert.equal(decideBotJailAction(bot, 2, 15), 'roll');
  assert.equal(decideBotJailAction(bot, 14, 15), 'pay');

  // Buy decision: strategic blocks or completes monopoly even if reserve < 150K
  props[1] = { ownerId: 1, level: 0 };
  props[2] = { ownerId: 1, level: 0 };
  bot.cash = 140; // Bangkok costs 140, leaves 0, completes cyan!
  assert.equal(decideBotBuy(bot, 4, props, 'normal'), true);

  // Non-strategic buy respects 150K reserve
  bot.cash = 200; // Tokyo costs 400 -> false
  assert.equal(decideBotBuy(bot, 22, props, 'normal'), false);

  // Upgrade respects safe cash buffer
  bot.cash = 600;
  assert.equal(decideBotUpgrade(bot, 1, props, 'normal'), true);

  // Takeover requires reserve >= 200 and strategic payoff
  props[5] = { ownerId: 0, level: 0 };
  props[6] = { ownerId: 0, level: 0 };
  props[8] = { ownerId: 2, level: 0 };
  bot.cash = 1000;
  assert.equal(decideBotTakeover(bot, 5, props), true);

  // Shield threshold: >=200K or >40% cash
  bot.shields = 1;
  bot.cash = 1000;
  assert.equal(decideBotUseShield(bot, 220), true);
  assert.equal(decideBotUseShield(bot, 100), false);
  bot.cash = 200;
  assert.equal(decideBotUseShield(bot, 100), true);

  // Festival picks highest rent owned property
  props[2] = { ownerId: 1, level: 2 };
  assert.equal(chooseBotFestivalTile(bot, props), 2);

  // Flight & Bomb & Emergency sell return valid non-null picks
  bot.cash = 800;
  assert.ok(chooseBotFlightTile(bot, props, 'normal', {}) !== null);
  const bombPick = chooseBotBombTile(bot, players, props, {});
  assert.ok(bombPick !== null && bombPick !== bot.position);
  // Emergency sell prefers non-monopoly cheapest property first
  props[9] = { ownerId: 1, level: 0 };
  props[4] = { ownerId: 1, level: 0 }; // now bot owns full cyan [1,2,4]
  assert.equal(chooseBotEmergencySellTile(bot, props), 9);

  // Interactive Chaos fallback never stalls
  const freeUp = planBotChaosResolution(
    { id: 'free_upgrade', category: 'positive', accentHex: '#eab308', requiresInteraction: true },
    bot,
    players,
    props,
    {}
  );
  assert.equal(freeUp.action, 'free_upgrade');
});

test('assignFunTitles gives 1 unique award title per player across 6 players', () => {
  const players = createInitialPlayers(6, ['A', 'B', 'C', 'D', 'E', 'F']);
  players[0].stats.peakCash = 4000;
  players[1].stats.rentCollected = 900;
  players[2].stats.takeoversDone = 2;
  players[3].stats.landmarksBuilt = 1;
  players[4].stats.chaosCount = 5;
  players[5].stats.timesJailed = 3;

  const props = createInitialProperties();
  const rankings = computeRankings(players, props);
  const titles = assignFunTitles(rankings);
  assert.equal(Object.keys(titles).length, 6);
  assert.equal(new Set(Object.values(titles)).size, 6);
  assert.equal(titles[0], 'tycoon');
  assert.equal(titles[1], 'rent_shark');
  assert.equal(titles[2], 'raider');
  assert.equal(titles[3], 'architect');
  assert.equal(titles[4], 'chaos_magnet');
  assert.equal(titles[5], 'jail_regular');
});

import {
  canPerformSocialAction,
  QUICK_CHATS,
  sanitizeChatMessage,
  SOCIAL_CONSTANTS,
  SOUND_EMOTES,
  THROWABLE_ITEMS,
} from '../data/socialData';

test('social hub constants match spec: 8 quick chats, 6 sound emotes, 4 throwables', () => {
  assert.equal(QUICK_CHATS.length, 8);
  assert.equal(SOUND_EMOTES.length, 6);
  assert.equal(THROWABLE_ITEMS.length, 4);
});

test('sanitizeChatMessage trims, rejects blank, caps at 150 chars, and masks profanity', () => {
  assert.equal(sanitizeChatMessage('   '), '');
  assert.equal(sanitizeChatMessage('  Halo bro!  '), 'Halo bro!');

  const longInput = 'a'.repeat(220);
  assert.equal(sanitizeChatMessage(longInput).length, SOCIAL_CONSTANTS.MAX_TEXT_LENGTH);

  const filtered = sanitizeChatMessage('dasar anjing kamu');
  assert.equal(filtered.toLowerCase().includes('anjing'), false);
  assert.equal(filtered.includes('*'), true);
});

test('canPerformSocialAction enforces 2s spam cooldown', () => {
  assert.equal(canPerformSocialAction(0, 1000), true);
  assert.equal(canPerformSocialAction(1000, 2500), false);
  assert.equal(canPerformSocialAction(1000, 3000), true);
});

import {
  calculateTradeSideValue,
  evaluateBotTradeOffer,
  getLockedLandmarkProperties,
  getPropertyInvestedValue,
  getTradeableProperties,
} from './trade';
import {
  chooseWavEncodingParams,
  encodePcmToWavBuffer,
  formatVoiceDuration,
  selectSupportedAudioMime,
} from '../utils/voiceRecorder';
import { VOICE_QUEUE_GAP_MS, VoiceQueueManager } from '../utils/voicePlayer';
import { VOICE_CONSTANTS } from '../data/socialData';

test('trade helpers exclude Lv.4 Landmarks and calculate invested property value', () => {
  const props = createInitialProperties();
  props[1] = { ownerId: 0, level: 0 }; // Hanoi: 100
  props[2] = { ownerId: 0, level: 2 }; // Manila: price + lv0 + lv1 upgrade costs
  props[4] = { ownerId: 0, level: 4 }; // Landmark: locked

  assert.deepEqual(getTradeableProperties(0, props), [1, 2]);
  assert.deepEqual(getLockedLandmarkProperties(0, props), [4]);

  const manilaExpected =
    BOARD_TILES[2].price! + BOARD_TILES[2].upgradeCosts![0] + BOARD_TILES[2].upgradeCosts![1];
  assert.equal(getPropertyInvestedValue(2, 2), manilaExpected);
  assert.equal(calculateTradeSideValue(150, [1, 2], props), 150 + BOARD_TILES[1].price! + manilaExpected);
});

test('evaluateBotTradeOffer enforces empty reject, 95% fair threshold, 1.6x self-monopoly, and 2.0x anti-monopoly', () => {
  const props = createInitialProperties();
  // Cyan group: [1, 2, 4] (Hanoi 100, Manila 120, Bangkok 140)
  // Empty trade rejected
  const empty = evaluateBotTradeOffer(
    {
      id: 't0',
      fromPlayerId: 0,
      toPlayerId: 1,
      offerCash: 0,
      offerPropertyIds: [],
      requestCash: 0,
      requestPropertyIds: [],
      status: 'pending',
      expiresAt: 1000,
    },
    props
  );
  assert.equal(empty.accept, false);

  // Fair 95% threshold: Bot gives tile 1 (100), receives 95 cash -> accepted
  props[1] = { ownerId: 1, level: 0 };
  assert.equal(
    evaluateBotTradeOffer(
      {
        id: 't1',
        fromPlayerId: 0,
        toPlayerId: 1,
        offerCash: 95,
        offerPropertyIds: [],
        requestCash: 0,
        requestPropertyIds: [1],
        status: 'pending',
        expiresAt: 1000,
      },
      props
    ).accept,
    true
  );
  // 94 cash -> rejected
  assert.equal(
    evaluateBotTradeOffer(
      {
        id: 't2',
        fromPlayerId: 0,
        toPlayerId: 1,
        offerCash: 94,
        offerPropertyIds: [],
        requestCash: 0,
        requestPropertyIds: [1],
        status: 'pending',
        expiresAt: 1000,
      },
      props
    ).accept,
    false
  );

  // 1.6x self-monopoly bonus: Bot already owns 1 & 2; sender offers 4 (140) -> valued at 224
  props[2] = { ownerId: 1, level: 0 };
  props[4] = { ownerId: 0, level: 0 };
  const selfMonopolyEval = evaluateBotTradeOffer(
    {
      id: 't3',
      fromPlayerId: 0,
      toPlayerId: 1,
      offerCash: 0,
      offerPropertyIds: [4],
      requestCash: 220,
      requestPropertyIds: [],
      status: 'pending',
      expiresAt: 1000,
    },
    props
  );
  assert.equal(selfMonopolyEval.receivedValue, 224);
  assert.equal(selfMonopolyEval.accept, true);

  // 2.0x anti-monopoly penalty: Sender owns amber [5, 6]; Bot owns 8 (180)
  // Giving 8 completes sender's monopoly -> costs 360 to Bot
  const props2 = createInitialProperties();
  props2[5] = { ownerId: 0, level: 0 };
  props2[6] = { ownerId: 0, level: 0 };
  props2[8] = { ownerId: 1, level: 0 };
  const base8 = BOARD_TILES[8].price!;
  const antiMonopolyLow = evaluateBotTradeOffer(
    {
      id: 't4',
      fromPlayerId: 0,
      toPlayerId: 1,
      offerCash: base8, // 1.0x nominal is rejected because of 2.0x penalty
      offerPropertyIds: [],
      requestCash: 0,
      requestPropertyIds: [8],
      status: 'pending',
      expiresAt: 1000,
    },
    props2
  );
  assert.equal(antiMonopolyLow.givenValue, base8 * 2);
  assert.equal(antiMonopolyLow.accept, false);

  const antiMonopolyHigh = evaluateBotTradeOffer(
    {
      id: 't5',
      fromPlayerId: 0,
      toPlayerId: 1,
      offerCash: base8 * 2,
      offerPropertyIds: [],
      requestCash: 0,
      requestPropertyIds: [8],
      status: 'pending',
      expiresAt: 1000,
    },
    props2
  );
  assert.equal(antiMonopolyHigh.accept, true);
});

test('selectSupportedAudioMime follows strict cross-device priority', () => {
  assert.equal(
    selectSupportedAudioMime(
      (m) => m === 'audio/mp4;codecs=mp4a.40.2' || m === 'audio/mp4' || m === 'audio/webm'
    ),
    'audio/mp4;codecs=mp4a.40.2'
  );
  assert.equal(
    selectSupportedAudioMime((m) => m === 'audio/mp4' || m === 'audio/webm'),
    'audio/mp4'
  );
  assert.equal(
    selectSupportedAudioMime((m) => m === 'audio/webm;codecs=opus' || m === 'audio/webm'),
    'audio/webm;codecs=opus'
  );
  assert.equal(selectSupportedAudioMime((m) => m === 'audio/webm'), 'audio/webm');
  assert.equal(selectSupportedAudioMime(() => false), '');
});

test('formatVoiceDuration formats milliseconds cleanly', () => {
  assert.equal(formatVoiceDuration(0), '0:00');
  assert.equal(formatVoiceDuration(4200), '0:04');
  assert.equal(formatVoiceDuration(10000), '0:10');
});

import { applyPointDelta, calculateMatchPointDelta, getTycoonTier } from '../utils/rankTier';
import {
  hashPassword,
  isValidUsername,
  normalizeUsername,
  sanitizeAvatarId,
  verifyPassword,
} from '../../functions/api/_db';

test('getTycoonTier maps all 6 rank brackets accurately', () => {
  assert.equal(getTycoonTier(500).id, 'rookie');
  assert.equal(getTycoonTier(1099).id, 'rookie');
  assert.equal(getTycoonTier(1100).id, 'merchant');
  assert.equal(getTycoonTier(1299).id, 'merchant');
  assert.equal(getTycoonTier(1300).id, 'broker');
  assert.equal(getTycoonTier(1499).id, 'broker');
  assert.equal(getTycoonTier(1500).id, 'mogul');
  assert.equal(getTycoonTier(1699).id, 'mogul');
  assert.equal(getTycoonTier(1700).id, 'tycoon');
  assert.equal(getTycoonTier(1999).id, 'tycoon');
  assert.equal(getTycoonTier(2000).id, 'grand_sultan');
  assert.equal(getTycoonTier(2500).progressPercent, 100);
});

test('match point deltas apply +35/+10/-15 with minimum floor 500', () => {
  assert.equal(calculateMatchPointDelta(1), 35);
  assert.equal(calculateMatchPointDelta(2), 10);
  assert.equal(calculateMatchPointDelta(3), -15);
  assert.equal(applyPointDelta(1000, 35), 1035);
  assert.equal(applyPointDelta(505, -15), 500);
});

test('auth crypto helpers salt, hash, verify passwords, and validate username/avatar', async () => {
  const h1 = await hashPassword('sultan123');
  const h2 = await hashPassword('sultan123');
  assert.notEqual(h1, h2); // unique random salt per hash
  assert.equal(await verifyPassword('sultan123', h1), true);
  assert.equal(await verifyPassword('wrongpass', h1), false);

  assert.equal(normalizeUsername('  Sultan_99 '), 'sultan_99');
  assert.equal(isValidUsername('sultan_99'), true);
  assert.equal(isValidUsername('ab'), false);
  assert.equal(isValidUsername('bad name!'), false);
  assert.equal(sanitizeAvatarId('dragon'), 'dragon');
  assert.equal(sanitizeAvatarId('invalid_avatar'), 'sultan');
});

import {
  buildInitialOnlineState,
  buildOnlineInviteUrl,
  canControlCurrentTurn,
  canHostDriveBot,
  computeTurnRemainingSec,
  extractRoomCodeFromSearch,
  generateRoomCode,
  getLocalPlayerSlotId,
  isValidRoomCode,
  normalizeRoomCode,
  ROOM_CONSTANTS,
  RoomSlot,
  shouldReplayAction,
  shouldReplayDiceRoll,
} from './onlineRoom';

test('room code normalization, validation, and generation follow 6-char uppercase spec', () => {
  const code = generateRoomCode(() => 0.25);
  assert.equal(code.length, 6);
  assert.equal(isValidRoomCode(code), true);
  assert.equal(normalizeRoomCode(' k7-m9!xp2 '), 'K7M9XP');
  assert.equal(isValidRoomCode('abc12'), false);
  assert.equal(isValidRoomCode('k7m9xp'), true);
});

test('invite URL builder and ?room= query extractor handle valid and invalid links', () => {
  const url = buildOnlineInviteUrl('https://kastilpoly.pages.dev/', 'ab34xy');
  assert.equal(url, 'https://kastilpoly.pages.dev/?room=AB34XY');
  assert.equal(extractRoomCodeFromSearch('?foo=1&room=ab34xy'), 'AB34XY');
  assert.equal(extractRoomCodeFromSearch('?room=bad'), null);
  assert.equal(extractRoomCodeFromSearch(''), null);
});

test('buildInitialOnlineState maps 2-6 slots, userIds, avatars, and Bot flags', () => {
  const slots: RoomSlot[] = [
    { userId: 'u1', displayName: 'Sultan', avatarId: 'sultan', points: 1200, isBot: false, isHost: true, joinedAt: 1 },
    { userId: 'bot1', displayName: 'Bot Rubah', avatarId: 'fox', points: 1000, isBot: true, isHost: false, joinedAt: 2 },
    { userId: 'u2', displayName: 'Ratu', avatarId: 'princess', points: 1400, isBot: false, isHost: false, joinedAt: 3 },
  ];
  const st = buildInitialOnlineState(slots, 25, 'chill', 50000);
  assert.equal(st.players.length, 3);
  assert.equal(st.players[0].userId, 'u1');
  assert.equal(st.players[1].isBot, true);
  assert.equal(st.players[2].userId, 'u2');
  assert.equal(st.maxRounds, 25);
  assert.equal(st.chaosMode, 'chill');
  assert.equal(st.turnStartedAt, 50000);
  assert.equal(st.winnerId, null);
});

test('computeTurnRemainingSec counts down from 35s and clamps at zero', () => {
  assert.equal(computeTurnRemainingSec(10000, 10000), ROOM_CONSTANTS.TURN_TIMEOUT_SEC);
  assert.equal(computeTurnRemainingSec(10000, 20000), ROOM_CONSTANTS.TURN_TIMEOUT_SEC - 10);
  assert.equal(computeTurnRemainingSec(10000, 90000), 0);
});

test('turn lock, host bot driver, and action replay deduplication behave safely', () => {
  const players = createInitialPlayers(3, ['Host', 'Guest', 'Bot'], {
    isBotFlags: [false, false, true],
    userIds: ['u_host', 'u_guest', 'bot_1'],
  });
  assert.equal(getLocalPlayerSlotId(players, 'u_guest'), 1);
  assert.equal(canControlCurrentTurn(players, 0, 'u_host'), true);
  assert.equal(canControlCurrentTurn(players, 0, 'u_guest'), false);
  assert.equal(canControlCurrentTurn(players, 2, 'u_host'), false);

  // Bot turn (index 2): host drives Bot, guest does not
  assert.equal(canHostDriveBot(players, 2, 'u_host', 'u_host'), true);
  assert.equal(canHostDriveBot(players, 2, 'u_guest', 'u_host'), false);

  // If host is bankrupt, first active human takes over Bot driving
  players[0].bankrupt = true;
  assert.equal(canHostDriveBot(players, 2, 'u_guest', 'u_host'), true);

  const seen = new Set<string>(['act_1']);
  assert.equal(shouldReplayAction({ actionId: 'act_1', type: 'roll', actorId: 0, createdAt: 1 }, seen), false);
  assert.equal(shouldReplayAction({ actionId: 'act_2', type: 'roll', actorId: 0, createdAt: 2 }, seen), true);
  assert.equal(shouldReplayAction(null, seen), false);
});

import fs from 'node:fs';
import path from 'node:path';
import {
  attachCapacitorBackListener,
  DOUBLE_BACK_EXIT_MS,
  exitCapacitorApp,
  isCapacitorNative,
  resolveBackAction,
} from '../utils/systemBack';

test('resolveBackAction enforces strict 5-level back navigation priority & 2s double-tap native exit', () => {
  // Priority 1: Open modal always wins over any screen
  assert.deepEqual(
    resolveBackAction({
      hasOpenModal: true,
      screen: 'playing',
      isNativeCapacitor: true,
      lastBackPressAt: null,
      now: 1000,
    }),
    { action: 'close_modal' }
  );

  // Priority 2: Match arena shows exit confirmation (never leaves directly)
  assert.deepEqual(
    resolveBackAction({
      hasOpenModal: false,
      screen: 'playing',
      isNativeCapacitor: false,
      lastBackPressAt: null,
      now: 1000,
    }),
    { action: 'confirm_exit_match' }
  );

  // Priority 3: Online Waiting Room leaves/cancels back to Lobby
  assert.deepEqual(
    resolveBackAction({
      hasOpenModal: false,
      screen: 'waiting',
      isNativeCapacitor: false,
      lastBackPressAt: null,
      now: 1000,
    }),
    { action: 'leave_waiting_room' }
  );

  // Priority 4: Online Lobby & Podium return to Main Menu
  assert.deepEqual(
    resolveBackAction({
      hasOpenModal: false,
      screen: 'lobby',
      isNativeCapacitor: false,
      lastBackPressAt: null,
      now: 1000,
    }),
    { action: 'return_to_menu' }
  );
  assert.deepEqual(
    resolveBackAction({
      hasOpenModal: false,
      screen: 'gameover',
      isNativeCapacitor: false,
      lastBackPressAt: null,
      now: 1000,
    }),
    { action: 'return_to_menu' }
  );

  // Priority 5: Main Menu on browser returns noop; on Capacitor APK enforces 2s double-tap exit
  assert.deepEqual(
    resolveBackAction({
      hasOpenModal: false,
      screen: 'title',
      isNativeCapacitor: false,
      lastBackPressAt: null,
      now: 1000,
    }),
    { action: 'noop' }
  );

  assert.deepEqual(
    resolveBackAction({
      hasOpenModal: false,
      screen: 'title',
      isNativeCapacitor: true,
      lastBackPressAt: null,
      now: 5000,
    }),
    { action: 'prompt_exit_again', nextLastBackPressAt: 5000 }
  );

  // Second press within 2000ms exits native APK
  assert.deepEqual(
    resolveBackAction({
      hasOpenModal: false,
      screen: 'title',
      isNativeCapacitor: true,
      lastBackPressAt: 5000,
      now: 5000 + DOUBLE_BACK_EXIT_MS - 100,
    }),
    { action: 'exit_native_app' }
  );

  // Second press after >2000ms resets prompt instead of exiting
  assert.deepEqual(
    resolveBackAction({
      hasOpenModal: false,
      screen: 'title',
      isNativeCapacitor: true,
      lastBackPressAt: 5000,
      now: 5000 + DOUBLE_BACK_EXIT_MS + 1,
    }),
    { action: 'prompt_exit_again', nextLastBackPressAt: 5000 + DOUBLE_BACK_EXIT_MS + 1 }
  );
});

test('optional Capacitor bridge works safely when absent or mocked', () => {
  assert.equal(isCapacitorNative({}), false);
  assert.equal(exitCapacitorApp({}), false);

  let exited = false;
  let listenerFired = false;
  let removed = false;
  const callbacks: Array<() => void> = [];

  const mockWin = {
    Capacitor: {
      isNativePlatform: () => true,
      Plugins: {
        App: {
          exitApp: () => {
            exited = true;
          },
          addListener: (_ev: string, cb: () => void) => {
            callbacks.push(cb);
            return {
              remove: () => {
                removed = true;
              },
            };
          },
        },
      },
    },
  };

  assert.equal(isCapacitorNative(mockWin), true);
  const cleanup = attachCapacitorBackListener(() => {
    listenerFired = true;
  }, mockWin);
  assert.equal(callbacks.length, 1);
  callbacks[0]();
  assert.equal(listenerFired, true);
  assert.equal(exitCapacitorApp(mockWin), true);
  assert.equal(exited, true);
  cleanup();
  assert.equal(removed, true);
});

test('PWA manifest, service worker /api/ bypass, and PNG icons are configured', () => {
  const root = process.cwd();
  const manifestRaw = fs.readFileSync(path.join(root, 'public/manifest.json'), 'utf8');
  const manifest = JSON.parse(manifestRaw) as {
    name: string;
    short_name: string;
    display: string;
    background_color: string;
    theme_color: string;
    icons: Array<{ src: string; sizes: string; purpose?: string }>;
  };

  assert.equal(manifest.name, 'Kastil Poly by MARK ONE');
  assert.equal(manifest.short_name, 'Kastil Poly');
  assert.equal(manifest.display, 'standalone');
  assert.equal(manifest.background_color, '#0b101d');
  assert.equal(manifest.theme_color, '#1a2234');
  assert.ok(manifest.icons.some((i) => i.src === '/icon-192.png' && i.sizes === '192x192'));
  assert.ok(
    manifest.icons.some(
      (i) => i.src === '/icon-512.png' && i.sizes === '512x512' && i.purpose?.includes('maskable')
    )
  );

  const swCode = fs.readFileSync(path.join(root, 'public/sw.js'), 'utf8');
  assert.ok(swCode.includes("CACHE_NAME = 'kastil-poly-v7'"));
  assert.ok(swCode.includes("'/api/'"));

  const png192 = fs.readFileSync(path.join(root, 'public/icon-192.png'));
  const png512 = fs.readFileSync(path.join(root, 'public/icon-512.png'));
  // PNG magic header check
  assert.deepEqual([...png192.subarray(0, 4)], [137, 80, 78, 71]);
  assert.deepEqual([...png512.subarray(0, 4)], [137, 80, 78, 71]);
});

test('VoiceQueueManager maintains FIFO playback order, dedupes, and supports prependFront', () => {
  const q = new VoiceQueueManager<{ id: string }>();
  assert.equal(VOICE_QUEUE_GAP_MS, 150);
  assert.equal(q.enqueue({ id: 'v1' }), true);
  assert.equal(q.enqueue({ id: 'v1' }), false); // dedupe queued
  assert.equal(q.enqueue({ id: 'v2' }), true);
  assert.equal(q.enqueue({ id: 'v3' }), true);
  assert.equal(q.size(), 3);

  const first = q.shiftNext();
  assert.equal(first?.id, 'v1');
  assert.equal(q.getCurrent()?.id, 'v1');
  assert.equal(q.enqueue({ id: 'v1' }), false); // dedupe currently playing

  // Prepend blocked item back to front without losing queued items behind it
  q.prependFront({ id: 'v1' });
  assert.equal(q.getCurrent(), null);
  assert.equal(q.peek()?.id, 'v1');
  assert.equal(q.size(), 3);

  assert.equal(q.shiftNext()?.id, 'v1');
  q.finishCurrent();
  assert.equal(q.shiftNext()?.id, 'v2');
  q.finishCurrent();
  assert.equal(q.shiftNext()?.id, 'v3');
  q.clear();
  assert.equal(q.getCurrent(), null);
  assert.equal(q.size(), 0);
});

test('iOS PTT constants and lightweight Mono WAV encoder stay within payload limits', () => {
  assert.equal(VOICE_CONSTANTS.MIN_DURATION_MS, 350);
  assert.equal(VOICE_CONSTANTS.TAIL_BUFFER_MS, 280);

  // 2s clip fits cleanly at 16kHz 16-bit
  assert.deepEqual(chooseWavEncodingParams(2), { sampleRate: 16000, bitDepth: 16 });
  // 5s clip steps down to 12kHz 16-bit
  assert.deepEqual(chooseWavEncodingParams(5), { sampleRate: 12000, bitDepth: 16 });
  // 10s clip steps down to 12kHz 8-bit (< 195 KB base64)
  assert.deepEqual(chooseWavEncodingParams(10), { sampleRate: 12000, bitDepth: 8 });

  const samples = new Float32Array([0, 0.5, -0.5, 1, -1]);
  const wav16 = encodePcmToWavBuffer(samples, 16000, 16);
  const view16 = new DataView(wav16);
  assert.equal(wav16.byteLength, 44 + samples.length * 2);
  assert.equal(String.fromCharCode(view16.getUint8(0), view16.getUint8(1), view16.getUint8(2), view16.getUint8(3)), 'RIFF');
  assert.equal(String.fromCharCode(view16.getUint8(8), view16.getUint8(9), view16.getUint8(10), view16.getUint8(11)), 'WAVE');
  assert.equal(view16.getUint16(22, true), 1); // mono
  assert.equal(view16.getUint32(24, true), 16000);
  assert.equal(view16.getUint16(34, true), 16);

  const wav8 = encodePcmToWavBuffer(samples, 12000, 8);
  const view8 = new DataView(wav8);
  assert.equal(wav8.byteLength, 44 + samples.length);
  assert.equal(view8.getUint16(34, true), 8);
});

test('All 4 board themes define complete localized tiles, color groups, and buildings with invariant indices', () => {
  assert.deepEqual(BOARD_THEME_ORDER, ['world_tour', 'fantasy', 'futuristic', 'western']);
  assert.equal(isValidThemeId('fantasy'), true);
  assert.equal(isValidThemeId('unknown'), false);
  assert.equal(isValidThemeId(null), false);

  const groupIds = Object.keys(COLOR_GROUPS) as Array<keyof typeof COLOR_GROUPS>;

  for (const themeId of BOARD_THEME_ORDER) {
    const theme = BOARD_THEMES[themeId];
    assert.ok(theme.nameId.length > 0 && theme.nameEn.length > 0);
    assert.ok(theme.feltBackground.length > 0);
    assert.ok(theme.boardEdgeBg.length > 0);

    for (const tile of BOARD_TILES) {
      const idCopy = getThemedTileCopy(themeId, tile.index, 'id');
      const enCopy = getThemedTileCopy(themeId, tile.index, 'en');
      assert.ok(idCopy.name.trim().length > 0, `${themeId} tile ${tile.index} id name`);
      assert.ok(idCopy.shortName.trim().length > 0, `${themeId} tile ${tile.index} id short`);
      assert.ok(enCopy.name.trim().length > 0, `${themeId} tile ${tile.index} en name`);
      assert.ok(enCopy.shortName.trim().length > 0, `${themeId} tile ${tile.index} en short`);
    }

    for (const gid of groupIds) {
      const gIdMeta = getThemedColorGroup(themeId, gid, 'id');
      const gEnMeta = getThemedColorGroup(themeId, gid, 'en');
      assert.match(gIdMeta.hex, /^#[0-9a-fA-F]{6}$/);
      assert.ok(gIdMeta.label.trim().length > 0);
      assert.ok(gEnMeta.label.trim().length > 0);
    }

    for (const lv of [0, 1, 2, 3, 4] as const) {
      const bId = getThemedBuildingLabel(themeId, lv, 'id');
      const bEn = getThemedBuildingLabel(themeId, lv, 'en');
      assert.ok(bId.label.trim().length > 0 && bId.short.trim().length > 0);
      assert.ok(bEn.label.trim().length > 0 && bEn.short.trim().length > 0);
    }
  }

  // Distinct thematic identity on tile 1 (Bangkok vs Village vs Capsule vs Trading Post)
  assert.notEqual(
    getThemedTileCopy('world_tour', 1, 'en').name,
    getThemedTileCopy('fantasy', 1, 'en').name
  );
  assert.notEqual(
    getThemedTileCopy('futuristic', 1, 'en').name,
    getThemedTileCopy('western', 1, 'en').name
  );
});

test('BOT_THINK_DELAY_MS is 700ms and shouldReplayDiceRoll prevents stale dice re-spins', () => {
  assert.equal(BOT_THINK_DELAY_MS, 700);

  const seen = new Set<string>(['act_seen']);
  assert.equal(shouldReplayDiceRoll(null, null, seen), false);
  assert.equal(shouldReplayDiceRoll(undefined, null, seen), false);

  // Fresh roll with valid 2-dice tuple replays once
  assert.equal(
    shouldReplayDiceRoll(
      { actionId: 'roll_1', type: 'roll', actorId: 0, dice: [3, 5], createdAt: 100 },
      null,
      seen
    ),
    true
  );

  // Same lastRollActionId never replays even if not in general seen set
  assert.equal(
    shouldReplayDiceRoll(
      { actionId: 'roll_1', type: 'roll', actorId: 0, dice: [3, 5], createdAt: 100 },
      'roll_1',
      seen
    ),
    false
  );

  // Already-seen actionId never replays
  assert.equal(
    shouldReplayDiceRoll(
      { actionId: 'act_seen', type: 'roll', actorId: 0, dice: [2, 6], createdAt: 101 },
      null,
      seen
    ),
    false
  );

  // Non-roll action types never trigger dice spin even if dice field happens to be present
  for (const nonRollType of ['buy', 'upgrade', 'skip', 'chaos', 'chaos_done', 'end_turn', 'pass_turn'] as const) {
    assert.equal(
      shouldReplayDiceRoll(
        { actionId: `act_${nonRollType}`, type: nonRollType, actorId: 0, dice: [4, 4], createdAt: 102 },
        null,
        seen
      ),
      false,
      `non-roll type ${nonRollType} must not replay dice`
    );
  }

  // Missing or malformed dice tuple never replays
  assert.equal(
    shouldReplayDiceRoll(
      { actionId: 'roll_no_dice', type: 'roll', actorId: 0, createdAt: 103 },
      null,
      seen
    ),
    false
  );
});

import { computeBoardSize, computeViewportLayout } from '../hooks/useViewportLayout';

test('computeViewportLayout classifies HP, Tablet, and Desktop orientations accurately', () => {
  // HP Portrait (390×844)
  const hpPort = computeViewportLayout(390, 844);
  assert.equal(hpPort.isHorizontal, false);
  assert.equal(hpPort.isPortrait, true);
  assert.equal(hpPort.isWideDesktop, false);
  assert.equal(hpPort.isShortScreen, false);

  // HP Landscape (844×390)
  const hpLand = computeViewportLayout(844, 390);
  assert.equal(hpLand.isHorizontal, true);
  assert.equal(hpLand.isPortrait, false);
  assert.equal(hpLand.isWideDesktop, false);
  assert.equal(hpLand.isShortScreen, true);
  assert.equal(hpLand.isCompactLandscapeMenu, true);

  // Tablet Portrait (768×1024)
  const tabPort = computeViewportLayout(768, 1024);
  assert.equal(tabPort.isHorizontal, false);
  assert.equal(tabPort.isPortrait, true);
  assert.equal(tabPort.isCompactLandscapeMenu, false);

  // Tablet Landscape (1024×768)
  const tabLand = computeViewportLayout(1024, 768);
  assert.equal(tabLand.isHorizontal, true);
  assert.equal(tabLand.isWideDesktop, false);
  assert.equal(tabLand.isShortScreen, false);
  assert.equal(tabLand.isCompactLandscapeMenu, true);

  // Large Tablet Landscape (1180×820)
  const tabBig = computeViewportLayout(1180, 820);
  assert.equal(tabBig.isHorizontal, true);
  assert.equal(tabBig.isWideDesktop, false);
  assert.equal(tabBig.isCompactLandscapeMenu, false);

  // Short Landscape (900×600)
  const shortLand = computeViewportLayout(900, 600);
  assert.equal(shortLand.isHorizontal, true);
  assert.equal(shortLand.isShortScreen, true);
  assert.equal(shortLand.isCompactLandscapeMenu, true);

  // Desktop (1440×900)
  const desk = computeViewportLayout(1440, 900);
  assert.equal(desk.isHorizontal, true);
  assert.equal(desk.isWideDesktop, true);
  assert.equal(desk.isShortScreen, false);
  assert.equal(desk.isCompactLandscapeMenu, false);
});

test('computeBoardSize fits 2D (0.98) and 3D (0.92) boards safely inside container', () => {
  assert.equal(computeBoardSize(0, 500, false), 0);
  assert.equal(computeBoardSize(500, 0, true), 0);
  assert.equal(computeBoardSize(600, 400, false), 392); // 400 * 0.98
  assert.equal(computeBoardSize(600, 400, true), 368); // 400 * 0.92
  assert.equal(computeBoardSize(120, 120, true), 160); // minimum clamp
});


