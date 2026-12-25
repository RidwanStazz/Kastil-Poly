import React from 'react';
import { Bomb, Dices, Lock } from 'lucide-react';
import {
  BOARD_TILES,
  BoardTile,
  COLOR_GROUPS,
  formatMoney,
  formatSignedMoney,
  GAME_CONSTANTS,
} from '../data/boardData';
import { GlobalEventId, useLanguage } from '../context/LanguageContext';
import {
  getEffectivePurchasePrice,
  getStartBonus,
  PlayerState,
  PropertyState,
  TimeBombState,
} from '../game/rules';
import { ParticleBurstEvent, ParticleOverlay } from './ParticleOverlay';
import {
  BoardCenterBackdrop,
  BuildingModel3D,
  CityLandmarkArt,
  SpecialTileArt,
} from './TileArtwork';

export interface FloatingMoneyEvent {
  id: number;
  playerId: number;
  amount: number;
  tileIndex?: number;
}

interface BoardProps {
  players: PlayerState[];
  properties: Record<number, PropertyState>;
  currentPlayerIndex: number;
  festivalTileIndex: number | null;
  highlightTileIndex: number | null;
  selectableTiles: Set<number> | null;
  selectModeLabel?: string;
  onTileClick: (tileIndex: number) => void;
  centerContent: React.ReactNode;
  floatingEvents: FloatingMoneyEvent[];
  isMoving: boolean;
  bombs: Record<number, TimeBombState>;
  globalEvent: GlobalEventId;
  shakeMode: 'none' | 'micro' | 'heavy';
  particleBursts: ParticleBurstEvent[];
  fxQuality: 'full' | 'light';
  chaosDeckActive?: boolean;
}

function getSpecialTileSurface(type: BoardTile['type']): string {
  switch (type) {
    case 'start':
      return 'bg-gradient-to-br from-emerald-500/80 via-teal-600/75 to-amber-500/55 border-emerald-200/65 shadow-[inset_0_1px_0_rgba(255,255,255,0.45)]';
    case 'jail':
      return 'bg-gradient-to-br from-slate-600/85 via-slate-800/90 to-indigo-950/90 border-slate-300/40 shadow-[inset_0_1px_0_rgba(255,255,255,0.28)]';
    case 'festival':
      return 'bg-gradient-to-br from-fuchsia-600/70 via-purple-700/75 to-amber-500/65 border-amber-200/60 shadow-[inset_0_1px_0_rgba(255,255,255,0.45)]';
    case 'flight':
      return 'bg-gradient-to-br from-sky-400/75 via-blue-600/80 to-indigo-700/85 border-sky-200/65 shadow-[inset_0_1px_0_rgba(255,255,255,0.45)]';
    case 'chaos':
      return 'bg-gradient-to-br from-fuchsia-500/65 via-purple-700/75 to-indigo-800/85 border-fuchsia-300/60 shadow-[inset_0_1px_0_rgba(255,255,255,0.38)]';
    case 'tax':
      return 'bg-gradient-to-br from-rose-600/70 via-red-700/75 to-amber-600/55 border-rose-300/55 shadow-[inset_0_1px_0_rgba(255,255,255,0.35)]';
    default:
      return '';
  }
}

