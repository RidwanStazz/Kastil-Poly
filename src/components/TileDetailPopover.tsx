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
        return { title: tileCopy.name, desc: t.tileDescStart, icon: Flag, color: 'text-emerald-700', bg: 'bg-emerald-100 border-emerald-400' };
      case 'jail':
        return { title: tileCopy.name, desc: t.tileDescJail, icon: Lock, color: 'text-slate-700', bg: 'bg-slate-200 border-slate-400' };
      case 'festival':
        return { title: tileCopy.name, desc: t.tileDescFestival, icon: Sparkles, color: 'text-pink-700', bg: 'bg-pink-100 border-pink-400' };
      case 'flight':
        return { title: tileCopy.name, desc: t.tileDescFlight, icon: Plane, color: 'text-sky-700', bg: 'bg-sky-100 border-sky-400' };
      case 'chaos':
        return { title: tileCopy.name, desc: t.tileDescChaos, icon: Zap, color: 'text-purple-700', bg: 'bg-purple-100 border-purple-400' };
      case 'tax':
        return { title: tileCopy.name, desc: t.tileDescTax, icon: Percent, color: 'text-rose-700', bg: 'bg-rose-100 border-rose-400' };
      default:
        return null;
    }
  };

  const special = !isProperty ? getSpecialInfo() : null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 backdrop-blur-sm p-3 sm:p-4 overflow-y-auto"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={tileCopy.name}
    >
      <div
        className="arcade-modal relative flex flex-col w-full max-w-[360px] max-h-[90dvh] rounded-[28px] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {isProperty && colorMeta ? (
          <div className="h-3 w-full shrink-0 border-b border-black/15" style={{ backgroundColor: colorMeta.hex }} />
        ) : (
          <div className="h-2.5 w-full shrink-0 bg-gradient-to-r from-sky-400 via-amber-400 to-rose-400" />
        )}

        <div className="flex items-start justify-between gap-3 px-4 sm:px-5 pt-4 pb-2.5 shrink-0">
          <div className="min-w-0">
            {isProperty && colorMeta && (
              <p className="text-[11px] font-black tracking-wide uppercase" style={{ color: colorMeta.hex }}>
                {colorMeta.label}
              </p>
            )}
            <h2 className="text-lg sm:text-xl font-black text-[#3b2109] tracking-tight leading-snug break-words">
              {special ? special.title : tileCopy.name}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="arcade-btn arcade-btn-cream flex h-8 w-8 items-center justify-center rounded-full shrink-0"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain thin-scroll px-4 sm:px-5 pb-5">

          {bomb && (
            <div className="mt-3 flex items-center gap-2 rounded-xl bg-orange-100 border-2 border-orange-500/70 px-3 py-2 text-xs font-black text-orange-900">
              <Bomb className="h-4 w-4 shrink-0 text-orange-600" />
              <span>
                Bom Waktu · {bomb.turnsLeft} {t.turnsLeft} (-250K)
              </span>
            </div>
          )}

          {special && (
            <div className={`mt-4 flex items-start gap-3 rounded-2xl border-2 p-3.5 ${special.bg}`}>
              <special.icon className={`h-6 w-6 shrink-0 mt-0.5 ${special.color}`} />
              <p className="text-sm font-bold text-[#3b2109] leading-relaxed">{special.desc}</p>
            </div>
          )}

          {isProperty && tile.rents && tile.price && tile.upgradeCosts && prop && (
            <div className="mt-4 space-y-3.5">
              {/* Ownership & status */}
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-bold text-[#5a3514]">
                <span className="inline-flex items-center gap-1.5 font-black">
                  {owner ? (
                    <>
                      <span
                        className="h-3 w-3 rounded-full border border-black/20"
                        style={{ backgroundColor: owner.color }}
                      />
                      <span className="text-[#3b2109]">
                        {t.ownedBy} {owner.name}
                      </span>
                    </>
                  ) : (
                    <span className="text-[#8a5b2c]">{t.unowned}</span>
                  )}
                </span>
                {hasMonopoly && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-black text-emerald-700">{t.monopolyTag}</span>
                  </>
                )}
                {isFestival && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-black text-pink-700">{t.festivalTag}</span>
                  </>
                )}
                {owner && prop.level === 4 && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-0.5 font-black text-teal-700">
                      <Shield className="h-3 w-3" />
                      {t.immuneTag}
                    </span>
                  </>
                )}
              </div>

              {/* Price & Rent / Takeover Summary */}
              <div className="grid grid-cols-2 gap-2.5">
                <div className="arcade-card rounded-xl px-3 py-2">
                  <div className="text-[11px] font-bold text-[#7c4d1e]">
                    {t.price}
                    {globalEvent === 'recession' && !owner && (
                      <span className="ml-1 text-emerald-700 font-black">(-50%)</span>
                    )}
                  </div>
                  <div className="font-mono text-base font-black text-[#3b2109] tabular-nums">
                    {formatMoney(effectivePrice)}
                  </div>
                </div>
                <div className="arcade-card rounded-xl px-3 py-2">
                  <div className="text-[11px] font-bold text-[#7c4d1e]">
                    {owner ? t.currentRent : t.upgradeCost}
                  </div>
                  <div className="font-mono text-base font-black text-amber-800 tabular-nums">
                    {owner
                      ? formatMoney(currentRent)
                      : formatMoney(getUpgradeCost(tile.index, 0, globalEvent) ?? 0)}
                  </div>
                </div>
              </div>

              {/* Rent Schedule Table */}
              <div>
                <div className="mb-1.5 text-[11px] font-black text-[#6a3f15]">{t.rentTable}</div>
                <div className="divide-y divide-amber-300/60 rounded-2xl border-2 border-amber-400/70 bg-white/85 overflow-hidden">
                  {([0, 1, 2, 3, 4] as const).map((lv) => {
                    const isCurrent = owner !== undefined && prop.level === lv;
                    const label = getBuildingLabel(lv, language);
                    const upCost = lv > 0 ? tile.upgradeCosts![lv - 1] : null;
                    const baseRent = tile.rents![lv];
                    return (
                      <div
                        key={lv}
                        className={`flex items-center justify-between px-3 py-1.5 text-xs ${
                          isCurrent ? 'bg-amber-200/80 text-[#3b2109] font-black' : 'text-[#5a3514] font-bold'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-[11px] text-[#7c4d1e] w-7">
                            {lv === 4 ? (
                              <Crown className="h-3.5 w-3.5 text-amber-600" />
                            ) : (
                              label.short
                            )}
                          </span>
                          <span>{label.label}</span>
                          {upCost !== null && (
                            <span className="text-[10px] font-mono text-[#8a5b2c]">
                              (+{formatMoney(upCost)})
                            </span>
                          )}
                        </div>
                        <span className="font-mono tabular-nums font-black text-[#3b2109]">
                          {formatMoney(baseRent)}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {owner && (
                <div className="flex items-center justify-between text-[11px] font-bold text-[#6a3f15]">
                  {nextUpgradeCost !== null ? (
                    <span>
                      {t.upgradeCost}:{' '}
                      <span className="font-mono text-amber-800 font-black">
                        {formatMoney(nextUpgradeCost)}
                      </span>
                    </span>
                  ) : (
                    <span className="text-teal-700 font-black">{t.immuneTag}</span>
                  )}
                  {takeoverCost !== null && (
                    <span>
                      {t.takeoverBtn}:{' '}
                      <span className="font-mono text-rose-700 font-black">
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
