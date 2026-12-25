import React from 'react';
import { Bomb, Dices, Lock } from 'lucide-react';
import {
  BOARD_TILES,
  BoardTile,
  formatMoney,
  formatSignedMoney,
  GAME_CONSTANTS,
} from '../data/boardData';
import { GlobalEventId, useLanguage } from '../context/LanguageContext';
import { useTheme } from '../context/ThemeContext';
import {
  getEffectivePurchasePrice,
  getStartBonus,
  PlayerState,
  PropertyState,
  TimeBombState,
} from '../game/rules';
import { ParticleBurstEvent, ParticleOverlay } from './ParticleOverlay';
import { CharacterToken3D } from './CharacterToken3D';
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
  playerRows?: 1 | 2;
  boardSizePx?: number;
}

/** Position offset inside a tile so multiple pawns stay separated & legible */
function getPawnSlotOffset(slotIndex: number, totalOnTile: number): { dx: number; dy: number } {
  if (totalOnTile <= 1) return { dx: 0, dy: -6 };
  if (totalOnTile === 2) {
    return slotIndex === 0 ? { dx: -22, dy: -4 } : { dx: 22, dy: -4 };
  }
  if (totalOnTile === 3) {
    const slots = [
      { dx: 0, dy: -22 },
      { dx: -22, dy: 14 },
      { dx: 22, dy: 14 },
    ];
    return slots[slotIndex] ?? { dx: 0, dy: 0 };
  }
  if (totalOnTile === 4) {
    const slots = [
      { dx: -21, dy: -20 },
      { dx: 21, dy: -20 },
      { dx: -21, dy: 16 },
      { dx: 21, dy: 16 },
    ];
    return slots[slotIndex] ?? { dx: 0, dy: 0 };
  }
  if (totalOnTile === 5) {
    const slots = [
      { dx: -24, dy: -21 },
      { dx: 24, dy: -21 },
      { dx: 0, dy: -2 },
      { dx: -24, dy: 18 },
      { dx: 24, dy: 18 },
    ];
    return slots[slotIndex] ?? { dx: 0, dy: 0 };
  }
  const slots = [
    { dx: -26, dy: -20 },
    { dx: 0, dy: -20 },
    { dx: 26, dy: -20 },
    { dx: -26, dy: 18 },
    { dx: 0, dy: 18 },
    { dx: 26, dy: 18 },
  ];
  return slots[slotIndex] ?? { dx: 0, dy: 0 };
}