/** Position offset inside a tile so multiple pawns stay separated & legible */
function getPawnSlotOffset(slotIndex: number, totalOnTile: number): { dx: number; dy: number } {
  if (totalOnTile <= 1) return { dx: 0, dy: 0 };
  if (totalOnTile === 2) {
    return slotIndex === 0 ? { dx: -22, dy: 0 } : { dx: 22, dy: 0 };
  }
  if (totalOnTile === 3) {
    const slots = [
      { dx: 0, dy: -20 },
      { dx: -22, dy: 16 },
      { dx: 22, dy: 16 },
    ];
    return slots[slotIndex] ?? { dx: 0, dy: 0 };
  }
  if (totalOnTile === 4) {
    const slots = [
      { dx: -21, dy: -19 },
      { dx: 21, dy: -19 },
      { dx: -21, dy: 19 },
      { dx: 21, dy: 19 },
    ];
    return slots[slotIndex] ?? { dx: 0, dy: 0 };
  }
  if (totalOnTile === 5) {
    const slots = [
      { dx: -24, dy: -21 },
      { dx: 24, dy: -21 },
      { dx: 0, dy: 0 },
      { dx: -24, dy: 21 },
      { dx: 24, dy: 21 },
    ];
    return slots[slotIndex] ?? { dx: 0, dy: 0 };
  }
  const slots = [
    { dx: -26, dy: -20 },
    { dx: 0, dy: -20 },
    { dx: 26, dy: -20 },
    { dx: -26, dy: 20 },
    { dx: 0, dy: 20 },
    { dx: 26, dy: 20 },
  ];
  return slots[slotIndex] ?? { dx: 0, dy: 0 };
}

