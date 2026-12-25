import React, { useEffect, useState } from 'react';
import {
  ArrowLeftRight,
  ArrowUpCircle,
  Bomb,
  Bot,
  Crown,
  Flame,
  Home,
  Lock,
  Percent,
  Plane,
  RotateCcw,
  Shield,
  Sparkles,
  Zap,
} from 'lucide-react';
import {
  BOARD_TILES,
  formatMoney,
  GAME_CONSTANTS,
} from '../data/boardData';
import { ChaosCardDef } from '../data/chaosCards';
import { GlobalEventId, useLanguage } from '../context/LanguageContext';
import { useTheme } from '../context/ThemeContext';
import {
  assignFunTitles,
  getEffectivePurchasePrice,
  getOwnedPropertyIndices,
  getSellValue,
  getUpgradeCost,
  PlayerRanking,
  PlayerState,
  PropertyState,
  WinReason,
} from '../game/rules';
import { CharacterToken3D } from './CharacterToken3D';

export type PendingDecision =
  | { kind: 'buy'; tileIndex: number }
  | { kind: 'upgrade'; tileIndex: number }
  | { kind: 'maxLevel'; tileIndex: number }
  | { kind: 'jail' }
  | { kind: 'festival' }
  | { kind: 'flight' }
  | { kind: 'tax'; amount: number }
  | { kind: 'shield'; tileIndex: number; rent: number; ownerId: number }
  | { kind: 'takeover'; tileIndex: number; cost: number; ownerId: number }
  | { kind: 'bombHit'; tileIndex: number; amount: number }
  | { kind: 'chaosCard'; card: ChaosCardDef; flipKey: number };

interface CenterActionOverlayProps {
  decision: PendingDecision;
  player: PlayerState;
  players: PlayerState[];
  properties: Record<number, PropertyState>;
  globalEvent: GlobalEventId;
  onBuy: () => void;
  onUpgrade: () => void;
  onSkip: () => void;
  onJailPay: () => void;
  onJailRoll: () => void;
  onSelectFestivalTile: (tileIndex: number) => void;
  onStartFlightSelect: () => void;
  onUseShield: () => void;
  onPayRentInstead: () => void;
  onTakeover: () => void;
  onExecuteChaosCard: (card: ChaosCardDef) => void;
  onChaosSwapPosition: (targetPlayerId: number) => void;
  onChaosFakeDeed: (ownTileIdx: number, oppTileIdx: number) => void;
  onChaosFreeUpgrade: (tileIdx: number) => void;
  onChaosStartBombSelect: () => void;
  onAcknowledge: () => void;
}

