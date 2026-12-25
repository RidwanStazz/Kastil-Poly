import React, { useEffect } from 'react';
import { Bomb, Crown, Flag, Lock, Percent, Plane, Shield, Sparkles, X, Zap } from 'lucide-react';
import { BOARD_TILES, formatMoney } from '../data/boardData';
import { GlobalEventId, useLanguage } from '../context/LanguageContext';
import { useTheme } from '../context/ThemeContext';
import {
  calculateRent,
  getEffectivePurchasePrice,
  getTakeoverCost,
  getUpgradeCost,
  PlayerState,
  playerOwnsColorGroup,
  PropertyState,
  TimeBombState,
} from '../game/rules';

interface TileDetailPopoverProps {
  tileIndex: number;
  players: PlayerState[];
  properties: Record<number, PropertyState>;
  festivalTileIndex: number | null;
  globalEvent: GlobalEventId;
  bomb?: TimeBombState;
  onClose: () => void;
}

export function TileDetailPopover({
  tileIndex,
  players,
  properties,
  festivalTileIndex,
  globalEvent,
  bomb,
  onClose,
}: TileDetailPopoverProps) {
  const { language, t } = useLanguage();
  const { getTileName, getGroupMeta, getBuildingLabel } = useTheme();
  const tile = BOARD_TILES[tileIndex];

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  if (!tile) return null;

  const tileCopy = getTileName(tile.index, language);
  const isProperty = tile.type === 'property';
  const prop = isProperty ? properties[tile.index] : undefined;
  const owner = prop && prop.ownerId !== null ? players[prop.ownerId] : undefined;
  const colorMeta = tile.colorGroup ? getGroupMeta(tile.colorGroup, language) : undefined;
  const isFestival = festivalTileIndex === tile.index;
  const hasMonopoly =
    owner && tile.colorGroup ? playerOwnsColorGroup(owner.id, tile.colorGroup, properties) : false;
  const currentRent = isProperty
    ? calculateRent(tile.index, properties, festivalTileIndex, globalEvent)
    : 0;
  const effectivePrice = isProperty ? getEffectivePurchasePrice(tile.index, globalEvent) : 0;
  const nextUpgradeCost =
    isProperty && prop ? getUpgradeCost(tile.index, prop.level, globalEvent) : null;
  const takeoverCost = isProperty && prop && owner ? getTakeoverCost(tile.index, prop.level) : null;

  const getSpecialInfo = () => {
    switch (tile.type) {
      case 'start':
        return { title: tileCopy.name, desc: t.tileDescStart, icon: Flag, color: 'text-emerald-300' };
      case 'jail':
        return { title: tileCopy.name, desc: t.tileDescJail, icon: Lock, color: 'text-slate-200' };
      case 'festival':
        return { title: tileCopy.name, desc: t.tileDescFestival, icon: Sparkles, color: 'text-amber-300' };
      case 'flight':
        return { title: tileCopy.name, desc: t.tileDescFlight, icon: Plane, color: 'text-sky-300' };
      case 'chaos':
        return { title: tileCopy.name, desc: t.tileDescChaos, icon: Zap, color: 'text-fuchsia-300' };
      case 'tax':
        return { title: tileCopy.name, desc: t.tileDescTax, icon: Percent, color: 'text-rose-300' };
      default:
        return null;
    }
  };

  const special = !isProperty ? getSpecialInfo() : null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-sm p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={tileCopy.name}
    >
      <div
        className="glass-panel-strong relative w-full max-w-[350px] rounded-3xl overflow-hidden shadow-[0_24px_60px_rgba(0,0,0,0.75)]"
        onClick={(e) => e.stopPropagation()}
      >
        {isProperty && colorMeta ? (
          <div className="h-2.5 w-full" style={{ backgroundColor: colorMeta.hex }} />
        ) : (
          <div className="h-2 w-full bg-gradient-to-r from-sky-400 via-amber-300 to-rose-400 opacity-75" />
        )}

        <div className="p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              {isProperty && colorMeta && (
                <p className="text-[11px] font-semibold tracking-wide" style={{ color: colorMeta.hex }}>
                  {colorMeta.label}
                </p>
              )}
              <h2 className="text-xl font-extrabold text-white tracking-tight">
                {special ? special.title : tileCopy.name}
              </h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label={t.close}
              className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-slate-300 hover:bg-white/20 hover:text-white transition active:scale-95"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {bomb && (
            <div className="mt-3 flex items-center gap-2 rounded-xl bg-orange-500/20 border border-orange-400/45 px-3 py-2 text-xs font-bold text-orange-200">
              <Bomb className="h-4 w-4 shrink-0 text-orange-300" />
              <span>
                Bom Waktu · {bomb.turnsLeft} {t.turnsLeft} (-250K)
              </span>
            </div>
          )}

          {special && (
            <div className="mt-4 flex items-start gap-3 rounded-2xl bg-white/[0.06] border border-white/10 p-3.5">
              <special.icon className={`h-6 w-6 shrink-0 mt-0.5 ${special.color}`} />
              <p className="text-sm text-slate-200 leading-relaxed">{special.desc}</p>
            </div>
          )}

          {isProperty && tile.rents && tile.price && tile.upgradeCosts && prop && (
            <div className="mt-4 space-y-3.5">
              {/* Ownership & status */}
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-300">
                <span className="inline-flex items-center gap-1.5 font-semibold">
                  {owner ? (
                    <>
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: owner.color }}
                      />
                      <span className="text-white">
                        {t.ownedBy} {owner.name}
                      </span>
                    </>
                  ) : (
                    <span className="text-slate-400">{t.unowned}</span>
                  )}
                </span>
                {hasMonopoly && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-semibold text-emerald-300">{t.monopolyTag}</span>
                  </>
                )}
                {isFestival && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-semibold text-amber-300">{t.festivalTag}</span>
                  </>
                )}
                {owner && prop.level === 4 && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-0.5 font-semibold text-teal-300">
                      <Shield className="h-3 w-3" />
                      {t.immuneTag}
                    </span>
                  </>
                )}
              </div>

              {/* Price & Rent / Takeover Summary */}
              <div className="grid grid-cols-2 gap-2.5">
                <div className="rounded-xl bg-white/[0.06] border border-white/10 px-3 py-2">
                  <div className="text-[11px] text-slate-400">
                    {t.price}
                    {globalEvent === 'recession' && !owner && (
                      <span className="ml-1 text-emerald-300 font-bold">(-50%)</span>
                    )}
                  </div>
                  <div className="font-mono text-base font-bold text-white tabular-nums">
                    {formatMoney(effectivePrice)}
                  </div>
                </div>
                <div className="rounded-xl bg-white/[0.06] border border-white/10 px-3 py-2">
                  <div className="text-[11px] text-slate-400">
                    {owner ? t.currentRent : t.upgradeCost}
                  </div>
                  <div className="font-mono text-base font-bold text-amber-300 tabular-nums">
                    {owner
                      ? formatMoney(currentRent)
                      : formatMoney(getUpgradeCost(tile.index, 0, globalEvent) ?? 0)}
                  </div>
                </div>
              </div>

              {/* Rent Schedule Table */}
              <div>
                <div className="mb-1.5 text-[11px] font-semibold text-slate-300">{t.rentTable}</div>
                <div className="divide-y divide-white/[0.07] rounded-2xl border border-white/10 bg-black/25 overflow-hidden">
                  {([0, 1, 2, 3, 4] as const).map((lv) => {
                    const isCurrent = owner !== undefined && prop.level === lv;
                    const label = getBuildingLabel(lv, language);
                    const upCost = lv > 0 ? tile.upgradeCosts![lv - 1] : null;
                    const baseRent = tile.rents![lv];
                    return (
                      <div
                        key={lv}
                        className={`flex items-center justify-between px-3 py-1.5 text-xs ${
                          isCurrent ? 'bg-amber-400/15 text-amber-100 font-bold' : 'text-slate-300'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-[11px] text-slate-400 w-7">
                            {lv === 4 ? (
                              <Crown className="h-3.5 w-3.5 text-amber-300" />
                            ) : (
                              label.short
                            )}
                          </span>
                          <span>{label.label}</span>
                          {upCost !== null && (
                            <span className="text-[10px] font-mono text-slate-500">
                              (+{formatMoney(upCost)})
                            </span>
                          )}
                        </div>
                        <span className="font-mono tabular-nums font-semibold">
                          {formatMoney(baseRent)}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {owner && (
                <div className="flex items-center justify-between text-[11px] text-slate-400">
                  {nextUpgradeCost !== null ? (
                    <span>
                      {t.upgradeCost}:{' '}
                      <span className="font-mono text-amber-200 font-semibold">
                        {formatMoney(nextUpgradeCost)}
                      </span>
                    </span>
                  ) : (
                    <span className="text-teal-300 font-semibold">{t.immuneTag}</span>
                  )}
                  {takeoverCost !== null && (
                    <span>
                      {t.takeoverBtn}:{' '}
                      <span className="font-mono text-orange-300 font-semibold">
                        {formatMoney(takeoverCost)}
                      </span>
                    </span>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
