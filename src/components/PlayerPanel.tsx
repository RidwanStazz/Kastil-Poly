import React from 'react';
import { Bot, Flame, Lock, Shield, VolumeX } from 'lucide-react';
import { COLOR_GROUP_ORDER, COLOR_GROUPS, formatSignedMoney } from '../data/boardData';
import { useLanguage } from '../context/LanguageContext';
import { useTheme } from '../context/ThemeContext';
import {
  getOwnedPropertyIndices,
  isPlayerNearWin,
  PlayerState,
  PropertyState,
} from '../game/rules';
import { AnimatedNumber } from './AnimatedNumber';
import { FloatingMoneyEvent } from './Board';
import { CharacterToken3D } from './CharacterToken3D';

export interface PlayerSpeechBubble {
  id: string;
  content: string;
  type: 'text' | 'quick' | 'emote';
}

interface PlayerPanelProps {
  players: PlayerState[];
  properties: Record<number, PropertyState>;
  currentPlayerIndex: number;
  floatingEvents: FloatingMoneyEvent[];
  variant: 'desktop' | 'mobile';
  speechBubbles?: Record<number, PlayerSpeechBubble>;
  hitPlayerId?: number | null;
  mutedPlayerIds?: Set<number>;
  localPlayerId?: number;
  speakingPlayerId?: number | null;
  compactSide?: boolean;
  onPlayerClick?: (playerId: number) => void;
}

