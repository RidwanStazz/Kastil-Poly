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
  Trophy,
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
      <div className="w-full max-w-[260px] sm:max-w-[285px] rounded-2xl overflow-hidden bg-[#101828]/95 border border-white/20 shadow-[0_18px_42px_rgba(0,0,0,0.65)]">
        {groupMeta && <div className="h-1.5 w-full" style={{ backgroundColor: groupMeta.hex }} />}
        <div className="p-3 sm:p-4 text-center">
          <div className="text-[10px] sm:text-[11px] font-semibold text-slate-300">
            {t.buyPromptTitle}
            {globalEvent === 'recession' && (
              <span className="ml-1 text-emerald-300 font-bold">· {t.discountTag}</span>
            )}
          </div>
          <h3 className="mt-0.5 text-base sm:text-lg font-extrabold text-white tracking-tight">
            {tileCopy.name}
          </h3>
          <div className="mt-2 flex items-center justify-center gap-3 text-xs">
            <span className="font-mono font-bold text-amber-300 tabular-nums">
              {formatMoney(price)}
            </span>
            <span className="text-slate-500">·</span>
            <span className="text-slate-300">
              Lv.0 <span className="font-mono tabular-nums">{formatMoney(baseRent)}</span>
            </span>
          </div>
          {!canAfford && (
            <p className="mt-1.5 text-[10px] font-semibold text-rose-300">{t.insufficientCash}</p>
          )}
          <div className="mt-3 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onSkip}
              className="rounded-xl border border-white/15 bg-white/10 py-2 text-xs font-bold text-slate-200 hover:bg-white/15 active:scale-[0.97] transition"
            >
              {t.skip}
            </button>
            <button
              type="button"
              disabled={!canAfford}
              onClick={onBuy}
              className="gold-cta rounded-xl py-2 text-xs font-extrabold disabled:opacity-40 transition flex items-center justify-center gap-1"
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
      <div className="w-full max-w-[265px] sm:max-w-[290px] rounded-2xl overflow-hidden bg-[#101828]/95 border border-white/20 shadow-[0_18px_42px_rgba(0,0,0,0.65)]">
        {groupMeta && <div className="h-1.5 w-full" style={{ backgroundColor: groupMeta.hex }} />}
        <div className="p-3 sm:p-4 text-center">
          <div className="text-[10px] sm:text-[11px] font-semibold text-emerald-300">
            {t.upgradePromptTitle}
            {globalEvent === 'recession' && (
              <span className="ml-1 text-emerald-200 font-bold">· -50%</span>
            )}
          </div>
          <h3 className="mt-0.5 text-base sm:text-lg font-extrabold text-white tracking-tight">
            {tileCopy.name}
          </h3>
          <div className="mt-1.5 flex items-center justify-center gap-1.5 text-xs font-semibold text-amber-200">
            {nextLv === 4 ? (
              <Crown className="h-3.5 w-3.5 text-amber-300" />
            ) : (
              <ArrowUpCircle className="h-3.5 w-3.5 text-emerald-300" />
            )}
            <span>
              {curLabel.short} → {nextLabel.label}
            </span>
          </div>
          <div className="mt-1.5 flex items-center justify-center gap-3 text-[11px]">
            <span className="font-mono font-bold text-amber-300 tabular-nums">
              {formatMoney(cost)}
            </span>
            <span className="text-slate-500">·</span>
            <span className="text-slate-300">
              {t.rentWord}{' '}
              <span className="font-mono tabular-nums text-white">{formatMoney(nextRent)}</span>
            </span>
          </div>
          {!canAfford && (
            <p className="mt-1 text-[10px] font-semibold text-rose-300">{t.insufficientCash}</p>
          )}
          <div className="mt-3 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onSkip}
              className="rounded-xl border border-white/15 bg-white/10 py-2 text-xs font-bold text-slate-200 hover:bg-white/15 active:scale-[0.97] transition"
            >
              {t.skip}
            </button>
            <button
              type="button"
              disabled={!canAfford}
              onClick={onUpgrade}
              className="gold-cta rounded-xl py-2 text-xs font-extrabold disabled:opacity-40 transition"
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
      <div className="w-full max-w-[255px] rounded-2xl p-3.5 text-center bg-[#101828]/95 border border-amber-300/35 shadow-[0_18px_42px_rgba(0,0,0,0.65)]">
        <div className="mx-auto mb-1 flex items-center justify-center gap-1">
          <Crown className="h-5 w-5 text-amber-300" />
          <Shield className="h-4 w-4 text-teal-300" />
        </div>
        <h3 className="text-sm sm:text-base font-extrabold text-white">{tileCopy.name}</h3>
        <p className="mt-1 text-[11px] text-amber-200 font-semibold">{t.maxLevelTitle}</p>
        <p className="mt-0.5 text-[10px] text-slate-400">{t.immuneTag}</p>
        <button
          type="button"
          onClick={onAcknowledge}
          className="gold-cta mt-3 w-full rounded-xl py-2 text-xs font-extrabold"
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
      <div className="w-full max-w-[275px] rounded-2xl p-3.5 sm:p-4 text-center bg-[#101828]/95 border border-teal-400/45 shadow-[0_18px_42px_rgba(0,0,0,0.65)]">
        <Shield className="mx-auto h-6 w-6 text-teal-300 mb-1" />
        <h3 className="text-sm sm:text-base font-extrabold text-white">{t.shieldTitle}</h3>
        <p className="mt-1 text-[11px] text-slate-300 leading-snug">
          {tileCopy.name} ({owner?.name}) ·{' '}
          <span className="font-mono font-bold text-rose-300">{formatMoney(decision.rent)}</span>
        </p>
        <div className="mt-3 flex flex-col gap-2">
          <button
            type="button"
            onClick={onUseShield}
            className="rounded-xl bg-gradient-to-r from-teal-400 to-cyan-400 py-2 text-xs font-extrabold text-slate-950 hover:brightness-110 active:scale-[0.97] transition"
          >
            {t.shieldUseBtn}
          </button>
          <button
            type="button"
            onClick={onPayRentInstead}
            className="rounded-xl border border-white/15 bg-white/10 py-2 text-xs font-bold text-slate-200 hover:bg-white/15 active:scale-[0.97] transition"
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
      <div className="w-full max-w-[275px] sm:max-w-[295px] rounded-2xl p-3.5 sm:p-4 text-center bg-[#101828]/95 border border-orange-400/50 shadow-[0_18px_42px_rgba(0,0,0,0.7)]">
        <Flame className="mx-auto h-6 w-6 text-orange-400 mb-1" />
        <h3 className="text-sm sm:text-base font-extrabold text-white">{t.takeoverTitle}</h3>
        <p className="mt-0.5 text-xs font-bold text-amber-200">
          {tileCopy.name} ({owner?.name})
        </p>
        <p className="mt-1 text-[10.5px] text-slate-300 leading-snug">{t.takeoverDesc}</p>
        <p className="mt-1.5 font-mono text-base font-extrabold text-orange-300 tabular-nums">
          {formatMoney(decision.cost)}
        </p>
        {!canAfford && (
          <p className="mt-0.5 text-[10px] font-semibold text-rose-300">{t.insufficientCash}</p>
        )}
        <div className="mt-3 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={onSkip}
            className="rounded-xl border border-white/15 bg-white/10 py-2 text-xs font-bold text-slate-200 hover:bg-white/15 active:scale-[0.97] transition"
          >
            {t.skip}
          </button>
          <button
            type="button"
            disabled={!canAfford}
            onClick={onTakeover}
            className="rounded-xl bg-gradient-to-r from-orange-500 via-amber-500 to-rose-500 py-2 text-xs font-extrabold text-white shadow-lg disabled:opacity-40 active:scale-[0.97] transition"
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
      <div className="w-full max-w-[265px] rounded-2xl p-3.5 sm:p-4 text-center bg-[#1c1010]/95 border border-orange-500/65 shadow-[0_18px_46px_rgba(239,68,68,0.45)]">
        <Bomb className="mx-auto h-7 w-7 text-orange-400 mb-1 animate-bounce" />
        <h3 className="text-sm sm:text-base font-extrabold text-orange-200">
          {t.bombExplodedTitle}
        </h3>
        <p className="mt-1 text-[11px] text-slate-200 leading-snug">
          {tileCopy.name} · {t.bombExplodedDesc}
        </p>
        <p className="mt-1.5 font-mono text-xl font-extrabold text-rose-400 tabular-nums">
          -{formatMoney(decision.amount)}
        </p>
        <button
          type="button"
          onClick={onAcknowledge}
          className="gold-cta mt-3 w-full rounded-xl py-2 text-xs font-extrabold"
        >
          {t.ok}
        </button>
      </div>
    );
  }

  if (decision.kind === 'jail') {
    const canPay = player.cash >= GAME_CONSTANTS.JAIL_FINE;
    return (
      <div className="w-full max-w-[270px] sm:max-w-[295px] rounded-2xl p-3.5 sm:p-4 text-center bg-[#101828]/95 border border-white/20 shadow-[0_18px_42px_rgba(0,0,0,0.65)]">
        <Lock className="mx-auto h-5 w-5 sm:h-6 sm:w-6 text-amber-300 mb-1" />
        <h3 className="text-sm sm:text-base font-extrabold text-white">
          {t.jailPromptTitle} ({player.jailTurns})
        </h3>
        <p className="mt-1 text-[11px] text-slate-300 leading-snug">{t.jailPromptDesc}</p>
        <div className="mt-3 flex flex-col gap-2">
          <button
            type="button"
            disabled={!canPay}
            onClick={onJailPay}
            className="rounded-xl border border-white/20 bg-white/12 py-2 text-xs font-bold text-white hover:bg-white/20 disabled:opacity-40 active:scale-[0.97] transition"
          >
            {t.jailPayBtn}
          </button>
          <button
            type="button"
            onClick={onJailRoll}
            className="gold-cta rounded-xl py-2 text-xs font-extrabold"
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
      <div className="w-full max-w-[275px] sm:max-w-[300px] rounded-2xl p-3.5 sm:p-4 text-center bg-[#101828]/95 border border-amber-300/35 shadow-[0_18px_42px_rgba(0,0,0,0.65)]">
        <Sparkles className="mx-auto h-5 w-5 text-amber-300 mb-1" />
        <h3 className="text-sm sm:text-base font-extrabold text-white">{t.festivalPromptTitle}</h3>
        <p className="mt-1 text-[11px] text-slate-300 leading-snug">
          {owned.length > 0 ? t.festivalPromptDesc : t.festivalNoProps}
        </p>
        {owned.length > 0 ? (
          <div className="mt-2.5 flex flex-wrap justify-center gap-1.5 max-h-[88px] overflow-y-auto thin-scroll">
            {owned.map((idx) => {
              const tile = BOARD_TILES[idx];
              const tileCopy = getTileName(idx, language);
              const g = tile.colorGroup ? getGroupMeta(tile.colorGroup, language) : null;
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => onSelectFestivalTile(idx)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 bg-white/10 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-amber-400/25 hover:border-amber-300/60 active:scale-95 transition"
                >
                  {g && <span className="h-2 w-2 rounded-full" style={{ backgroundColor: g.hex }} />}
                  <span>{tileCopy.shortName}</span>
                </button>
              );
            })}
          </div>
        ) : (
          <button
            type="button"
            onClick={onSkip}
            className="gold-cta mt-3 w-full rounded-xl py-2 text-xs font-extrabold"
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
      <div className="w-full max-w-[265px] sm:max-w-[290px] rounded-2xl p-3.5 sm:p-4 text-center bg-[#101828]/95 border border-sky-400/35 shadow-[0_18px_42px_rgba(0,0,0,0.65)]">
        <Plane className="mx-auto h-5 w-5 sm:h-6 sm:w-6 text-sky-300 mb-1" />
        <h3 className="text-sm sm:text-base font-extrabold text-white">{t.flightPromptTitle}</h3>
        <p className="mt-1 text-[11px] text-slate-300 leading-snug">{t.flightPromptDesc}</p>
        {!canAfford && (
          <p className="mt-1 text-[10px] font-semibold text-rose-300">{t.insufficientCash}</p>
        )}
        <div className="mt-3 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={onSkip}
            className="rounded-xl border border-white/15 bg-white/10 py-2 text-xs font-bold text-slate-200 hover:bg-white/15 active:scale-[0.97] transition"
          >
            {t.skip}
          </button>
          <button
            type="button"
            disabled={!canAfford}
            onClick={onStartFlightSelect}
            className="gold-cta rounded-xl py-2 text-xs font-extrabold disabled:opacity-40"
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
      <div className="chaos-card-scene w-full max-w-[275px] sm:max-w-[300px]">
        <div
          className={`chaos-card-inner w-full min-h-[195px] sm:min-h-[215px] ${
            flipped ? 'is-flipped' : ''
          }`}
        >
          {/* Front Cover (before flip) */}
          <div className="chaos-card-face absolute inset-0 flex flex-col items-center justify-center rounded-2xl border border-fuchsia-400/45 bg-gradient-to-br from-[#2e1065]/95 via-[#1e1b4b]/95 to-[#0f172a]/95 p-5 shadow-[0_18px_48px_rgba(168,85,247,0.35)]">
            <Zap className="h-9 w-9 text-amber-300 mb-2 animate-pulse" />
            <div className="text-sm font-extrabold tracking-widest text-fuchsia-100 uppercase">
              {t.chaosCardTitle}
            </div>
            <div className="mt-1 text-[11px] text-fuchsia-200/80">{t.chaosFlipHint}</div>
          </div>

          {/* Back Revealed Face */}
          <div
            className="chaos-card-face chaos-card-back relative flex flex-col justify-between rounded-2xl bg-[#101828]/96 p-3.5 sm:p-4 text-center shadow-[0_20px_50px_rgba(0,0,0,0.75)]"
            style={{
              border: `1.5px solid ${card.accentHex}99`,
              boxShadow: `0 0 28px ${card.accentHex}33, 0 18px 42px rgba(0,0,0,0.72)`,
            }}
          >
            <div>
              <div
                className="mx-auto mb-1 inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider"
                style={{
                  color: card.accentHex,
                  backgroundColor: `${card.accentHex}22`,
                }}
              >
                <Zap className="h-3 w-3" />
                <span>{t.chaosCardTitle}</span>
              </div>
              <h3 className="text-sm sm:text-base font-extrabold text-white tracking-tight">
                {copy.title}
              </h3>
              <p className="mt-1 text-[10.5px] sm:text-[11px] text-slate-300 leading-snug">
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
                      className="inline-flex items-center gap-1.5 rounded-xl border border-sky-400/40 bg-sky-500/20 px-3 py-1.5 text-xs font-bold text-white hover:bg-sky-400/30 active:scale-95 transition"
                    >
                      <ArrowLeftRight className="h-3 w-3 text-sky-300" />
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
                      className="gold-cta w-full rounded-xl py-2 text-xs font-extrabold"
                    >
                      {t.chaosCompensation}
                    </button>
                  ) : selectedOwnDeed === null ? (
                    <div>
                      <div className="mb-1 text-[10px] font-semibold text-purple-200">
                        1/2 · {t.chaosPickOwnProp}
                      </div>
                      <div className="flex flex-wrap justify-center gap-1 max-h-[68px] overflow-y-auto thin-scroll">
                        {ownNonLandmark.map((idx) => (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => setSelectedOwnDeed(idx)}
                            className="rounded-lg border border-white/20 bg-white/10 px-2 py-1 text-[10px] font-bold text-white hover:bg-purple-500/30"
                          >
                            {getTileName(idx, language).shortName}
                          </button>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <div>
                      <div className="mb-1 text-[10px] font-semibold text-purple-200">
                        2/2 · {t.chaosPickOppProp}
                      </div>
                      <div className="flex flex-wrap justify-center gap-1 max-h-[68px] overflow-y-auto thin-scroll">
                        {oppNonLandmark.map((idx) => (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => onChaosFakeDeed(selectedOwnDeed, idx)}
                            className="rounded-lg border border-purple-300/45 bg-purple-500/25 px-2 py-1 text-[10px] font-bold text-white hover:bg-purple-500/40"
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
                  className="w-full rounded-xl bg-gradient-to-r from-orange-500 to-rose-500 py-2 text-xs font-extrabold text-white shadow-lg flex items-center justify-center gap-1.5 active:scale-[0.97] transition"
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
                      className="gold-cta w-full rounded-xl py-2 text-xs font-extrabold"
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
                          className="rounded-lg border border-amber-300/45 bg-amber-400/20 px-2.5 py-1 text-[10.5px] font-bold text-amber-100 hover:bg-amber-400/35"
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
                  className="gold-cta w-full rounded-xl py-2 text-xs font-extrabold"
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
    <div className="w-full max-w-[250px] rounded-2xl p-3.5 sm:p-4 text-center bg-[#101828]/95 border border-rose-400/40 shadow-[0_18px_42px_rgba(0,0,0,0.65)]">
      <Percent className="mx-auto h-6 w-6 text-rose-300 mb-1" />
      <h3 className="text-sm sm:text-base font-extrabold text-white">{t.taxTitle}</h3>
      <p className="mt-1 font-mono text-xl font-extrabold text-rose-300 tabular-nums">
        -{formatMoney(decision.amount)}
      </p>
      <button
        type="button"
        onClick={onAcknowledge}
        className="gold-cta mt-3 w-full rounded-xl py-2 text-xs font-extrabold"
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
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-md p-4"
      role="dialog"
      aria-modal="true"
      aria-label={t.sellModalTitle}
    >
      <div className="glass-panel-strong w-full max-w-[390px] rounded-3xl p-5 border border-rose-400/45 shadow-[0_28px_70px_rgba(0,0,0,0.85)]">
        <div className="text-center mb-4">
          <h2 className="text-lg font-extrabold text-white">{t.sellModalTitle}</h2>
          <p className="mt-1 text-xs text-slate-300 leading-snug">{t.sellModalDesc}</p>
        </div>

        <div className="grid grid-cols-3 gap-2 mb-4">
          <div className="rounded-xl bg-white/[0.06] border border-white/10 p-2 text-center">
            <div className="text-[10px] text-slate-400">{t.sellBillLabel}</div>
            <div className="font-mono text-xs font-extrabold text-rose-300 tabular-nums">
              {formatMoney(billAmount)}
            </div>
          </div>
          <div className="rounded-xl bg-white/[0.06] border border-white/10 p-2 text-center">
            <div className="text-[10px] text-slate-400">{t.sellCashLabel}</div>
            <div className="font-mono text-xs font-extrabold text-emerald-300 tabular-nums">
              {formatMoney(player.cash)}
            </div>
          </div>
          <div className="rounded-xl bg-white/[0.06] border border-white/10 p-2 text-center">
            <div className="text-[10px] text-slate-400">{t.sellShortLabel}</div>
            <div
              className={`font-mono text-xs font-extrabold tabular-nums ${
                shortfall > 0 ? 'text-amber-300' : 'text-emerald-300'
              }`}
            >
              {shortfall > 0 ? formatMoney(shortfall) : '0K'}
            </div>
          </div>
        </div>

        <div className="max-h-[210px] overflow-y-auto thin-scroll space-y-2 mb-4">
          {owned.length === 0 ? (
            <p className="text-center text-xs text-rose-300 py-3">{t.sellNoPropsLeft}</p>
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
                  className="flex items-center justify-between gap-2 rounded-xl bg-white/[0.06] border border-white/10 px-3 py-2"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    {meta && (
                      <span
                        className="h-3 w-3 shrink-0 rounded-full"
                        style={{ backgroundColor: meta.hex }}
                      />
                    )}
                    <div className="min-w-0">
                      <div className="truncate text-xs font-bold text-white">{tileCopy.name}</div>
                      <div className="text-[10px] text-slate-400">{lv.label}</div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onSellProperty(idx)}
                    className="rounded-lg border border-amber-300/45 bg-amber-400/20 px-2.5 py-1 text-[11px] font-bold text-amber-200 hover:bg-amber-400/35 shrink-0 active:scale-95 transition"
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
            className="gold-cta w-full rounded-2xl py-3 text-sm font-extrabold"
          >
            {t.sellConfirmPay}
          </button>
        ) : (
          <button
            type="button"
            onClick={onSurrender}
            className="w-full rounded-2xl bg-rose-500/90 hover:bg-rose-500 py-3 text-sm font-extrabold text-white active:scale-[0.97] transition"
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
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-md p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={t.gameOverTitle}
    >
      <div className="glass-panel-strong flex flex-col w-full max-w-[440px] max-h-[90dvh] rounded-[28px] p-5 sm:p-6 shadow-[0_28px_80px_rgba(0,0,0,0.85)] border border-amber-300/40">
        {/* Winner Header */}
        <div className="flex flex-col items-center text-center mb-4 shrink-0">
          <div className="inline-flex items-center rounded-full border border-amber-300/50 bg-amber-400/20 px-3 py-0.5 text-[10.5px] font-extrabold tracking-wide text-amber-100 mb-2">
            {badgeLabel}
          </div>
          <div className="mb-2 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-300/25 to-amber-500/15 border border-amber-300/50 shadow-[0_0_28px_rgba(245,196,81,0.35)] text-3xl">
            {winner?.player.avatar ?? <Trophy className="h-7 w-7 text-amber-300" />}
          </div>
          <h2 className="text-2xl font-extrabold text-white tracking-tight flex items-center gap-1.5">
            <span>{winner?.player.name}</span>
            {winner?.player.isBot && <Bot className="h-4.5 w-4.5 text-sky-300" />}
          </h2>
          <p className="text-xs text-emerald-300 font-semibold mt-0.5">{reasonDetail}</p>
        </div>

        {/* Podium Rankings 1-6 */}
        <div className="flex-1 overflow-y-auto thin-scroll pr-0.5 space-y-2 mb-4">
          {rankings.map((entry, idx) => {
            const titleId = titlesByPlayer[entry.player.id] ?? 'traveler';
            const titleLabel = t.funTitles[titleId];
            const medal = idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : `#${idx + 1}`;
            return (
              <div
                key={entry.player.id}
                className={`rounded-2xl px-3 py-2.5 border ${
                  idx === 0
                    ? 'bg-amber-400/14 border-amber-300/50 shadow-[0_0_16px_rgba(245,196,81,0.18)]'
                    : 'bg-white/[0.05] border-white/10'
                } ${entry.player.bankrupt ? 'opacity-55' : ''}`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="font-mono text-xs font-extrabold text-amber-200 w-6 text-center shrink-0">
                      {medal}
                    </span>
                    <span
                      className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-white/90 text-sm shadow"
                      style={{
                        background: `radial-gradient(circle at 30% 30%, ${entry.player.lightColor}, ${entry.player.color} 78%)`,
                      }}
                    >
                      {entry.player.avatar}
                    </span>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1 min-w-0">
                        <span className="truncate text-xs sm:text-sm font-bold text-white">
                          {entry.player.name}
                        </span>
                        {entry.player.isBot && (
                          <Bot className="h-3 w-3 text-sky-300 shrink-0" />
                        )}
                      </div>
                      <span className="inline-block mt-0.5 rounded-md bg-white/10 border border-white/12 px-1.5 py-[1px] text-[9.5px] font-bold text-amber-200">
                        {titleLabel}
                      </span>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="font-mono text-xs sm:text-sm font-extrabold text-amber-200 tabular-nums">
                      {formatMoney(entry.netWorth)}
                    </div>
                    <div className="text-[9px] font-mono text-slate-400 tabular-nums">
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
            className="rounded-2xl border border-white/18 bg-white/10 py-3 text-sm font-bold text-slate-100 hover:bg-white/15 active:scale-[0.97] transition"
          >
            {t.backToMenu}
          </button>
          {isOnline ? (
            isHost ? (
              <button
                type="button"
                data-testid="online-rematch-btn"
                onClick={onRematch}
                className="gold-cta rounded-2xl py-3 text-xs sm:text-sm font-extrabold flex items-center justify-center gap-1.5"
              >
                <RotateCcw className="h-4 w-4" />
                <span>{t.onlineRematchBtn}</span>
              </button>
            ) : (
              <div className="flex items-center justify-center rounded-2xl border border-white/15 bg-white/[0.06] px-2 py-2.5 text-[11px] font-semibold text-amber-200 text-center">
                {t.onlineWaitingHostRematch}
              </div>
            )
          ) : (
            <button
              type="button"
              data-start="true"
              onClick={onPlayAgain}
              className="gold-cta rounded-2xl py-3 text-sm font-extrabold flex items-center justify-center gap-1.5"
            >
              <RotateCcw className="h-4 w-4" />
              <span>{t.playAgain}</span>
            </button>
          )}
        </div>

        {/* Watermark */}
        <div className="mt-3 text-center text-[9.5px] font-bold tracking-[0.22em] text-slate-500 uppercase shrink-0">
          {t.podiumWatermark}
        </div>
      </div>
    </div>
  );
}
