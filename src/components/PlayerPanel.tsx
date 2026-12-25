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
  onPlayerClick,
}: PlayerPanelProps) {
  const { language, t } = useLanguage();
  const { getGroupMeta } = useTheme();

  if (variant === 'mobile') {
    const activeBubbles = players
      .map((p) => ({ player: p, bubble: speechBubbles?.[p.id] }))
      .filter((item): item is { player: PlayerState; bubble: PlayerSpeechBubble } => Boolean(item.bubble));

    return (
      <div className="relative w-full">
        <div className="flex items-stretch gap-2 overflow-x-auto no-scrollbar px-3 py-1.5 w-full">
          {players.map((player) => {
            const active = player.id === currentPlayerIndex && !player.bankrupt;
            const ownedCount = getOwnedPropertyIndices(player.id, properties).length;
            const nearWin = !player.bankrupt && isPlayerNearWin(player.id, properties);
            const recentDelta = floatingEvents.find((ev) => ev.playerId === player.id);
            const isMuted = mutedPlayerIds?.has(player.id) ?? false;
            const isHit = hitPlayerId === player.id;
            const canInteract = Boolean(onPlayerClick && !player.bankrupt && player.id !== localPlayerId);

            const cardClasses = [
              'relative flex-1 min-w-[88px] rounded-xl px-2.5 py-1.5 border transition-all duration-200 text-left',
              active
                ? 'bg-white/[0.15] border-amber-300/70 shadow-[0_0_16px_rgba(245,196,81,0.22)]'
                : 'bg-white/[0.06] border-white/10',
              player.bankrupt ? 'opacity-45 grayscale' : '',
              isHit ? 'animate-avatar-hit ring-2 ring-rose-400/70' : '',
              canInteract ? 'cursor-pointer active:scale-[0.97]' : '',
            ].join(' ');

            const inner = (
              <>
                <div className="flex items-center gap-1">
                  <span
                    data-player-avatar={player.id}
                    className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border border-white/80 text-[9px] font-extrabold text-slate-950 leading-none ${
                      speakingPlayerId === player.id ? 'animate-speaking-ring ring-2 ring-amber-300' : ''
                    }`}
                    style={{
                      background: `radial-gradient(circle at 30% 30%, ${player.lightColor}, ${player.color} 72%)`,
                    }}
                  >
                    {player.avatar || player.id + 1}
                  </span>
                  <span className="truncate text-[10.5px] font-bold text-white leading-none flex-1 min-w-0">
                    {player.name}
                  </span>
                  {isMuted && (
                    <VolumeX className="h-2.5 w-2.5 shrink-0 text-rose-300" aria-label={t.mutedTag} />
                  )}
                  {player.isBot && !player.bankrupt && (
                    <Bot className="h-2.5 w-2.5 shrink-0 text-sky-300" />
                  )}
                  {player.shields > 0 && !player.bankrupt && (
                    <span
                      className="inline-flex items-center gap-[1px] rounded bg-teal-400/20 px-1 py-[1px] text-[8px] font-bold text-teal-200 shrink-0"
                      title={`${t.shieldBadge}: ${player.shields}`}
                    >
                      <Shield className="h-2.5 w-2.5" />
                      {player.shields}
                    </span>
                  )}
                  {player.jailTurns > 0 && !player.bankrupt && (
                    <Lock className="h-2.5 w-2.5 shrink-0 text-amber-300" />
                  )}
                </div>

                <div className="mt-1 flex items-baseline justify-between gap-1">
                  {player.bankrupt ? (
                    <span className="text-[10px] font-bold text-rose-300">{t.bankrupt}</span>
                  ) : (
                    <>
                      <AnimatedNumber
                        value={player.cash}
                        className="text-[11px] font-bold text-emerald-200 leading-none"
                      />
                      <span className="flex items-center gap-1 text-[9px] font-mono text-slate-400 leading-none">
                        {nearWin && <Flame className="h-2.5 w-2.5 text-orange-400 animate-pulse" />}
                        {ownedCount}
                      </span>
                    </>
                  )}
                </div>

                {recentDelta && (
                  <span
                    key={recentDelta.id}
                    className="animate-float-money pointer-events-none absolute left-1/2 top-0 z-20 font-mono text-[10px] font-extrabold whitespace-nowrap drop-shadow"
                    style={{ color: recentDelta.amount >= 0 ? '#4ade80' : '#fb7185' }}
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
                className="animate-bubble-pop inline-flex items-center gap-1.5 max-w-[85%] rounded-2xl border border-white/25 bg-[#10192c]/95 px-2.5 py-1 shadow-xl backdrop-blur-xl"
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
                      : 'truncate text-[11px] font-bold text-white'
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

  const compactDesktop = players.length >= 5;

  return (
    <div className={`flex flex-col ${compactDesktop ? 'gap-2' : 'gap-3'} w-full`}>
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
          `relative w-full text-left rounded-2xl ${compactDesktop ? 'p-2.5' : 'p-3.5'} border transition-all duration-200`,
          active
            ? 'glass-panel border-amber-300/70 bg-white/[0.13] shadow-[0_8px_28px_-6px_rgba(245,196,81,0.28)]'
            : 'bg-white/[0.06] border-white/12',
          player.bankrupt ? 'opacity-45 grayscale' : '',
          isHit ? 'animate-avatar-hit ring-2 ring-rose-400/70' : '',
          canInteract ? 'cursor-pointer hover:bg-white/[0.1] active:scale-[0.985]' : '',
        ].join(' ');

        const inner = (
          <>
            {recentDelta && (
              <span
                key={recentDelta.id}
                className="animate-float-money pointer-events-none absolute right-6 top-2 z-20 font-mono text-xs font-extrabold whitespace-nowrap drop-shadow-[0_2px_6px_rgba(0,0,0,0.85)]"
                style={{ color: recentDelta.amount >= 0 ? '#4ade80' : '#fb7185' }}
              >
                {formatSignedMoney(recentDelta.amount)}
              </span>
            )}

            {bubble && (
              <div
                key={bubble.id}
                className={`animate-bubble-pop pointer-events-none absolute left-4 -top-5 z-40 max-w-[200px] truncate rounded-2xl border border-white/25 bg-[#10192c]/95 px-2.5 py-1 shadow-2xl backdrop-blur-xl ${
                  bubble.type === 'emote'
                    ? 'text-2xl leading-none'
                    : 'text-[11px] font-bold text-white'
                }`}
              >
                {bubble.content}
              </div>
            )}

            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span
                  data-player-avatar={player.id}
                  className={`flex ${compactDesktop ? 'h-7 w-7 text-sm' : 'h-8 w-8 text-base'} shrink-0 items-center justify-center rounded-full border-2 border-white font-extrabold text-slate-950 shadow leading-none ${
                    speakingPlayerId === player.id ? 'animate-speaking-ring ring-2 ring-amber-300' : ''
                  }`}
                  style={{
                    background: `radial-gradient(circle at 30% 30%, ${player.lightColor}, ${player.color} 72%)`,
                  }}
                >
                  {player.avatar || player.id + 1}
                </span>
                <div className="min-w-0">
                  <div className="flex items-center gap-1">
                    <span className={`truncate ${compactDesktop ? 'text-xs' : 'text-sm'} font-bold text-white`}>
                      {player.name}
                    </span>
                    {player.isBot && <Bot className="h-3 w-3 shrink-0 text-sky-300" />}
                    {isMuted && (
                      <span
                        className="inline-flex items-center gap-0.5 rounded bg-rose-500/20 px-1 py-[1px] text-[9px] font-bold text-rose-200"
                        title={t.mutedTag}
                      >
                        <VolumeX className="h-2.5 w-2.5" />
                      </span>
                    )}
                    {active && (
                      <span className="text-[9.5px] font-bold text-amber-300 whitespace-nowrap">
                        {t.turnLabel}
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-400">
                    {player.bankrupt ? (
                      <span className="font-bold text-rose-300">{t.bankrupt}</span>
                    ) : player.jailTurns > 0 ? (
                      <span className="inline-flex items-center gap-1 text-amber-200">
                        <Lock className="h-3 w-3" />
                        {t.inJail} · {player.jailTurns}
                      </span>
                    ) : (
                      <span>
                        {ownedIndices.length} {t.propertiesCount}
                      </span>
                    )}
                    {player.shields > 0 && !player.bankrupt && (
                      <span className="inline-flex items-center gap-0.5 rounded bg-teal-400/20 border border-teal-300/35 px-1.5 py-[1px] text-[10px] font-bold text-teal-200">
                        <Shield className="h-2.5 w-2.5" />
                        {player.shields}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {!player.bankrupt && (
                <AnimatedNumber
                  value={player.cash}
                  className="text-base font-extrabold text-emerald-200 shrink-0"
                />
              )}
            </div>

            {nearWin && (
              <div className="mt-2 inline-flex items-center gap-1 rounded-full border border-orange-400/50 bg-orange-500/20 px-2 py-0.5 text-[10px] font-bold text-orange-200 animate-pulse">
                <Flame className="h-3 w-3 text-orange-300" />
                <span>{t.nearWinBadge}</span>
              </div>
            )}

            {!player.bankrupt && (
              <div className="mt-3 flex items-center justify-between gap-1.5 pt-2.5 border-t border-white/[0.08]">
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
                        fullSet ? 'bg-white/12 ring-1 ring-white/25' : ''
                      }`}
                      title={`${themedGroup.label}: ${ownedInGroup}/3`}
                    >
                      {group.tileIndices.map((idx) => {
                        const owns = properties[idx]?.ownerId === player.id;
                        return (
                          <span
                            key={idx}
                            className="h-2 w-2 rounded-full transition-colors"
                            style={{
                              backgroundColor: owns ? themedGroup.hex : 'rgba(255,255,255,0.14)',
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