export function Board({
  players,
  properties,
  currentPlayerIndex,
  festivalTileIndex,
  highlightTileIndex,
  selectableTiles,
  selectModeLabel,
  onTileClick,
  centerContent,
  floatingEvents,
  isMoving,
  bombs,
  globalEvent,
  shakeMode,
  particleBursts,
  fxQuality,
  chaosDeckActive = false,
}: BoardProps) {
  const { t } = useLanguage();

  const playersByTile = new Map<number, PlayerState[]>();
  players.forEach((p) => {
    if (p.bankrupt) return;
    const list = playersByTile.get(p.position) ?? [];
    list.push(p);
    playersByTile.set(p.position, list);
  });

  const getSpecialLabel = (tile: BoardTile): string => {
    switch (tile.type) {
      case 'start':
        return t.tileSpecialStart;
      case 'jail':
        return t.tileSpecialJail;
      case 'festival':
        return t.tileSpecialFestival;
      case 'flight':
        return t.tileSpecialFlight;
      case 'chaos':
        return t.tileSpecialChaos;
      case 'tax':
        return t.tileSpecialTax;
      default:
        return tile.shortName;
    }
  };

  const passStartAmount = getStartBonus(false, true, globalEvent);
  const shakeClass =
    fxQuality === 'light' || shakeMode === 'none'
      ? ''
      : shakeMode === 'heavy'
        ? 'animate-shake-heavy'
        : 'animate-shake-micro';

  return (
    <div
      className={`relative w-full aspect-square max-w-[min(100vw,calc(100dvh-230px))] max-h-[min(100vw,calc(100dvh-230px))] lg:max-w-[660px] lg:max-h-[660px] mx-auto select-none ${shakeClass}`}
    >
      {/* Rich Royal Board Rim */}
      <div className="relative w-full h-full grid grid-cols-8 grid-rows-8 gap-[2.5px] sm:gap-[3.5px] p-1.5 sm:p-2 rounded-2xl sm:rounded-[24px] bg-gradient-to-br from-[#1f2c44] via-[#142034] to-[#0c1424] border border-amber-200/25 shadow-[0_26px_64px_-16px_rgba(0,0,0,0.78),inset_0_1px_0_rgba(255,255,255,0.18)]">
        {/* 28 Perimeter Tiles */}
        {BOARD_TILES.map((tile) => {
          const prop = tile.type === 'property' ? properties[tile.index] : undefined;
          const owner = prop && prop.ownerId !== null ? players[prop.ownerId] : undefined;
          const colorMeta = tile.colorGroup ? COLOR_GROUPS[tile.colorGroup] : undefined;
          const isFestival = festivalTileIndex === tile.index;
          const isFlashing = highlightTileIndex === tile.index;
          const isSelectable = selectableTiles ? selectableTiles.has(tile.index) : false;
          const isDimmed = selectableTiles !== null && !isSelectable;
          const bomb = bombs[tile.index];
          const isBlackedOut =
            globalEvent === 'blackout' && (tile.type === 'tax' || tile.type === 'jail');
          const effectivePrice =
            tile.type === 'property' ? getEffectivePurchasePrice(tile.index, globalEvent) : 0;

          const barClass =
            tile.side === 'bottom'
              ? 'inset-x-0 top-0 h-[5px] sm:h-[7px]'
              : tile.side === 'top'
                ? 'inset-x-0 bottom-0 h-[5px] sm:h-[7px]'
                : tile.side === 'left'
                  ? 'inset-y-0 right-0 w-[5px] sm:w-[7px]'
                  : 'inset-y-0 left-0 w-[5px] sm:w-[7px]';

          const isSpecial = tile.type !== 'property';
          const isLandmark = Boolean(prop && prop.level === 4);

          return (
            <button
              key={tile.index}
              type="button"
              onClick={() => onTileClick(tile.index)}
              aria-label={`${tile.name}${tile.price ? ` ${formatMoney(effectivePrice)}` : ''}`}
              style={{
                gridRow: tile.row,
                gridColumn: tile.col,
                boxShadow: bomb
                  ? 'inset 0 0 0 1.5px rgba(249,115,22,0.95), inset 0 0 14px rgba(239,68,68,0.4)'
                  : isLandmark
                    ? 'inset 0 0 0 1.5px rgba(251,191,36,0.95), 0 0 12px rgba(251,191,36,0.35)'
                    : owner
                      ? `inset 0 0 0 1.5px ${owner.color}cc, inset 0 0 14px ${owner.color}28`
                      : undefined,
              }}
              className={[
                'group relative flex flex-col items-center justify-center overflow-hidden rounded-[7px] sm:rounded-[10px] text-center transition-transform duration-150 focus-visible:outline-2 focus-visible:outline-amber-300',
                isSpecial
                  ? `${getSpecialTileSurface(tile.type)} border`
                  : 'bg-gradient-to-b from-[#25344f] via-[#1c2840] to-[#152035] hover:from-[#2d3f60] hover:to-[#1a2843] border border-white/20 shadow-[inset_0_1px_0_rgba(255,255,255,0.22)]',
                isFlashing ? 'animate-tile-glow z-10' : '',
                isSelectable ? 'ring-2 ring-amber-300 z-10 hover:scale-[1.04]' : 'active:scale-[0.96]',
                isDimmed ? 'opacity-35' : '',
                isBlackedOut ? 'opacity-55 grayscale-[0.4]' : '',
              ].join(' ')}
            >
              {/* Crisp glossy top bevel sheen */}
              <span className="pointer-events-none absolute inset-x-0 top-0 h-[36%] bg-gradient-to-b from-white/15 to-transparent" />

              {/* Color Block Strip with subtle bevel highlight */}
              {tile.type === 'property' && colorMeta && (
                <span
                  className={`absolute pointer-events-none ${barClass}`}
                  style={{
                    backgroundColor: colorMeta.hex,
                    boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.45)',
                  }}
                />
              )}

              {/* Vibrant Owner Ribbon & Soft Tint */}
              {owner && (
                <>
                  <span
                    className="absolute inset-0 pointer-events-none opacity-[0.18]"
                    style={{ backgroundColor: owner.color }}
                  />
                  <span
                    className="absolute bottom-0 inset-x-0 h-[3px] sm:h-[3.5px] pointer-events-none"
                    style={{ backgroundColor: owner.color }}
                  />
                </>
              )}

              {/* Festival 2x badge */}
              {isFestival && (
                <span
                  className="absolute top-[2px] right-[2px] z-10 inline-flex items-center rounded bg-amber-400 px-1 py-[1px] text-[6.5px] sm:text-[7.5px] font-extrabold leading-none text-slate-950 shadow"
                  title={t.festivalTag}
                >
                  2×
                </span>
              )}

              {/* Time Bomb pulsing badge */}
              {bomb && (
                <span
                  className="absolute bottom-[2px] right-[2px] z-10 inline-flex items-center gap-[1px] rounded bg-orange-500 px-1 py-[1px] text-[6.5px] sm:text-[7.5px] font-extrabold leading-none text-white shadow animate-pulse"
                  title={`Bom (${bomb.turnsLeft})`}
                >
                  <Bomb className="h-2 w-2 sm:h-2.5 sm:w-2.5" />
                  <span>{bomb.turnsLeft}</span>
                </span>
              )}

              {/* Special & Corner Tile Content with Colored SVG Artwork */}
              {tile.type === 'start' && (
                <div className="relative z-[1] flex flex-col items-center justify-center px-0.5 w-full h-full">
                  <div className="h-4 w-5 sm:h-6 sm:w-7">
                    <SpecialTileArt type="start" />
                  </div>
                  <span className="text-[6.5px] sm:text-[8.5px] font-black tracking-tight leading-none text-white drop-shadow-sm">
                    {t.tileSpecialStart}
                  </span>
                  <span
                    className={`mt-0.5 text-[5.8px] sm:text-[7px] font-mono tabular-nums leading-none font-bold ${
                      globalEvent === 'payday' ? 'text-amber-200' : 'text-emerald-100'
                    }`}
                  >
                    +{passStartAmount}K
                  </span>
                </div>
              )}

              {tile.type === 'jail' && (
                <div className="relative z-[1] flex flex-col items-center justify-center px-0.5 w-full h-full">
                  <div className="h-4 w-5 sm:h-6 sm:w-7">
                    <SpecialTileArt type="jail" />
                  </div>
                  <span className="text-[5.8px] sm:text-[7.5px] font-extrabold tracking-tight leading-none text-white">
                    {t.tileSpecialJail}
                  </span>
                  {isBlackedOut && (
                    <span className="mt-0.5 text-[5.5px] sm:text-[6.5px] font-bold text-amber-300 leading-none">
                      OFF
                    </span>
                  )}
                </div>
              )}

              {tile.type === 'festival' && (
                <div className="relative z-[1] flex flex-col items-center justify-center px-0.5 w-full h-full">
                  <div className="h-4 w-5 sm:h-6 sm:w-7">
                    <SpecialTileArt type="festival" />
                  </div>
                  <span className="text-[6px] sm:text-[8px] font-extrabold tracking-tight leading-none text-amber-100">
                    {t.tileSpecialFestival}
                  </span>
                  <span className="mt-0.5 text-[5.8px] sm:text-[7px] font-mono font-bold tabular-nums text-amber-200 leading-none">
                    ×2
                  </span>
                </div>
              )}

              {tile.type === 'flight' && (
                <div className="relative z-[1] flex flex-col items-center justify-center px-0.5 w-full h-full">
                  <div className="h-4 w-5 sm:h-6 sm:w-7">
                    <SpecialTileArt type="flight" />
                  </div>
                  <span className="text-[6px] sm:text-[8px] font-extrabold tracking-tight leading-none text-sky-50">
                    {t.tileSpecialFlight}
                  </span>
                  <span className="mt-0.5 text-[5.8px] sm:text-[7px] font-mono tabular-nums text-sky-100 leading-none">
                    100K
                  </span>
                </div>
              )}

              {tile.type === 'chaos' && (
                <div className="relative z-[1] flex flex-col items-center justify-center px-0.5 w-full h-full">
                  <div className="h-4 w-5 sm:h-5.5 sm:w-7">
                    <SpecialTileArt type="chaos" />
                  </div>
                  <span className="text-[6px] sm:text-[7.5px] font-extrabold tracking-tight leading-none text-fuchsia-100">
                    {getSpecialLabel(tile)}
                  </span>
                </div>
              )}

              {tile.type === 'tax' && (
                <div className="relative z-[1] flex flex-col items-center justify-center px-0.5 w-full h-full">
                  <div className="h-4 w-5 sm:h-5.5 sm:w-7">
                    <SpecialTileArt type="tax" />
                  </div>
                  <span className="text-[6px] sm:text-[7.5px] font-extrabold tracking-tight leading-none text-rose-100">
                    {getSpecialLabel(tile)}
                  </span>
                  <span className="mt-[1px] text-[5.5px] sm:text-[6.8px] font-mono tabular-nums text-amber-200 leading-none font-bold">
                    {isBlackedOut ? 'OFF' : '-10%'}
                  </span>
                </div>
              )}

              {/* Property Tile with Unique City Landmark Art + 3D Building Models */}
              {tile.type === 'property' && (
                <div
                  className={[
                    'relative z-[1] flex flex-col items-center justify-between leading-tight px-[2px] py-[2px] sm:py-[3px] w-full h-full',
                    tile.side === 'bottom'
                      ? 'pt-[6px] sm:pt-[8px]'
                      : tile.side === 'top'
                        ? 'pb-[6px] sm:pb-[8px]'
                        : tile.side === 'left'
                          ? 'pr-[6px] sm:pr-[8px]'
                          : 'pl-[6px] sm:pl-[8px]',
                  ].join(' ')}
                >
                  <span className="w-full truncate text-[6.5px] sm:text-[8.8px] font-extrabold text-white leading-[1.05] tracking-tight drop-shadow-[0_1px_1px_rgba(0,0,0,0.75)]">
                    {tile.shortName}
                  </span>

                  {/* Center Artwork or 3D Building Upgrade */}
                  <div className="flex-1 min-h-0 flex items-center justify-center w-full my-[1px]">
                    {owner && prop ? (
                      <BuildingModel3D level={prop.level} ownerColor={owner.color} />
                    ) : (
                      <div className="h-4 w-5.5 sm:h-6 sm:w-8 opacity-95 group-hover:scale-110 transition-transform">
                        <CityLandmarkArt tileIndex={tile.index} />
                      </div>
                    )}
                  </div>

                  {/* Price tag (unowned) or Lv indicator (owned) */}
                  {owner && prop ? (
                    <span
                      className="inline-block rounded px-1 py-[0.5px] text-[5.5px] sm:text-[7px] font-black leading-none text-slate-950 shadow-sm"
                      style={{ backgroundColor: owner.lightColor }}
                    >
                      {prop.level === 4 ? 'LM' : `Lv.${prop.level}`}
                    </span>
                  ) : (
                    <span
                      className={`text-[6px] sm:text-[7.5px] font-mono tabular-nums leading-none font-bold ${
                        globalEvent === 'recession' ? 'text-emerald-300' : 'text-amber-100/95'
                      }`}
                    >
                      {effectivePrice}K
                    </span>
                  )}
                </div>
              )}
            </button>
          );
        })}

        {/* Center 6x6 Arena with Royal Emerald-Teal/Sapphire Felt + 3D Chaos Deck */}
        <div
          className="relative flex flex-col items-center justify-center overflow-hidden rounded-xl sm:rounded-2xl border border-amber-200/20 p-2 sm:p-4 shadow-[inset_0_0_32px_rgba(0,0,0,0.55)]"
          style={{
            gridRow: '2 / 8',
            gridColumn: '2 / 8',
          }}
        >
          <BoardCenterBackdrop chaosDeckActive={chaosDeckActive} />

          {selectModeLabel && (
            <div className="mb-2 z-20 flex items-center gap-1.5 rounded-full border border-amber-300/60 bg-amber-400/25 px-3 py-1 text-[10px] sm:text-xs font-semibold text-amber-100 shadow-lg max-w-[95%] backdrop-blur-md">
              <Dices className="h-3 w-3 shrink-0" />
              <span className="truncate">{selectModeLabel}</span>
            </div>
          )}

          {centerContent}
        </div>

        {/* Glossy 3D Player Token Overlay Layer */}
        <div className="pointer-events-none absolute inset-1.5 sm:inset-2 z-20">
          {players.map((player) => {
            if (player.bankrupt) return null;
            const tile = BOARD_TILES[player.position];
            const occupants = playersByTile.get(player.position) ?? [player];
            const slotIdx = occupants.findIndex((p) => p.id === player.id);
            const offset = getPawnSlotOffset(slotIdx, occupants.length);
            const isCurrent = player.id === currentPlayerIndex;

            const xPct = (tile.col - 1) * 12.5;
            const yPct = (tile.row - 1) * 12.5;

            return (
              <div
                key={player.id}
                style={{
                  position: 'absolute',
                  left: 0,
                  top: 0,
                  width: '12.5%',
                  height: '12.5%',
                  transform: `translate3d(${xPct * 8}%, ${yPct * 8}%, 0)`,
                  transition: `transform ${GAME_CONSTANTS.HOP_DURATION_MS}ms cubic-bezier(0.22, 1, 0.36, 1)`,
                  willChange: 'transform',
                  zIndex: isCurrent ? 25 : 20,
                }}
              >
                <div
                  className="relative flex h-full w-full items-center justify-center"
                  style={{
                    transform: `translate3d(${offset.dx}%, ${offset.dy}%, 0)${
                      isCurrent && isMoving ? ' translateY(-12px) scale(1.2)' : ''
                    }`,
                    transition: `transform ${GAME_CONSTANTS.HOP_DURATION_MS}ms cubic-bezier(0.34, 1.56, 0.64, 1)`,
                  }}
                >
                  {/* Contact drop shadow on board */}
                  <span
                    className="absolute bottom-[12%] h-2 w-4 sm:w-6 rounded-full bg-black/60 blur-[2px] transition-transform"
                    style={{
                      transform: isCurrent && isMoving ? 'scale(0.65) translateY(8px)' : 'scale(1)',
                    }}
                  />

                  {/* 3D Glossy Pedestal Token */}
                  <div
                    className={[
                      'relative flex items-center justify-center rounded-full border-2 border-white font-extrabold text-slate-950',
                      occupants.length >= 5
                        ? 'h-[15px] w-[15px] sm:h-[20px] sm:w-[20px] text-[8px] sm:text-[10px]'
                        : occupants.length >= 2
                          ? 'h-[18px] w-[18px] sm:h-[23px] sm:w-[23px] text-[9px] sm:text-[12px]'
                          : 'h-[23px] w-[23px] sm:h-[30px] sm:w-[30px] text-[12px] sm:text-[15px]',
                      isCurrent ? 'ring-2 ring-amber-300 scale-110' : '',
                    ].join(' ')}
                    style={{
                      background: `radial-gradient(circle at 30% 25%, #ffffff 0%, ${player.lightColor} 32%, ${player.color} 82%)`,
                      boxShadow: `0 4px 0 ${player.color}cc, 0 7px 14px rgba(0,0,0,0.65), inset 0 2px 3px rgba(255,255,255,0.7)`,
                    }}
                    title={player.name}
                  >
                    <span className="leading-none drop-shadow-[0_1px_1px_rgba(0,0,0,0.35)]">
                      {player.avatar || player.id + 1}
                    </span>
                    {player.jailTurns > 0 && (
                      <Lock className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full bg-slate-900 p-[1px] text-amber-300" />
                    )}
                  </div>
                </div>
              </div>
            );
          })}

          {floatingEvents.map((ev) => {
            const p = players[ev.playerId];
            if (!p) return null;
            const tile = BOARD_TILES[ev.tileIndex ?? p.position] ?? BOARD_TILES[0];
            const leftPct = (tile.col - 0.5) * 12.5;
            const topPct = Math.max(8, (tile.row - 0.65) * 12.5);
            const isPositive = ev.amount >= 0;
            return (
              <div
                key={ev.id}
                className="animate-float-money pointer-events-none absolute z-30 whitespace-nowrap font-mono text-xs sm:text-sm font-extrabold tabular-nums drop-shadow-[0_2px_6px_rgba(0,0,0,0.9)]"
                style={{
                  left: `${leftPct}%`,
                  top: `${topPct}%`,
                  color: isPositive ? '#4ade80' : '#fb7185',
                }}
              >
                {formatSignedMoney(ev.amount)}
              </div>
            );
          })}
        </div>

        {/* HTML5 Canvas 2D Particle & Impact Flash Layer */}
        <ParticleOverlay bursts={particleBursts} quality={fxQuality} />
      </div>
    </div>
  );
}