export function CenterActionOverlay({
  decision,
  player,
  players,
  properties,
  globalEvent,
  onBuy,
  onUpgrade,
  onSkip,
  onJailPay,
  onJailRoll,
  onSelectFestivalTile,
  onStartFlightSelect,
  onUseShield,
  onPayRentInstead,
  onTakeover,
  onExecuteChaosCard,
  onChaosSwapPosition,
  onChaosFakeDeed,
  onChaosFreeUpgrade,
  onChaosStartBombSelect,
  onAcknowledge,
}: CenterActionOverlayProps) {
  const { language, t } = useLanguage();
  const { getTileName, getGroupMeta, getBuildingLabel } = useTheme();
  const [flipped, setFlipped] = useState(false);
  const [selectedOwnDeed, setSelectedOwnDeed] = useState<number | null>(null);

  // Trigger 3D flip animation when a Chaos card appears
  useEffect(() => {
    if (decision.kind !== 'chaosCard') return;
    setFlipped(false);
    setSelectedOwnDeed(null);
    const id = window.setTimeout(() => setFlipped(true), 120);
    return () => window.clearTimeout(id);
  }, [decision]);

  if (decision.kind === 'buy') {
    const tile = BOARD_TILES[decision.tileIndex];
    const tileCopy = getTileName(decision.tileIndex, language);
    const price = getEffectivePurchasePrice(decision.tileIndex, globalEvent);
    const canAfford = player.cash >= price;
    const groupMeta = tile.colorGroup ? getGroupMeta(tile.colorGroup, language) : null;
    const baseRent = tile.rents?.[0] ?? 0;

    return (
      <div className="arcade-modal w-full max-w-[262px] sm:max-w-[290px] rounded-[24px] overflow-hidden">
        {groupMeta && <div className="h-2.5 w-full border-b border-black/15" style={{ backgroundColor: groupMeta.hex }} />}
        <div className="p-3 sm:p-4 text-center">
          <div className="text-[10px] sm:text-[11px] font-black text-[#6a3f15] uppercase tracking-wide">
            {t.buyPromptTitle}
            {globalEvent === 'recession' && (
              <span className="ml-1 text-emerald-700 font-black">· {t.discountTag}</span>
            )}
          </div>
          <h3 className="mt-0.5 text-base sm:text-lg font-black text-[#3b2109] tracking-tight">
            {tileCopy.name}
          </h3>
          <div className="mt-2 inline-flex items-center justify-center gap-2 rounded-xl bg-amber-100/90 border border-amber-400/70 px-3 py-1 text-xs">
            <span className="font-mono font-black text-amber-800 tabular-nums">
              {formatMoney(price)}
            </span>
            <span className="text-amber-500">·</span>
            <span className="font-bold text-[#5a3514]">
              Lv.0 <span className="font-mono tabular-nums">{formatMoney(baseRent)}</span>
            </span>
          </div>
          {!canAfford && (
            <p className="mt-1.5 text-[10px] font-black text-rose-700">{t.insufficientCash}</p>
          )}
          <div className="mt-3 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onSkip}
              className="arcade-btn arcade-btn-cream rounded-xl py-2 text-xs font-black"
            >
              {t.skip}
            </button>
            <button
              type="button"
              disabled={!canAfford}
              onClick={onBuy}
              className="arcade-btn arcade-btn-emerald rounded-xl py-2 text-xs font-black disabled:opacity-45 flex items-center justify-center gap-1"
            >
              <Home className="h-3.5 w-3.5" />
              <span>{t.buy}</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (decision.kind === 'upgrade') {
    const tile = BOARD_TILES[decision.tileIndex];
    const tileCopy = getTileName(decision.tileIndex, language);
    const prop = properties[decision.tileIndex];
    const nextLv = (prop.level + 1) as 1 | 2 | 3 | 4;
    const cost = getUpgradeCost(decision.tileIndex, prop.level, globalEvent) ?? 0;
    const canAfford = player.cash >= cost;
    const nextRent = tile.rents?.[nextLv] ?? 0;
    const curLabel = getBuildingLabel(prop.level, language);
    const nextLabel = getBuildingLabel(nextLv, language);
    const groupMeta = tile.colorGroup ? getGroupMeta(tile.colorGroup, language) : null;

    return (
      <div className="arcade-modal w-full max-w-[268px] sm:max-w-[294px] rounded-[24px] overflow-hidden">
        {groupMeta && <div className="h-2.5 w-full border-b border-black/15" style={{ backgroundColor: groupMeta.hex }} />}
        <div className="p-3 sm:p-4 text-center">
          <div className="text-[10px] sm:text-[11px] font-black text-emerald-700 uppercase tracking-wide">
            {t.upgradePromptTitle}
            {globalEvent === 'recession' && (
              <span className="ml-1 text-emerald-800 font-black">· -50%</span>
            )}
          </div>
          <h3 className="mt-0.5 text-base sm:text-lg font-black text-[#3b2109] tracking-tight">
            {tileCopy.name}
          </h3>
          <div className="mt-1.5 inline-flex items-center justify-center gap-1.5 rounded-full bg-emerald-100 border border-emerald-400/70 px-2.5 py-0.5 text-[11px] font-black text-emerald-900">
            {nextLv === 4 ? (
              <Crown className="h-3.5 w-3.5 text-amber-600" />
            ) : (
              <ArrowUpCircle className="h-3.5 w-3.5 text-emerald-700" />
            )}
            <span>
              {curLabel.short} → {nextLabel.label}
            </span>
          </div>
          <div className="mt-2 flex items-center justify-center gap-2.5 text-[11px]">
            <span className="font-mono font-black text-amber-800 tabular-nums">
              {formatMoney(cost)}
            </span>
            <span className="text-amber-500">·</span>
            <span className="font-bold text-[#5a3514]">
              {t.rentWord}{' '}
              <span className="font-mono font-black tabular-nums text-[#3b2109]">{formatMoney(nextRent)}</span>
            </span>
          </div>
          {!canAfford && (
            <p className="mt-1 text-[10px] font-black text-rose-700">{t.insufficientCash}</p>
          )}
          <div className="mt-3 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onSkip}
              className="arcade-btn arcade-btn-cream rounded-xl py-2 text-xs font-black"
            >
              {t.skip}
            </button>
            <button
              type="button"
              disabled={!canAfford}
              onClick={onUpgrade}
              className="arcade-btn arcade-btn-gold rounded-xl py-2 text-xs font-black disabled:opacity-45"
            >
              {t.upgrade}
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (decision.kind === 'maxLevel') {
    const tileCopy = getTileName(decision.tileIndex, language);
    return (
      <div className="arcade-modal w-full max-w-[260px] rounded-[24px] p-4 text-center">
        <div className="mx-auto mb-1.5 flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-300 to-amber-500 border-2 border-amber-700 shadow">
          <Crown className="h-6 w-6 text-white drop-shadow" />
        </div>
        <h3 className="text-sm sm:text-base font-black text-[#3b2109]">{tileCopy.name}</h3>
        <p className="mt-1 text-[11px] font-black text-amber-800">{t.maxLevelTitle}</p>
        <p className="mt-0.5 inline-flex items-center gap-1 rounded-full bg-teal-100 border border-teal-400/70 px-2 py-0.5 text-[10px] font-black text-teal-800">
          <Shield className="h-3 w-3" />
          {t.immuneTag}
        </p>
        <button
          type="button"
          onClick={onAcknowledge}
          className="arcade-btn arcade-btn-gold mt-3 w-full rounded-xl py-2 text-xs font-black"
        >
          {t.ok}
        </button>
      </div>
    );
  }

  if (decision.kind === 'shield') {
    const tileCopy = getTileName(decision.tileIndex, language);
    const owner = players[decision.ownerId];
    return (
      <div className="arcade-modal w-full max-w-[278px] rounded-[24px] p-4 text-center">
        <div className="mx-auto mb-1.5 flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-teal-400 to-sky-500 border-2 border-teal-700 shadow">
          <Shield className="h-6 w-6 text-white" />
        </div>
        <h3 className="text-sm sm:text-base font-black text-[#3b2109]">{t.shieldTitle}</h3>
        <p className="mt-1 text-[11px] font-bold text-[#5a3514] leading-snug">
          {tileCopy.name} ({owner?.name}) ·{' '}
          <span className="font-mono font-black text-rose-700">{formatMoney(decision.rent)}</span>
        </p>
        <div className="mt-3 flex flex-col gap-2">
          <button
            type="button"
            onClick={onUseShield}
            className="arcade-btn arcade-btn-sky rounded-xl py-2 text-xs font-black"
          >
            {t.shieldUseBtn}
          </button>
          <button
            type="button"
            onClick={onPayRentInstead}
            className="arcade-btn arcade-btn-cream rounded-xl py-2 text-xs font-black"
          >
            {t.shieldPayBtn} ({formatMoney(decision.rent)})
          </button>
        </div>
      </div>
    );
  }

  if (decision.kind === 'takeover') {
    const tileCopy = getTileName(decision.tileIndex, language);
    const owner = players[decision.ownerId];
    const canAfford = player.cash >= decision.cost;
    return (
      <div className="arcade-modal w-full max-w-[278px] sm:max-w-[298px] rounded-[24px] p-4 text-center">
        <div className="mx-auto mb-1.5 flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-orange-400 to-rose-500 border-2 border-rose-700 shadow">
          <Flame className="h-6 w-6 text-white" />
        </div>
        <h3 className="text-sm sm:text-base font-black text-[#3b2109]">{t.takeoverTitle}</h3>
        <p className="mt-0.5 text-xs font-black text-amber-800">
          {tileCopy.name} ({owner?.name})
        </p>
        <p className="mt-1 text-[10.5px] font-bold text-[#6a3f15] leading-snug">{t.takeoverDesc}</p>
        <p className="mt-1.5 font-mono text-base font-black text-rose-700 tabular-nums">
          {formatMoney(decision.cost)}
        </p>
        {!canAfford && (
          <p className="mt-0.5 text-[10px] font-black text-rose-700">{t.insufficientCash}</p>
        )}
        <div className="mt-3 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={onSkip}
            className="arcade-btn arcade-btn-cream rounded-xl py-2 text-xs font-black"
          >
            {t.skip}
          </button>
          <button
            type="button"
            disabled={!canAfford}
            onClick={onTakeover}
            className="arcade-btn arcade-btn-coral rounded-xl py-2 text-xs font-black disabled:opacity-45"
          >
            {t.takeoverBtn}
          </button>
        </div>
      </div>
    );
  }

  if (decision.kind === 'bombHit') {
    const tileCopy = getTileName(decision.tileIndex, language);
    return (
      <div className="arcade-modal w-full max-w-[268px] rounded-[24px] p-4 text-center">
        <div className="mx-auto mb-1.5 flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-orange-500 to-rose-600 border-2 border-rose-800 shadow animate-bounce">
          <Bomb className="h-6 w-6 text-white" />
        </div>
        <h3 className="text-sm sm:text-base font-black text-rose-800">
          {t.bombExplodedTitle}
        </h3>
        <p className="mt-1 text-[11px] font-bold text-[#5a3514] leading-snug">
          {tileCopy.name} · {t.bombExplodedDesc}
        </p>
        <p className="mt-1.5 font-mono text-xl font-black text-rose-700 tabular-nums">
          -{formatMoney(decision.amount)}
        </p>
        <button
          type="button"
          onClick={onAcknowledge}
          className="arcade-btn arcade-btn-gold mt-3 w-full rounded-xl py-2 text-xs font-black"
        >
          {t.ok}
        </button>
      </div>
    );
  }

  if (decision.kind === 'jail') {
    const canPay = player.cash >= GAME_CONSTANTS.JAIL_FINE;
    return (
      <div className="arcade-modal w-full max-w-[274px] sm:max-w-[298px] rounded-[24px] p-4 text-center">
        <div className="mx-auto mb-1.5 flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-slate-500 to-slate-700 border-2 border-slate-800 shadow">
          <Lock className="h-5 w-5 text-amber-300" />
        </div>
        <h3 className="text-sm sm:text-base font-black text-[#3b2109]">
          {t.jailPromptTitle} ({player.jailTurns})
        </h3>
        <p className="mt-1 text-[11px] font-bold text-[#6a3f15] leading-snug">{t.jailPromptDesc}</p>
        <div className="mt-3 flex flex-col gap-2">
          <button
            type="button"
            disabled={!canPay}
            onClick={onJailPay}
            className="arcade-btn arcade-btn-cream rounded-xl py-2 text-xs font-black disabled:opacity-45"
          >
            {t.jailPayBtn}
          </button>
          <button
            type="button"
            onClick={onJailRoll}
            className="arcade-btn arcade-btn-gold rounded-xl py-2 text-xs font-black"
          >
            {t.jailRollBtn}
          </button>
        </div>
      </div>
    );
  }

  if (decision.kind === 'festival') {
    const owned = getOwnedPropertyIndices(player.id, properties);
    return (
      <div className="arcade-modal w-full max-w-[278px] sm:max-w-[304px] rounded-[24px] p-4 text-center">
        <div className="mx-auto mb-1.5 flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-pink-500 to-amber-400 border-2 border-pink-700 shadow">
          <Sparkles className="h-5 w-5 text-white" />
        </div>
        <h3 className="text-sm sm:text-base font-black text-[#3b2109]">{t.festivalPromptTitle}</h3>
        <p className="mt-1 text-[11px] font-bold text-[#6a3f15] leading-snug">
          {owned.length > 0 ? t.festivalPromptDesc : t.festivalNoProps}
        </p>
        {owned.length > 0 ? (
          <div className="mt-2.5 flex flex-wrap justify-center gap-1.5 max-h-[92px] overflow-y-auto thin-scroll">
            {owned.map((idx) => {
              const tile = BOARD_TILES[idx];
              const tileCopy = getTileName(idx, language);
              const g = tile.colorGroup ? getGroupMeta(tile.colorGroup, language) : null;
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => onSelectFestivalTile(idx)}
                  className="arcade-btn arcade-btn-cream inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1 text-[11px] font-black"
                >
                  {g && <span className="h-2.5 w-2.5 rounded-full border border-black/20" style={{ backgroundColor: g.hex }} />}
                  <span>{tileCopy.shortName}</span>
                </button>
              );
            })}
          </div>
        ) : (
          <button
            type="button"
            onClick={onSkip}
            className="arcade-btn arcade-btn-gold mt-3 w-full rounded-xl py-2 text-xs font-black"
          >
            {t.ok}
          </button>
        )}
      </div>
    );
  }

  if (decision.kind === 'flight') {
    const canAfford = player.cash >= GAME_CONSTANTS.FLIGHT_COST;
    return (
      <div className="arcade-modal w-full max-w-[268px] sm:max-w-[294px] rounded-[24px] p-4 text-center">
        <div className="mx-auto mb-1.5 flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-sky-400 to-blue-600 border-2 border-blue-800 shadow">
          <Plane className="h-5 w-5 text-white" />
        </div>
        <h3 className="text-sm sm:text-base font-black text-[#3b2109]">{t.flightPromptTitle}</h3>
        <p className="mt-1 text-[11px] font-bold text-[#6a3f15] leading-snug">{t.flightPromptDesc}</p>
        {!canAfford && (
          <p className="mt-1 text-[10px] font-black text-rose-700">{t.insufficientCash}</p>
        )}
        <div className="mt-3 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={onSkip}
            className="arcade-btn arcade-btn-cream rounded-xl py-2 text-xs font-black"
          >
            {t.skip}
          </button>
          <button
            type="button"
            disabled={!canAfford}
            onClick={onStartFlightSelect}
            className="arcade-btn arcade-btn-sky rounded-xl py-2 text-xs font-black disabled:opacity-45"
          >
            {t.fly} (100K)
          </button>
        </div>
      </div>
    );
  }

  if (decision.kind === 'chaosCard') {
    const card = decision.card;
    const copy = t.chaosCards[card.id];
    const otherActivePlayers = players.filter((p) => !p.bankrupt && p.id !== player.id);
    const ownNonLandmark = getOwnedPropertyIndices(player.id, properties).filter(
      (i) => properties[i].level < 4
    );
    const oppNonLandmark = Object.entries(properties)
      .filter(([, p]) => p.ownerId !== null && p.ownerId !== player.id && p.level < 4)
      .map(([i]) => Number(i));
    const upgradableOwn = getOwnedPropertyIndices(player.id, properties).filter(
      (i) => properties[i].level < 3
    );

    return (
      <div className="chaos-card-scene w-full max-w-[278px] sm:max-w-[304px]">
        <div
          className={`chaos-card-inner w-full min-h-[200px] sm:min-h-[220px] ${
            flipped ? 'is-flipped' : ''
          }`}
        >
          {/* Front Cover (before flip — vivid purple & gold Chaos card) */}
          <div className="chaos-card-face absolute inset-0 flex flex-col items-center justify-center rounded-[24px] border-[3px] border-amber-300 bg-gradient-to-br from-fuchsia-600 via-purple-700 to-indigo-800 p-5 shadow-[0_14px_36px_rgba(126,34,206,0.55),inset_0_2px_0_rgba(255,255,255,0.4)]">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-300/25 border-2 border-amber-200 mb-2 animate-pulse">
              <Zap className="h-9 w-9 text-amber-200 fill-amber-300" />
            </div>
            <div className="arcade-outline-text text-base font-black tracking-widest text-amber-200 uppercase">
              {t.chaosCardTitle}
            </div>
            <div className="mt-1 text-[11px] font-bold text-purple-100">{t.chaosFlipHint}</div>
          </div>

          {/* Back Revealed Face (bright cream arcade card with vivid accent frame) */}
          <div
            className="chaos-card-face chaos-card-back arcade-modal relative flex flex-col justify-between rounded-[24px] p-3.5 sm:p-4 text-center"
            style={{
              borderColor: card.accentHex,
              boxShadow: `0 6px 0 rgba(102,48,14,0.45), 0 0 28px ${card.accentHex}44, 0 18px 40px rgba(0,0,0,0.45)`,
            }}
          >
            <div>
              <div
                className="mx-auto mb-1 inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-white shadow-sm"
                style={{
                  backgroundColor: card.accentHex,
                  borderColor: 'rgba(0,0,0,0.18)',
                }}
              >
                <Zap className="h-3 w-3" />
                <span>{t.chaosCardTitle}</span>
              </div>
              <h3 className="text-sm sm:text-base font-black text-[#3b2109] tracking-tight">
                {copy.title}
              </h3>
              <p className="mt-1 text-[10.5px] sm:text-[11px] font-bold text-[#5a3514] leading-snug">
                {copy.desc}
              </p>
            </div>

            {/* Interactive sub-UI for interactive cards */}
            <div className="mt-3">
              {card.id === 'swap_position' && (
                <div className="flex flex-wrap justify-center gap-1.5">
                  {otherActivePlayers.map((target) => (
                    <button
                      key={target.id}
                      type="button"
                      onClick={() => onChaosSwapPosition(target.id)}
                      className="arcade-btn arcade-btn-sky inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-black"
                    >
                      <ArrowLeftRight className="h-3 w-3" />
                      <span>{target.name}</span>
                    </button>
                  ))}
                </div>
              )}

              {card.id === 'fake_deed' && (
                <div>
                  {ownNonLandmark.length === 0 || oppNonLandmark.length === 0 ? (
                    <button
                      type="button"
                      onClick={() => onExecuteChaosCard(card)}
                      className="arcade-btn arcade-btn-gold w-full rounded-xl py-2 text-xs font-black"
                    >
                      {t.chaosCompensation}
                    </button>
                  ) : selectedOwnDeed === null ? (
                    <div>
                      <div className="mb-1 text-[10px] font-black text-purple-800">
                        1/2 · {t.chaosPickOwnProp}
                      </div>
                      <div className="flex flex-wrap justify-center gap-1 max-h-[68px] overflow-y-auto thin-scroll">
                        {ownNonLandmark.map((idx) => (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => setSelectedOwnDeed(idx)}
                            className="arcade-btn arcade-btn-cream rounded-lg px-2 py-1 text-[10px] font-black"
                          >
                            {getTileName(idx, language).shortName}
                          </button>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <div>
                      <div className="mb-1 text-[10px] font-black text-purple-800">
                        2/2 · {t.chaosPickOppProp}
                      </div>
                      <div className="flex flex-wrap justify-center gap-1 max-h-[68px] overflow-y-auto thin-scroll">
                        {oppNonLandmark.map((idx) => (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => onChaosFakeDeed(selectedOwnDeed, idx)}
                            className="arcade-btn arcade-btn-purple rounded-lg px-2 py-1 text-[10px] font-black"
                          >
                            {getTileName(idx, language).shortName} ({players[properties[idx].ownerId!].name})
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {card.id === 'time_bomb' && (
                <button
                  type="button"
                  onClick={onChaosStartBombSelect}
                  className="arcade-btn arcade-btn-coral w-full rounded-xl py-2 text-xs font-black flex items-center justify-center gap-1.5"
                >
                  <Bomb className="h-3.5 w-3.5" />
                  <span>{t.chaosPickBombTile}</span>
                </button>
              )}

              {card.id === 'free_upgrade' && (
                <div>
                  {upgradableOwn.length === 0 ? (
                    <button
                      type="button"
                      onClick={() => onExecuteChaosCard(card)}
                      className="arcade-btn arcade-btn-gold w-full rounded-xl py-2 text-xs font-black"
                    >
                      {t.chaosCompensation}
                    </button>
                  ) : (
                    <div className="flex flex-wrap justify-center gap-1.5 max-h-[72px] overflow-y-auto thin-scroll">
                      {upgradableOwn.map((idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => onChaosFreeUpgrade(idx)}
                          className="arcade-btn arcade-btn-gold rounded-lg px-2.5 py-1 text-[10.5px] font-black"
                        >
                          {getTileName(idx, language).shortName} (Lv.{properties[idx].level}→
                          {properties[idx].level + 1})
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {!card.requiresInteraction && (
                <button
                  type="button"
                  onClick={() => onExecuteChaosCard(card)}
                  className="arcade-btn arcade-btn-gold w-full rounded-xl py-2 text-xs font-black"
                >
                  {t.apply}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Tax
  return (
    <div className="arcade-modal w-full max-w-[254px] rounded-[24px] p-4 text-center">
      <div className="mx-auto mb-1.5 flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-rose-400 to-red-600 border-2 border-red-800 shadow">
        <Percent className="h-5 w-5 text-white" />
      </div>
      <h3 className="text-sm sm:text-base font-black text-[#3b2109]">{t.taxTitle}</h3>
      <p className="mt-1 font-mono text-xl font-black text-rose-700 tabular-nums">
        -{formatMoney(decision.amount)}
      </p>
      <button
        type="button"
        onClick={onAcknowledge}
        className="arcade-btn arcade-btn-gold mt-3 w-full rounded-xl py-2 text-xs font-black"
      >
        {t.ok}
      </button>
    </div>
  );
}

interface EmergencySellModalProps {
  player: PlayerState;
  billAmount: number;
  properties: Record<number, PropertyState>;
  onSellProperty: (tileIndex: number) => void;
  onConfirmPay: () => void;
  onSurrender: () => void;
}

export function EmergencySellModal({
  player,
  billAmount,
  properties,
  onSellProperty,
  onConfirmPay,
  onSurrender,
}: EmergencySellModalProps) {
  const { language, t } = useLanguage();
  const { getTileName, getGroupMeta, getBuildingLabel } = useTheme();
  const owned = getOwnedPropertyIndices(player.id, properties);
  const canPay = player.cash >= billAmount;
  const shortfall = Math.max(0, billAmount - player.cash);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-3 sm:p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label={t.sellModalTitle}
    >
      <div className="arcade-modal flex flex-col w-full max-w-[395px] max-h-[90dvh] rounded-[28px] p-4 sm:p-5 overflow-hidden">
        <div className="text-center mb-3 shrink-0">
          <h2 className="text-lg font-black text-rose-800">{t.sellModalTitle}</h2>
          <p className="mt-1 text-xs font-bold text-[#6a3f15] leading-snug">{t.sellModalDesc}</p>
        </div>

        <div className="grid grid-cols-3 gap-2 mb-3 shrink-0">
          <div className="arcade-card rounded-xl p-2 text-center">
            <div className="text-[10px] font-bold text-[#7c4d1e]">{t.sellBillLabel}</div>
            <div className="font-mono text-xs font-black text-rose-700 tabular-nums">
              {formatMoney(billAmount)}
            </div>
          </div>
          <div className="arcade-card rounded-xl p-2 text-center">
            <div className="text-[10px] font-bold text-[#7c4d1e]">{t.sellCashLabel}</div>
            <div className="font-mono text-xs font-black text-emerald-700 tabular-nums">
              {formatMoney(player.cash)}
            </div>
          </div>
          <div className="arcade-card rounded-xl p-2 text-center">
            <div className="text-[10px] font-bold text-[#7c4d1e]">{t.sellShortLabel}</div>
            <div
              className={`font-mono text-xs font-black tabular-nums ${
                shortfall > 0 ? 'text-amber-700' : 'text-emerald-700'
              }`}
            >
              {shortfall > 0 ? formatMoney(shortfall) : '0K'}
            </div>
          </div>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain thin-scroll space-y-2 mb-3">
          {owned.length === 0 ? (
            <p className="text-center text-xs font-bold text-rose-700 py-3">{t.sellNoPropsLeft}</p>
          ) : (
            owned.map((idx) => {
              const tile = BOARD_TILES[idx];
              const tileCopy = getTileName(idx, language);
              const prop = properties[idx];
              const val = getSellValue(idx, prop.level);
              const meta = tile.colorGroup ? getGroupMeta(tile.colorGroup, language) : null;
              const lv = getBuildingLabel(prop.level, language);
              return (
                <div
                  key={idx}
                  className="arcade-card flex items-center justify-between gap-2 rounded-xl px-3 py-2"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    {meta && (
                      <span
                        className="h-3.5 w-3.5 shrink-0 rounded-full border border-black/20"
                        style={{ backgroundColor: meta.hex }}
                      />
                    )}
                    <div className="min-w-0">
                      <div className="truncate text-xs font-black text-[#3b2109]">{tileCopy.name}</div>
                      <div className="text-[10px] font-bold text-[#7c4d1e]">{lv.label}</div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onSellProperty(idx)}
                    className="arcade-btn arcade-btn-gold rounded-xl px-2.5 py-1 text-[11px] font-black shrink-0"
                  >
                    {t.sellBtn} +{formatMoney(val)}
                  </button>
                </div>
              );
            })
          )}
        </div>

        {canPay ? (
          <button
            type="button"
            onClick={onConfirmPay}
            className="arcade-btn arcade-btn-emerald w-full rounded-2xl py-3 text-sm font-black shrink-0"
          >
            {t.sellConfirmPay}
          </button>
        ) : (
          <button
            type="button"
            onClick={onSurrender}
            className="arcade-btn arcade-btn-coral w-full rounded-2xl py-3 text-sm font-black shrink-0"
          >
            {t.sellDeclareBankrupt}
          </button>
        )}
      </div>
    </div>
  );
}

interface GameOverModalProps {
  rankings: PlayerRanking[];
  winReason: WinReason;
  maxRounds: number;
  isOnline?: boolean;
  isHost?: boolean;
  onRematch?: () => void;
  onPlayAgain: () => void;
  onBackToMenu: () => void;
}

export function GameOverModal({
  rankings,
  winReason,
  maxRounds,
  isOnline = false,
  isHost = false,
  onRematch,
  onPlayAgain,
  onBackToMenu,
}: GameOverModalProps) {
  const { t } = useLanguage();
  const winner = rankings[0];
  const titlesByPlayer = assignFunTitles(rankings);

  const badgeLabel =
    winReason === 'triple_monopoly'
      ? t.podiumBadgeTriple
      : winReason === 'line_monopoly'
        ? t.podiumBadgeLine
        : winReason === 'last_standing'
          ? t.podiumBadgeLast
          : t.podiumBadgeRounds;

  const reasonDetail =
    winReason === 'triple_monopoly'
      ? t.winReasonTriple
      : winReason === 'line_monopoly'
        ? t.winReasonLine
        : winReason === 'last_standing'
          ? t.winReasonLastStanding
          : t.winReasonRounds(maxRounds);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-3 sm:p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label={t.gameOverTitle}
    >
      <div className="arcade-modal flex flex-col w-full max-w-[440px] max-h-[90dvh] rounded-[28px] p-4 sm:p-6 overflow-hidden">
        {/* Winner Header */}
        <div className="flex flex-col items-center text-center mb-3.5 shrink-0">
          <div className="arcade-ribbon-red px-4 py-1 text-[10.5px] font-black tracking-wider uppercase mb-2">
            {badgeLabel}
          </div>
          <div className="my-1 flex items-center justify-center">
            <CharacterToken3D
              avatar={winner?.player.avatar}
              playerColor={winner?.player.color}
              size="lg"
              celebrate
              showPedestal
            />
          </div>
          <h2 className="text-2xl font-black text-[#3b2109] tracking-tight flex items-center gap-1.5">
            <span>{winner?.player.name}</span>
            {winner?.player.isBot && <Bot className="h-4.5 w-4.5 text-sky-600" />}
          </h2>
          <p className="text-xs text-emerald-700 font-black mt-0.5">{reasonDetail}</p>
        </div>

        {/* Podium Rankings 1-6 */}
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain thin-scroll pr-0.5 space-y-2 mb-3">
          {rankings.map((entry, idx) => {
            const titleId = titlesByPlayer[entry.player.id] ?? 'traveler';
            const titleLabel = t.funTitles[titleId];
            const medal = idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : `#${idx + 1}`;
            return (
              <div
                key={entry.player.id}
                className={`rounded-2xl px-3 py-2 border-2 ${
                  idx === 0
                    ? 'bg-gradient-to-r from-amber-100 via-yellow-50 to-amber-100 border-amber-500 shadow-[0_3px_0_rgba(180,104,12,0.3)]'
                    : 'arcade-card'
                } ${entry.player.bankrupt ? 'opacity-60' : ''}`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="font-mono text-xs font-black text-amber-800 w-6 text-center shrink-0">
                      {medal}
                    </span>
                    <div
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 border-white shadow overflow-hidden"
                      style={{
                        background: `radial-gradient(circle at 30% 30%, ${entry.player.lightColor}, ${entry.player.color} 80%)`,
                      }}
                    >
                      <CharacterToken3D
                        avatar={entry.player.avatar}
                        playerColor={entry.player.color}
                        size="xs"
                        portraitOnly
                      />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1 min-w-0">
                        <span className="truncate text-xs sm:text-sm font-black text-[#3b2109]">
                          {entry.player.name}
                        </span>
                        {entry.player.isBot && (
                          <Bot className="h-3 w-3 text-sky-600 shrink-0" />
                        )}
                      </div>
                      <span className="inline-block mt-0.5 rounded-md bg-amber-200/80 border border-amber-500/50 px-1.5 py-[1px] text-[9.5px] font-black text-amber-900">
                        {titleLabel}
                      </span>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="font-mono text-xs sm:text-sm font-black text-amber-800 tabular-nums">
                      {formatMoney(entry.netWorth)}
                    </div>
                    <div className="text-[9px] font-mono font-bold text-[#7c4d1e] tabular-nums">
                      {entry.player.bankrupt
                        ? t.bankrupt
                        : `${formatMoney(entry.player.cash)} + ${formatMoney(entry.assetValue)}`}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Action Buttons */}
        <div className="grid grid-cols-2 gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onBackToMenu}
            className="arcade-btn arcade-btn-cream rounded-2xl py-3 text-sm font-black"
          >
            {t.backToMenu}
          </button>
          {isOnline ? (
            isHost ? (
              <button
                type="button"
                data-testid="online-rematch-btn"
                onClick={onRematch}
                className="arcade-btn arcade-btn-gold rounded-2xl py-3 text-xs sm:text-sm font-black flex items-center justify-center gap-1.5"
              >
                <RotateCcw className="h-4 w-4" />
                <span>{t.onlineRematchBtn}</span>
              </button>
            ) : (
              <div className="arcade-card flex items-center justify-center rounded-2xl px-2 py-2.5 text-[11px] font-black text-amber-800 text-center">
                {t.onlineWaitingHostRematch}
              </div>
            )
          ) : (
            <button
              type="button"
              data-start="true"
              onClick={onPlayAgain}
              className="arcade-btn arcade-btn-gold rounded-2xl py-3 text-sm font-black flex items-center justify-center gap-1.5"
            >
              <RotateCcw className="h-4 w-4" />
              <span>{t.playAgain}</span>
            </button>
          )}
        </div>

        {/* Watermark */}
        <div className="mt-3 text-center text-[9.5px] font-black tracking-[0.22em] text-[#9a6a32] uppercase shrink-0">
          {t.podiumWatermark}
        </div>
      </div>
    </div>
  );
}