function BuntingFlags() {
  const colors = ['#ef4444', '#facc15', '#22c55e', '#38bdf8', '#ec4899'];
  return (
    <div
      aria-hidden="true"
      className="animate-bunting-sway pointer-events-none absolute -bottom-[14px] sm:-bottom-[18px] inset-x-4 z-10 flex justify-around"
    >
      {Array.from({ length: 14 }).map((_, i) => (
        <span
          key={i}
          className="inline-block h-0 w-0 border-l-[5px] border-r-[5px] border-t-[9px] sm:border-l-[7px] sm:border-r-[7px] sm:border-t-[12px] border-l-transparent border-r-transparent drop-shadow-[0_2px_1px_rgba(0,0,0,0.28)]"
          style={{ borderTopColor: colors[i % colors.length] }}
        />
      ))}
    </div>
  );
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
  playerRows = 1,
  boardSizePx,
}: BoardProps) {
  const { language, t } = useLanguage();
  const { theme, themeId, boardViewMode, getTileName, getGroupMeta } = useTheme();

  const playersByTile = new Map<number, PlayerState[]>();
  players.forEach((p) => {
    if (p.bankrupt) return;
    const list = playersByTile.get(p.position) ?? [];
    list.push(p);
    playersByTile.set(p.position, list);
  });

  const getSpecialSurface = (type: BoardTile['type']): string => {
    if (type === 'property') return '';
    return `${theme.specialTileSurfaces[type]} shadow-[inset_0_2px_0_rgba(255,255,255,0.55)]`;
  };

  const passStartAmount = getStartBonus(false, true, globalEvent);
  const shakeClass =
    fxQuality === 'light' || shakeMode === 'none'
      ? ''
      : shakeMode === 'heavy'
        ? 'animate-shake-heavy'
        : 'animate-shake-micro';

  const is3D = boardViewMode === '3d';
  const chaosTileCopy = getTileName(3, language);
  const hasMeasuredSize = typeof boardSizePx === 'number' && boardSizePx > 0;
  const mobileBoardSizeClass =
    playerRows === 2
      ? 'max-w-[min(96vw,calc(100dvh-265px))] max-h-[min(96vw,calc(100dvh-265px))]'
      : 'max-w-[min(96vw,calc(100dvh-222px))] max-h-[min(96vw,calc(100dvh-222px))]';

  return (
    <div
      data-board-theme={themeId}
      data-board-view={boardViewMode}
      style={hasMeasuredSize ? { width: boardSizePx, height: boardSizePx } : undefined}
      className={`relative shrink-0 aspect-square ${
        hasMeasuredSize ? '' : `w-full ${mobileBoardSizeClass} lg:max-w-[650px] lg:max-h-[650px]`
      } mx-auto select-none ${shakeClass}`}
    >
      {/* 3D Diorama Slanted Island Board Container */}
      <div
        className="relative w-full h-full transition-transform duration-300 ease-out"
        style={{
          transform: is3D
            ? 'perspective(1200px) rotateX(17deg) scale(0.98)'
            : 'perspective(1200px) rotateX(0deg) scale(1)',
          transformOrigin: 'center 52%',
        }}
      >
        {/* Soft sky cloud shadow under floating island board */}
        {is3D && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-5 sm:-bottom-6 inset-x-4 h-7 rounded-full bg-slate-900/38 blur-xl"
          />
        )}

        {/* Extruded 3D Stone/Wood/Rune/Neon Island Slab */}
        {is3D && (
          <>
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0.5 -bottom-[11px] sm:-bottom-[15px] h-7 sm:h-9 rounded-b-2xl sm:rounded-b-[26px] border-x-2 border-b-2 border-[#5a3b1a]/80 shadow-[0_16px_28px_rgba(15,23,42,0.42)]"
              style={{
                background: theme.boardEdgeBg,
                borderBottomColor: theme.boardEdgeHighlight,
              }}
            />
            <BuntingFlags />
          </>
        )}

        {/* Outer Corner Mini Balloons / Ornaments */}
        {fxQuality === 'full' && (
          <>
            <span
              aria-hidden="true"
              className="animate-coin-bob pointer-events-none hidden sm:inline-block absolute -left-4 -top-2 z-30 text-2xl drop-shadow-[0_4px_6px_rgba(15,23,42,0.3)]"
            >
              🎈
            </span>
            <span
              aria-hidden="true"
              className="animate-coin-bob pointer-events-none hidden sm:inline-block absolute -right-4 top-6 z-30 text-2xl drop-shadow-[0_4px_6px_rgba(15,23,42,0.3)]"
              style={{ animationDelay: '-1.4s' }}
            >
              🎪
            </span>
          </>
        )}

        {/* Rich Themed 3D Island Board Rim */}
        <div
          className={`relative w-full h-full grid grid-cols-8 grid-rows-8 gap-[2.5px] sm:gap-[3.5px] p-1.5 sm:p-2.5 rounded-2xl sm:rounded-[26px] bg-gradient-to-br ${theme.rimClass} border-[3px] shadow-[0_22px_50px_-14px_rgba(15,23,42,0.46),inset_0_2px_0_rgba(255,255,255,0.6)]`}
          style={{ borderColor: theme.rimBorderColor }}
        >
          {/* 28 Bright Cream/Vivid Perimeter Tiles */}
          {BOARD_TILES.map((tile) => {
            const prop = tile.type === 'property' ? properties[tile.index] : undefined;
            const owner = prop && prop.ownerId !== null ? players[prop.ownerId] : undefined;
            const colorMeta = tile.colorGroup ? getGroupMeta(tile.colorGroup, language) : undefined;
            const tileCopy = getTileName(tile.index, language);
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
                ? 'inset-x-0 top-0 h-[6px] sm:h-[8px]'
                : tile.side === 'top'
                  ? 'inset-x-0 bottom-0 h-[6px] sm:h-[8px]'
                  : tile.side === 'left'
                    ? 'inset-y-0 right-0 w-[6px] sm:w-[8px]'
                    : 'inset-y-0 left-0 w-[6px] sm:w-[8px]';

            const isSpecial = tile.type !== 'property';
            const isLandmark = Boolean(prop && prop.level === 4);
            const isLightTextSpecial =
              tile.type === 'jail' ||
              tile.type === 'festival' ||
              tile.type === 'flight' ||
              tile.type === 'chaos';

            return (
              <button
                key={tile.index}
                type="button"
                onClick={() => onTileClick(tile.index)}
                aria-label={`${tileCopy.name}${tile.price ? ` ${formatMoney(effectivePrice)}` : ''}`}
                style={{
                  gridRow: tile.row,
                  gridColumn: tile.col,
                  boxShadow: bomb
                    ? 'inset 0 0 0 2px #ea580c, 0 0 12px rgba(239,68,68,0.55)'
                    : isLandmark
                      ? 'inset 0 0 0 2px #f59e0b, 0 0 14px rgba(251,191,36,0.6)'
                      : owner
                        ? `inset 0 0 0 2px ${owner.color}, 0 2px 0 rgba(15,23,42,0.18)`
                        : '0 2px 0 rgba(120,72,24,0.22)',
                }}
                className={[
                  'group relative flex flex-col items-center justify-center overflow-hidden rounded-[7px] sm:rounded-[11px] text-center transition-transform duration-150 focus-visible:outline-2 focus-visible:outline-amber-400',
                  isSpecial
                    ? `${getSpecialSurface(tile.type)} border-[1.5px]`
                    : `${theme.propertyTileSurface}`,
                  isFlashing ? 'animate-tile-glow z-10' : '',
                  isSelectable ? 'ring-3 ring-yellow-300 z-10 hover:scale-[1.05]' : 'active:scale-[0.96]',
                  isDimmed ? 'opacity-40' : '',
                  isBlackedOut ? 'opacity-55 grayscale-[0.45]' : '',
                ].join(' ')}
              >
                {/* Glossy top sheen */}
                <span className="pointer-events-none absolute inset-x-0 top-0 h-[38%] bg-gradient-to-b from-white/45 to-transparent" />

                {/* Saturated Color Block Header Strip */}
                {tile.type === 'property' && colorMeta && (
                  <span
                    className={`absolute pointer-events-none ${barClass}`}
                    style={{
                      backgroundColor: colorMeta.hex,
                      boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.55), 0 1px 0 rgba(15,23,42,0.2)',
                    }}
                  />
                )}

                {/* Owner Ribbon & Soft Tint */}
                {owner && (
                  <>
                    <span
                      className="absolute inset-0 pointer-events-none opacity-[0.16]"
                      style={{ backgroundColor: owner.color }}
                    />
                    <span
                      className="absolute bottom-0 inset-x-0 h-[3.5px] sm:h-[4.5px] pointer-events-none"
                      style={{ backgroundColor: owner.color }}
                    />
                  </>
                )}

                {/* Festival 2x animated spotlight & badge */}
                {isFestival && (
                  <>
                    {fxQuality === 'full' && (
                      <span
                        aria-hidden="true"
                        className="animate-festival-spot pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_30%,rgba(253,224,71,0.45),transparent_72%)]"
                      />
                    )}
                    <span
                      className="absolute top-[2px] right-[2px] z-10 inline-flex items-center rounded border border-amber-800/40 bg-yellow-300 px-1 py-[1px] text-[6.5px] sm:text-[7.5px] font-black leading-none text-amber-950 shadow"
                      title={t.festivalTag}
                    >
                      2×
                    </span>
                  </>
                )}

                {/* Time Bomb pulsing badge */}
                {bomb && (
                  <span
                    className="absolute bottom-[2px] right-[2px] z-10 inline-flex items-center gap-[1px] rounded border border-red-900/60 bg-red-600 px-1 py-[1px] text-[6.5px] sm:text-[7.5px] font-black leading-none text-white shadow animate-pulse"
                    title={`Bom (${bomb.turnsLeft})`}
                  >
                    <Bomb className="h-2 w-2 sm:h-2.5 sm:w-2.5" />
                    <span>{bomb.turnsLeft}</span>
                  </span>
                )}

                {/* Special & Corner Tiles */}
                {tile.type === 'start' && (
                  <div className="relative z-[1] flex flex-col items-center justify-center px-0.5 w-full h-full">
                    <div className="h-4 w-5 sm:h-6 sm:w-7 drop-shadow-sm">
                      <SpecialTileArt type="start" themeId={themeId} />
                    </div>
                    <span className="text-[6.2px] sm:text-[8.5px] font-black tracking-tight leading-none truncate max-w-full">
                      {tileCopy.shortName}
                    </span>
                    <span className="mt-0.5 text-[5.8px] sm:text-[7px] font-mono tabular-nums leading-none font-black">
                      +{passStartAmount}K
                    </span>
                  </div>
                )}

                {tile.type === 'jail' && (
                  <div className="relative z-[1] flex flex-col items-center justify-center px-0.5 w-full h-full">
                    <div className="h-4 w-5 sm:h-6 sm:w-7">
                      <SpecialTileArt type="jail" themeId={themeId} />
                    </div>
                    <span className={`text-[5.8px] sm:text-[7.5px] font-black tracking-tight leading-none truncate max-w-full ${isLightTextSpecial ? 'text-white drop-shadow-[0_1px_1px_rgba(0,0,0,0.65)]' : ''}`}>
                      {tileCopy.shortName}
                    </span>
                    {isBlackedOut && (
                      <span className="mt-0.5 text-[5.5px] sm:text-[6.5px] font-black text-yellow-200 leading-none">
                        OFF
                      </span>
                    )}
                  </div>
                )}

                {tile.type === 'festival' && (
                  <div className="relative z-[1] flex flex-col items-center justify-center px-0.5 w-full h-full">
                    <div className="h-4 w-5 sm:h-6 sm:w-7">
                      <SpecialTileArt type="festival" themeId={themeId} />
                    </div>
                    <span className="text-[5.8px] sm:text-[7.5px] font-black tracking-tight leading-none text-white drop-shadow-[0_1px_1px_rgba(0,0,0,0.55)] truncate max-w-full">
                      {tileCopy.shortName}
                    </span>
                    <span className="mt-0.5 text-[5.8px] sm:text-[7px] font-mono font-black tabular-nums text-yellow-200 leading-none drop-shadow-sm">
                      ×2
                    </span>
                  </div>
                )}

                {tile.type === 'flight' && (
                  <div className="relative z-[1] flex flex-col items-center justify-center px-0.5 w-full h-full">
                    <div className="h-4 w-5 sm:h-6 sm:w-7">
                      <SpecialTileArt type="flight" themeId={themeId} />
                    </div>
                    <span className="text-[5.6px] sm:text-[7.5px] font-black tracking-tight leading-none text-white drop-shadow-[0_1px_1px_rgba(0,0,0,0.55)] truncate max-w-full">
                      {tileCopy.shortName}
                    </span>
                    <span className="mt-0.5 text-[5.8px] sm:text-[7px] font-mono font-bold tabular-nums text-yellow-100 leading-none">
                      100K
                    </span>
                  </div>
                )}

                {tile.type === 'chaos' && (
                  <div className="relative z-[1] flex flex-col items-center justify-center px-0.5 w-full h-full">
                    <div className="h-4 w-5 sm:h-6 sm:w-7">
                      <SpecialTileArt type="chaos" themeId={themeId} />
                    </div>
                    <span className="text-[6px] sm:text-[7.8px] font-black tracking-tight leading-none text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.6)] truncate max-w-full">
                      {tileCopy.shortName}
                    </span>
                  </div>
                )}

                {tile.type === 'tax' && (
                  <div className="relative z-[1] flex flex-col items-center justify-center px-0.5 w-full h-full">
                    <div className="h-4 w-5 sm:h-5.5 sm:w-7">
                      <SpecialTileArt type="tax" themeId={themeId} />
                    </div>
                    <span className="text-[5.8px] sm:text-[7.5px] font-black tracking-tight leading-none truncate max-w-full">
                      {tileCopy.shortName}
                    </span>
                    <span className="mt-[1px] text-[5.5px] sm:text-[6.8px] font-mono tabular-nums leading-none font-black">
                      {isBlackedOut ? 'OFF' : '-10%'}
                    </span>
                  </div>
                )}

                {/* Bright Cream Property Tile with High-Contrast Dark Ink */}
                {tile.type === 'property' && (
                  <div
                    className={[
                      'relative z-[1] flex flex-col items-center justify-between leading-tight px-[2px] py-[2px] sm:py-[3px] w-full h-full',
                      tile.side === 'bottom'
                        ? 'pt-[7px] sm:pt-[9px]'
                        : tile.side === 'top'
                          ? 'pb-[7px] sm:pb-[9px]'
                          : tile.side === 'left'
                            ? 'pr-[7px] sm:pr-[9px]'
                            : 'pl-[7px] sm:pl-[9px]',
                    ].join(' ')}
                  >
                    <span className="w-full truncate text-[6.3px] sm:text-[8.6px] font-black text-[#3b2109] leading-[1.05] tracking-tight">
                      {tileCopy.shortName}
                    </span>

                    <div className="flex-1 min-h-0 flex items-center justify-center w-full my-[1px]">
                      {owner && prop ? (
                        <BuildingModel3D
                          level={prop.level}
                          ownerColor={owner.color}
                          themeId={themeId}
                        />
                      ) : (
                        <div className="h-4 w-5.5 sm:h-6 sm:w-8 drop-shadow-[0_1px_1px_rgba(15,23,42,0.22)] group-hover:scale-110 transition-transform">
                          <CityLandmarkArt tileIndex={tile.index} themeId={themeId} />
                        </div>
                      )}
                    </div>

                    {owner && prop ? (
                      <span
                        className="inline-block rounded border border-black/15 px-1 py-[0.5px] text-[5.5px] sm:text-[7px] font-black leading-none text-white shadow-sm"
                        style={{ backgroundColor: owner.color }}
                      >
                        {prop.level === 4 ? 'LM' : `Lv.${prop.level}`}
                      </span>
                    ) : (
                      <span
                        className={`text-[6px] sm:text-[7.6px] font-mono tabular-nums leading-none font-extrabold ${
                          globalEvent === 'recession' ? 'text-emerald-700' : 'text-[#8a4f13]'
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

          {/* Center 6x6 Living Diorama Park & Dice Clearing */}
          <div
            className="relative flex flex-col items-center justify-center overflow-hidden rounded-xl sm:rounded-2xl border-2 p-2 sm:p-4 shadow-[inset_0_3px_14px_rgba(15,23,42,0.25)]"
            style={{
              gridRow: '2 / 8',
              gridColumn: '2 / 8',
              borderColor: theme.feltBorderColor,
            }}
          >
            <BoardCenterBackdrop
              theme={theme}
              chaosDeckActive={chaosDeckActive}
              fxQuality={fxQuality}
              chaosLabel={chaosTileCopy.shortName}
            />

            {selectModeLabel && (
              <div className="mb-2 z-20 flex items-center gap-1.5 rounded-full border-2 border-amber-700/60 bg-gradient-to-b from-yellow-200 to-amber-400 px-3 py-1 text-[10px] sm:text-xs font-black text-amber-950 shadow-lg max-w-[95%]">
                <Dices className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{selectModeLabel}</span>
              </div>
            )}

            {centerContent}
          </div>

          {/* Standing 3D Character Figurine Overlay Layer */}
          <div className="pointer-events-none absolute inset-1.5 sm:inset-2.5 z-20 overflow-visible">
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
                    zIndex: isCurrent ? 28 : 22,
                  }}
                >
                  <div
                    className="relative flex h-full w-full items-center justify-center"
                    style={{
                      transform: `translate3d(${offset.dx}%, ${offset.dy}%, 0)${
                        isCurrent && isMoving ? ' translateY(-10px)' : ''
                      }`,
                      transition: `transform ${GAME_CONSTANTS.HOP_DURATION_MS}ms cubic-bezier(0.34, 1.56, 0.64, 1)`,
                    }}
                  >
                    {/* Counter-rotate upright so figurine faces the camera in 3D tilted view */}
                    <div
                      className="relative flex items-end justify-center"
                      style={{
                        transform: is3D ? 'rotateX(-17deg) translateY(-14%)' : 'translateY(-8%)',
                        transformOrigin: '50% 90%',
                      }}
                    >
                      <CharacterToken3D
                        avatar={player.avatar}
                        playerColor={player.color}
                        size={
                          occupants.length >= 5
                            ? 'xs'
                            : occupants.length >= 2
                              ? 'sm'
                              : 'md'
                        }
                        active={isCurrent && !isMoving && fxQuality === 'full'}
                        moving={isCurrent && isMoving}
                        label={player.name}
                      />
                      {player.jailTurns > 0 && (
                        <Lock className="absolute -right-1 top-1 z-20 h-3.5 w-3.5 rounded-full border border-white bg-slate-800 p-[2px] text-amber-300 shadow" />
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
                  className="animate-float-money pointer-events-none absolute z-30 whitespace-nowrap font-mono text-xs sm:text-sm font-black tabular-nums"
                  style={{
                    left: `${leftPct}%`,
                    top: `${topPct}%`,
                    color: isPositive ? '#4ade80' : '#fb7185',
                    textShadow: '0 2px 0 rgba(15,23,42,0.9), 0 0 6px rgba(15,23,42,0.75)',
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
    </div>
  );
}