export function PlayerPanel({
  players,
  properties,
  currentPlayerIndex,
  floatingEvents,
  variant,
  speechBubbles,
  hitPlayerId,
  mutedPlayerIds,
  localPlayerId,
  speakingPlayerId,
  compactSide = false,
  onPlayerClick,
}: PlayerPanelProps) {
  const { language, t } = useLanguage();
  const { getGroupMeta } = useTheme();

  if (variant === 'mobile') {
    const activeBubbles = players
      .map((p) => ({ player: p, bubble: speechBubbles?.[p.id] }))
      .filter((item): item is { player: PlayerState; bubble: PlayerSpeechBubble } => Boolean(item.bubble));

    // Full-visibility grid: 2->cols-2 (1x2), 3->cols-3 (1x3), 4->cols-2 (2x2), 5-6->cols-3 (2x3)
    const gridColsClass =
      players.length === 2 || players.length === 4 ? 'grid-cols-2' : 'grid-cols-3';
    const isDenseGrid = players.length >= 5;
    const isThreeWide = players.length === 3 || players.length >= 5;

    return (
      <div className="relative w-full">
        <div
          data-testid="mobile-player-grid"
          data-player-count={players.length}
          className={`grid ${gridColsClass} gap-1.5 px-2.5 py-1 w-full`}
        >
          {players.map((player) => {
            const active = player.id === currentPlayerIndex && !player.bankrupt;
            const ownedCount = getOwnedPropertyIndices(player.id, properties).length;
            const nearWin = !player.bankrupt && isPlayerNearWin(player.id, properties);
            const recentDelta = floatingEvents.find((ev) => ev.playerId === player.id);
            const isMuted = mutedPlayerIds?.has(player.id) ?? false;
            const isHit = hitPlayerId === player.id;
            const canInteract = Boolean(onPlayerClick && !player.bankrupt && player.id !== localPlayerId);

            const cardClasses = [
              `relative min-w-0 w-full rounded-2xl ${isDenseGrid ? 'px-1.5 py-1' : 'px-2 py-1.5'} border-2 transition-all duration-200 text-left flex items-center ${isThreeWide ? 'gap-1' : 'gap-1.5'}`,
              active
                ? 'bg-gradient-to-b from-[#38bdf8] via-[#0284c7] to-[#0369a1] border-[#fde047] shadow-[0_3px_0_#075985,0_0_14px_rgba(253,224,71,0.55)]'
                : 'bg-gradient-to-b from-[#1d7ab8] via-[#125d94] to-[#0d426c] border-[#93c5fd]/75 shadow-[0_3px_0_#082f49]',
              player.bankrupt ? 'opacity-45 grayscale' : '',
              isHit ? 'animate-avatar-hit ring-2 ring-rose-400' : '',
              canInteract ? 'cursor-pointer active:scale-[0.97]' : '',
            ].join(' ');

            const inner = (
              <>
                <span
                  data-player-avatar={player.id}
                  className={`relative flex ${isThreeWide ? 'h-7 w-7' : 'h-8 w-8'} shrink-0 items-center justify-center overflow-hidden rounded-full border-2 shadow-sm ${
                    active ? 'border-[#fde047] ring-1 ring-yellow-200/80' : 'border-white/90'
                  } ${speakingPlayerId === player.id ? 'animate-speaking-ring ring-2 ring-yellow-300' : ''}`}
                  style={{
                    background: `radial-gradient(circle at 30% 25%, #fffef5, ${player.lightColor} 45%, ${player.color} 95%)`,
                  }}
                >
                  <CharacterToken3D
                    avatar={player.avatar}
                    playerColor={player.color}
                    size="xs"
                    portraitOnly
                    showPedestal={false}
                  />
                </span>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-0.5 min-w-0">
                    <span className={`truncate ${isThreeWide ? 'text-[9.5px]' : 'text-[10.5px]'} font-black text-white leading-none drop-shadow-[0_1px_1px_rgba(0,0,0,0.5)]`}>
                      {player.name}
                    </span>
                    {isMuted && (
                      <VolumeX className="h-2.5 w-2.5 shrink-0 text-rose-200" aria-label={t.mutedTag} />
                    )}
                    {player.isBot && !player.bankrupt && (
                      <Bot className="h-2.5 w-2.5 shrink-0 text-sky-200" />
                    )}
                    {player.jailTurns > 0 && !player.bankrupt && (
                      <Lock className="h-2.5 w-2.5 shrink-0 text-yellow-200" />
                    )}
                  </div>

                  <div className="mt-0.5 flex items-center justify-between gap-1 min-w-0">
                    {player.bankrupt ? (
                      <span className="text-[9px] font-black text-rose-200 truncate">{t.bankrupt}</span>
                    ) : (
                      <>
                        <span className="inline-flex items-center rounded-md bg-slate-950/40 px-1 py-[1px] border border-white/15 shrink-0">
                          <AnimatedNumber
                            value={player.cash}
                            className={`${isThreeWide ? 'text-[9.5px]' : 'text-[10.5px]'} font-black text-[#fef08a] leading-none drop-shadow-[0_1px_0_rgba(0,0,0,0.75)] tabular-nums`}
                          />
                        </span>
                        <span className="flex items-center gap-0.5 text-[8.5px] font-black text-sky-100 leading-none shrink-0 tabular-nums">
                          {nearWin && <Flame className="h-2.5 w-2.5 text-amber-300 animate-pulse" />}
                          {player.shields > 0 && <Shield className="h-2.5 w-2.5 text-emerald-300" />}
                          <span>{ownedCount}</span>
                        </span>
                      </>
                    )}
                  </div>
                </div>

                {recentDelta && (
                  <span
                    key={recentDelta.id}
                    className="animate-float-money pointer-events-none absolute left-1/2 -top-2 z-20 font-mono text-[10.5px] font-black whitespace-nowrap"
                    style={{
                      color: recentDelta.amount >= 0 ? '#4ade80' : '#fb7185',
                      textShadow: '0 2px 0 rgba(15,23,42,0.9)',
                    }}
                  >
                    {formatSignedMoney(recentDelta.amount)}
                  </span>
                )}
              </>
            );

            return canInteract ? (
              <button
                key={player.id}
                type="button"
                onClick={() => onPlayerClick?.(player.id)}
                aria-label={player.name}
                className={cardClasses}
              >
                {inner}
              </button>
            ) : (
              <div key={player.id} className={cardClasses}>
                {inner}
              </div>
            );
          })}
        </div>

        {activeBubbles.length > 0 && (
          <div className="pointer-events-none absolute left-3 right-3 top-full z-40 mt-1 flex flex-wrap justify-center gap-1.5">
            {activeBubbles.map(({ player, bubble }) => (
              <div
                key={bubble.id}
                className="animate-bubble-pop inline-flex items-center gap-1.5 max-w-[85%] rounded-2xl border-2 border-[#b87e30] bg-[#fffdf5] px-2.5 py-1 shadow-xl"
              >
                <span
                  className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-[9px] leading-none"
                  style={{ backgroundColor: player.color }}
                >
                  {player.avatar}
                </span>
                <span
                  className={
                    bubble.type === 'emote'
                      ? 'text-lg leading-none'
                      : 'truncate text-[11px] font-extrabold text-[#3b2109]'
                  }
                >
                  {bubble.content}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  const compactDesktop = compactSide || players.length >= 5;

  return (
    <div className={`flex flex-col ${compactSide ? 'gap-1.5' : compactDesktop ? 'gap-2' : 'gap-2.5'} w-full`}>
      {players.map((player) => {
        const active = player.id === currentPlayerIndex && !player.bankrupt;
        const ownedIndices = getOwnedPropertyIndices(player.id, properties);
        const nearWin = !player.bankrupt && isPlayerNearWin(player.id, properties);
        const recentDelta = floatingEvents.find((ev) => ev.playerId === player.id);
        const bubble = speechBubbles?.[player.id];
        const isMuted = mutedPlayerIds?.has(player.id) ?? false;
        const isHit = hitPlayerId === player.id;
        const canInteract = Boolean(onPlayerClick && !player.bankrupt && player.id !== localPlayerId);

        const cardClasses = [
          `relative w-full min-w-0 text-left rounded-2xl ${compactSide ? 'px-2 py-1.5' : compactDesktop ? 'p-2.5' : 'p-3'} border-2 transition-all duration-200`,
          active
            ? 'bg-gradient-to-b from-[#38bdf8] via-[#0284c7] to-[#0369a1] border-[#fde047] shadow-[0_3px_0_#075985,0_0_16px_rgba(253,224,71,0.45)]'
            : 'bg-gradient-to-b from-[#1f7bb8] via-[#135c91] to-[#0e426c] border-[#93c5fd]/70 shadow-[0_3px_0_#082f49]',
          player.bankrupt ? 'opacity-45 grayscale' : '',
          isHit ? 'animate-avatar-hit ring-2 ring-rose-400' : '',
          canInteract ? 'cursor-pointer hover:brightness-105 active:scale-[0.985]' : '',
        ].join(' ');

        const inner = (
          <>
            {recentDelta && (
              <span
                key={recentDelta.id}
                className="animate-float-money pointer-events-none absolute right-6 top-1 z-20 font-mono text-xs font-black whitespace-nowrap"
                style={{
                  color: recentDelta.amount >= 0 ? '#4ade80' : '#fb7185',
                  textShadow: '0 2px 0 rgba(15,23,42,0.9)',
                }}
              >
                {formatSignedMoney(recentDelta.amount)}
              </span>
            )}

            {bubble && (
              <div
                key={bubble.id}
                className={`animate-bubble-pop pointer-events-none absolute left-4 -top-5 z-40 max-w-[200px] truncate rounded-2xl border-2 border-[#b87e30] bg-[#fffdf5] px-2.5 py-1 shadow-xl ${
                  bubble.type === 'emote'
                    ? 'text-2xl leading-none'
                    : 'text-[11px] font-extrabold text-[#3b2109]'
                }`}
              >
                {bubble.content}
              </div>
            )}

            {compactSide ? (
              <div className="flex items-center gap-2 min-w-0 w-full">
                <span
                  data-player-avatar={player.id}
                  className={`relative flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 shadow-md ${
                    active ? 'border-[#fde047] ring-1 ring-yellow-200/80' : 'border-white'
                  } ${speakingPlayerId === player.id ? 'animate-speaking-ring ring-2 ring-yellow-300' : ''}`}
                  style={{
                    background: `radial-gradient(circle at 30% 25%, #fffef5, ${player.lightColor} 45%, ${player.color} 95%)`,
                  }}
                >
                  <CharacterToken3D
                    avatar={player.avatar}
                    playerColor={player.color}
                    size="xs"
                    portraitOnly
                    showPedestal={false}
                  />
                </span>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1 min-w-0">
                    <span className="truncate text-[11.5px] font-black text-white leading-tight drop-shadow-[0_1px_1px_rgba(0,0,0,0.5)]">
                      {player.name}
                    </span>
                    {player.isBot && <Bot className="h-3 w-3 shrink-0 text-sky-200" />}
                    {isMuted && (
                      <VolumeX className="h-2.5 w-2.5 shrink-0 text-rose-200" aria-label={t.mutedTag} />
                    )}
                    {active && (
                      <span
                        className="ml-auto h-2 w-2 shrink-0 rounded-full bg-[#fde047] ring-2 ring-amber-900/40"
                        title={t.turnLabel}
                        aria-label={t.turnLabel}
                      />
                    )}
                  </div>

                  <div className="mt-0.5 flex items-center justify-between gap-1 min-w-0">
                    {player.bankrupt ? (
                      <span className="text-[10px] font-black text-rose-200 truncate">{t.bankrupt}</span>
                    ) : (
                      <>
                        <span className="inline-flex items-center rounded-md border border-white/20 bg-slate-950/40 px-1.5 py-[1px] shrink-0">
                          <AnimatedNumber
                            value={player.cash}
                            className="text-[11px] font-black text-[#fef08a] leading-none drop-shadow-[0_1px_0_rgba(0,0,0,0.8)] tabular-nums"
                          />
                        </span>
                        <span className="flex items-center gap-1 text-[9.5px] font-bold text-sky-100/90 leading-none shrink-0 tabular-nums">
                          {player.jailTurns > 0 ? (
                            <Lock className="h-2.5 w-2.5 text-yellow-200" />
                          ) : (
                            <span>{ownedIndices.length}</span>
                          )}
                          {player.shields > 0 && <Shield className="h-2.5 w-2.5 text-emerald-300" />}
                        </span>
                      </>
                    )}
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    data-player-avatar={player.id}
                    className={`flex ${compactDesktop ? 'h-9 w-9' : 'h-11 w-11'} shrink-0 items-center justify-center overflow-hidden rounded-full border-2 shadow-md ${
                      active ? 'border-[#fde047]' : 'border-white'
                    } ${speakingPlayerId === player.id ? 'animate-speaking-ring ring-2 ring-yellow-300' : ''}`}
                    style={{
                      background: `radial-gradient(circle at 30% 25%, #fffef5, ${player.lightColor} 45%, ${player.color} 95%)`,
                    }}
                  >
                    <CharacterToken3D
                      avatar={player.avatar}
                      playerColor={player.color}
                      size={compactDesktop ? 'xs' : 'sm'}
                      portraitOnly
                      showPedestal={false}
                    />
                  </span>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1">
                      <span className={`truncate ${compactDesktop ? 'text-xs' : 'text-sm'} font-black text-white drop-shadow-[0_1px_1px_rgba(0,0,0,0.45)]`}>
                        {player.name}
                      </span>
                      {player.isBot && <Bot className="h-3 w-3 shrink-0 text-sky-200" />}
                      {isMuted && (
                        <span
                          className="inline-flex items-center gap-0.5 rounded bg-rose-600/80 px-1 py-[1px] text-[9px] font-bold text-white"
                          title={t.mutedTag}
                        >
                          <VolumeX className="h-2.5 w-2.5" />
                        </span>
                      )}
                      {active && (
                        <span className="rounded-full bg-[#fde047] px-1.5 py-[1px] text-[8.5px] font-black text-amber-950 whitespace-nowrap shadow-sm">
                          {t.turnLabel}
                        </span>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold text-sky-100/90">
                      {player.bankrupt ? (
                        <span className="font-black text-rose-200">{t.bankrupt}</span>
                      ) : player.jailTurns > 0 ? (
                        <span className="inline-flex items-center gap-1 text-yellow-200">
                          <Lock className="h-3 w-3" />
                          {t.inJail} · {player.jailTurns}
                        </span>
                      ) : (
                        <span>
                          {ownedIndices.length} {t.propertiesCount}
                        </span>
                      )}
                      {player.shields > 0 && !player.bankrupt && (
                        <span className="inline-flex items-center gap-0.5 rounded-full bg-emerald-400/25 border border-emerald-200/60 px-1.5 py-[1px] text-[10px] font-black text-emerald-100">
                          <Shield className="h-2.5 w-2.5" />
                          {player.shields}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {!player.bankrupt && (
                  <div className="rounded-xl border border-white/25 bg-slate-950/35 px-2.5 py-1 shadow-inner shrink-0">
                    <AnimatedNumber
                      value={player.cash}
                      className="text-sm sm:text-base font-black text-[#fef08a] drop-shadow-[0_1px_0_rgba(0,0,0,0.8)]"
                    />
                  </div>
                )}
              </div>
            )}

            {nearWin && (
              <div className="mt-2 inline-flex items-center gap-1 rounded-full border border-yellow-200 bg-orange-500/90 px-2 py-0.5 text-[10px] font-black text-white shadow animate-pulse">
                <Flame className="h-3 w-3 text-yellow-200" />
                <span>{t.nearWinBadge}</span>
              </div>
            )}

            {!player.bankrupt && !compactSide && (
              <div className="mt-2.5 flex items-center justify-between gap-1 pt-2 border-t border-white/20">
                {COLOR_GROUP_ORDER.map((groupId) => {
                  const group = COLOR_GROUPS[groupId];
                  const themedGroup = getGroupMeta(groupId, language);
                  const ownedInGroup = group.tileIndices.filter(
                    (idx) => properties[idx]?.ownerId === player.id
                  ).length;
                  const fullSet = ownedInGroup === group.tileIndices.length;

                  return (
                    <div
                      key={groupId}
                      className={`flex items-center gap-[2px] rounded-md px-1 py-0.5 ${
                        fullSet ? 'bg-white/25 ring-1 ring-yellow-200' : ''
                      }`}
                      title={`${themedGroup.label}: ${ownedInGroup}/3`}
                    >
                      {group.tileIndices.map((idx) => {
                        const owns = properties[idx]?.ownerId === player.id;
                        return (
                          <span
                            key={idx}
                            className="h-2 w-2 rounded-full border border-black/20 transition-colors"
                            style={{
                              backgroundColor: owns ? themedGroup.hex : 'rgba(255,255,255,0.22)',
                              boxShadow: owns && fullSet ? `0 0 6px ${themedGroup.hex}` : undefined,
                            }}
                          />
                        );
                      })}
                    </div>
                  );
                })}
              </div>
            )}
          </>
        );

        return canInteract ? (
          <button
            key={player.id}
            type="button"
            onClick={() => onPlayerClick?.(player.id)}
            aria-label={player.name}
            className={cardClasses}
          >
            {inner}
          </button>
        ) : (
          <div key={player.id} className={cardClasses}>
            {inner}
          </div>
        );
      })}
    </div>
  );
}
