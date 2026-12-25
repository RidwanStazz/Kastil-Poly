import React, { useEffect, useRef, useState } from 'react';
import {
  Handshake,
  Headphones,
  MessageCircle,
  Pause,
  Play,
  ScrollText,
  Send,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  ChatMessage,
  QUICK_CHATS,
  SOCIAL_CONSTANTS,
  SOUND_EMOTES,
  SoundEmoteId,
  THROWABLE_ITEMS,
  ThrowableItemType,
} from '../data/socialData';
import { useLanguage } from '../context/LanguageContext';
import { PlayerState } from '../game/rules';
import { formatTimeHHMM, formatVoiceDuration } from '../utils/voiceRecorder';
import { ActivityLog, LogEntry } from './ActivityLog';
import { VoicePTTButton } from './VoicePTTButton';

interface ChatPanelBodyProps {
  messages: ChatMessage[];
  mutedPlayerIds: Set<number>;
  playingVoiceId: string | null;
  voiceProgress: number;
  onTogglePlayVoice: (msg: ChatMessage) => void;
  onVoiceReady: (payload: { audioData: string; durationMs: number }) => void;
  onVoiceNotice: (message: string) => void;
  onSendText: (raw: string) => void;
  onSendQuick: (quickId: string, label: string) => void;
  cooldownNotice: boolean;
}

const WAVE_HEIGHTS = [35, 62, 48, 84, 58, 95, 42, 76, 65, 90, 50, 72, 40, 68, 82, 46, 58, 36];

function ChatPanelBody({
  messages,
  mutedPlayerIds,
  playingVoiceId,
  voiceProgress,
  onTogglePlayVoice,
  onVoiceReady,
  onVoiceNotice,
  onSendText,
  onSendQuick,
  cooldownNotice,
}: ChatPanelBodyProps) {
  const { language, t } = useLanguage();
  const [draft, setDraft] = useState('');
  const listEndRef = useRef<HTMLDivElement | null>(null);

  const visibleMessages = messages.filter((m) => !mutedPlayerIds.has(m.senderId));

  useEffect(() => {
    listEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [visibleMessages.length]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.trim()) return;
    onSendText(draft);
    setDraft('');
  };

  return (
    <div className="flex flex-col flex-1 min-h-0">
      {/* Messages */}
      <div className="thin-scroll flex-1 overflow-y-auto px-1 space-y-2 min-h-0">
        {visibleMessages.length === 0 ? (
          <p className="text-xs text-slate-400 text-center py-6 px-3 leading-relaxed">
            {t.chatEmpty}
          </p>
        ) : (
          visibleMessages.map((msg) => {
            const isVoice = msg.type === 'voice';
            const isPlayingThis = isVoice && playingVoiceId === msg.id;

            return (
              <div
                key={msg.id}
                className="flex items-start gap-2 rounded-xl bg-white/[0.05] border border-white/[0.06] px-2.5 py-1.5"
              >
                <span
                  className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-white/75 text-xs leading-none"
                  style={{ backgroundColor: msg.senderColor }}
                >
                  {msg.senderAvatar}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-1.5">
                    <div className="flex items-baseline gap-1 min-w-0">
                      <span
                        className="truncate text-[11px] font-extrabold"
                        style={{ color: msg.senderColor }}
                      >
                        {msg.senderName}
                      </span>
                      {msg.type === 'quick' && (
                        <span className="text-[9px] text-amber-300/80 font-semibold">•</span>
                      )}
                    </div>
                    <span className="text-[9px] font-mono text-slate-400 shrink-0">
                      {formatTimeHHMM(msg.createdAt)}
                    </span>
                  </div>

                  {isVoice ? (
                    <div className="mt-1 flex items-center gap-2 rounded-xl bg-black/25 border border-white/10 px-2 py-1.5">
                      <button
                        type="button"
                        onClick={() => onTogglePlayVoice(msg)}
                        aria-label={isPlayingThis ? t.voiceStopBtn : t.voicePlayBtn}
                        className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-amber-400/90 text-slate-950 hover:bg-amber-300 active:scale-90 transition"
                      >
                        {isPlayingThis ? (
                          <Pause className="h-3.5 w-3.5" />
                        ) : (
                          <Play className="h-3.5 w-3.5 ml-0.5" />
                        )}
                      </button>

                      <div className="flex-1 flex items-center gap-[2px] h-5 min-w-0" aria-hidden="true">
                        {WAVE_HEIGHTS.map((h, idx) => {
                          const barPct = ((idx + 1) / WAVE_HEIGHTS.length) * 100;
                          const filled = isPlayingThis && barPct <= voiceProgress * 100;
                          return (
                            <span
                              key={idx}
                              className={`flex-1 rounded-full transition-colors ${
                                filled ? 'bg-amber-300' : 'bg-white/25'
                              } ${isPlayingThis ? 'animate-pulse' : ''}`}
                              style={{ height: `${h}%` }}
                            />
                          );
                        })}
                      </div>

                      <span className="font-mono text-[10px] font-bold text-amber-200 shrink-0 tabular-nums">
                        {formatVoiceDuration(msg.durationMs ?? 0)}
                      </span>
                    </div>
                  ) : (
                    <div
                      className={
                        msg.type === 'emote'
                          ? 'text-xl leading-tight mt-0.5'
                          : 'text-xs text-slate-100 leading-snug break-words'
                      }
                    >
                      {msg.content}
                    </div>
                  )}
                </div>
              </div>
            );
          })
        )}
        <div ref={listEndRef} />
      </div>

      {/* Cooldown Hint */}
      {cooldownNotice && (
        <div className="mt-1.5 text-center text-[10px] font-semibold text-amber-300">
          {t.cooldownNotice}
        </div>
      )}

      {/* 8 Contextual Quick Chats (1-tap horizontal row) */}
      <div className="mt-2 flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1 shrink-0">
        {QUICK_CHATS.map((q) => {
          const label = language === 'id' ? q.labelId : q.labelEn;
          return (
            <button
              key={q.id}
              type="button"
              onClick={() => onSendQuick(q.id, label)}
              className="shrink-0 rounded-full border border-white/15 bg-white/[0.08] px-2.5 py-1 text-[10.5px] font-semibold text-slate-100 hover:bg-amber-400/20 hover:border-amber-300/50 active:scale-95 transition whitespace-nowrap"
            >
              {label}
            </button>
          );
        })}
      </div>

      {/* Text Input + Mini PTT Mic + Send */}
      <form onSubmit={handleSubmit} className="mt-1.5 flex items-center gap-1.5 shrink-0">
        <input
          type="text"
          value={draft}
          maxLength={SOCIAL_CONSTANTS.MAX_TEXT_LENGTH}
          onChange={(e) => setDraft(e.target.value)}
          placeholder={t.chatPlaceholder}
          aria-label={t.chatPlaceholder}
          className="flex-1 min-w-0 rounded-xl bg-black/30 border border-white/15 px-3 py-2 text-xs text-white placeholder:text-slate-400 focus:outline-none focus:border-amber-300/60"
        />
        <VoicePTTButton
          variant="mini"
          onVoiceReady={onVoiceReady}
          onNotice={onVoiceNotice}
        />
        <button
          type="submit"
          disabled={!draft.trim()}
          aria-label={t.chatSend}
          className="gold-cta flex h-9 w-9 shrink-0 items-center justify-center rounded-xl disabled:opacity-40 transition"
        >
          <Send className="h-3.5 w-3.5" />
        </button>
      </form>
    </div>
  );
}

interface SocialHubDesktopProps {
  activeTab: 'chat' | 'log';
  onChangeTab: (tab: 'chat' | 'log') => void;
  unreadCount: number;
  messages: ChatMessage[];
  logs: LogEntry[];
  chatMuted: boolean;
  autoPlayVoice: boolean;
  playingVoiceId: string | null;
  voiceProgress: number;
  mutedPlayerIds: Set<number>;
  cooldownNotice: boolean;
  onToggleChatMute: () => void;
  onToggleAutoPlayVoice: () => void;
  onTogglePlayVoice: (msg: ChatMessage) => void;
  onVoiceReady: (payload: { audioData: string; durationMs: number }) => void;
  onVoiceNotice: (message: string) => void;
  onSendText: (raw: string) => void;
  onSendQuick: (quickId: string, label: string) => void;
  footerActions?: React.ReactNode;
}

export function SocialHubDesktop({
  activeTab,
  onChangeTab,
  unreadCount,
  messages,
  logs,
  chatMuted,
  autoPlayVoice,
  playingVoiceId,
  voiceProgress,
  mutedPlayerIds,
  cooldownNotice,
  onToggleChatMute,
  onToggleAutoPlayVoice,
  onTogglePlayVoice,
  onVoiceReady,
  onVoiceNotice,
  onSendText,
  onSendQuick,
  footerActions,
}: SocialHubDesktopProps) {
  const { t } = useLanguage();

  return (
    <div className="flex flex-col gap-2.5 w-full h-full min-h-0 max-h-[660px]">
      <div className="glass-panel flex flex-col rounded-2xl p-3.5 flex-1 min-h-[340px]">
        {/* Segmented Control Tabs + Auto-Play Voice + Mute Chat */}
        <div className="mb-2.5 flex items-center gap-1.5 shrink-0">
          <div className="flex-1 grid grid-cols-2 gap-1 rounded-xl bg-black/30 p-1 border border-white/10">
            <button
              type="button"
              onClick={() => onChangeTab('chat')}
              className={`relative flex items-center justify-center gap-1 rounded-lg py-1.5 text-xs font-bold transition ${
                activeTab === 'chat'
                  ? 'bg-white/18 text-white shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <MessageCircle className="h-3.5 w-3.5" />
              <span>{t.socialChatTab}</span>
              {unreadCount > 0 && activeTab !== 'chat' && (
                <span className="inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-rose-500 px-1 text-[9px] font-extrabold text-white">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => onChangeTab('log')}
              className={`flex items-center justify-center gap-1 rounded-lg py-1.5 text-xs font-bold transition ${
                activeTab === 'log'
                  ? 'bg-white/18 text-white shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <ScrollText className="h-3.5 w-3.5" />
              <span>{t.socialLogTab}</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onToggleAutoPlayVoice}
            aria-label={t.autoPlayVoice}
            title={`${t.autoPlayVoice}: ${autoPlayVoice ? 'ON' : 'OFF'}`}
            aria-pressed={autoPlayVoice}
            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border transition ${
              autoPlayVoice && !chatMuted
                ? 'bg-amber-400/20 border-amber-300/50 text-amber-200'
                : 'bg-white/[0.06] border-white/12 text-slate-400'
            }`}
          >
            <Headphones className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={onToggleChatMute}
            aria-label={chatMuted ? t.unmuteChat : t.muteChat}
            title={chatMuted ? t.unmuteChat : t.muteChat}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white/[0.07] border border-white/12 text-slate-200 hover:bg-white/15"
          >
            {chatMuted ? (
              <VolumeX className="h-3.5 w-3.5 text-rose-300" />
            ) : (
              <Volume2 className="h-3.5 w-3.5 text-emerald-300" />
            )}
          </button>
        </div>

        {activeTab === 'chat' ? (
          <ChatPanelBody
            messages={messages}
            mutedPlayerIds={mutedPlayerIds}
            playingVoiceId={playingVoiceId}
            voiceProgress={voiceProgress}
            onTogglePlayVoice={onTogglePlayVoice}
            onVoiceReady={onVoiceReady}
            onVoiceNotice={onVoiceNotice}
            onSendText={onSendText}
            onSendQuick={onSendQuick}
            cooldownNotice={cooldownNotice}
          />
        ) : (
          <div className="flex-1 min-h-0 overflow-hidden flex flex-col">
            <ActivityLog entries={logs} embedded />
          </div>
        )}
      </div>

      {footerActions && <div className="flex items-center gap-2 shrink-0">{footerActions}</div>}
    </div>
  );
}

interface MobileChatDrawerProps {
  messages: ChatMessage[];
  chatMuted: boolean;
  autoPlayVoice: boolean;
  playingVoiceId: string | null;
  voiceProgress: number;
  mutedPlayerIds: Set<number>;
  cooldownNotice: boolean;
  onToggleChatMute: () => void;
  onToggleAutoPlayVoice: () => void;
  onTogglePlayVoice: (msg: ChatMessage) => void;
  onVoiceReady: (payload: { audioData: string; durationMs: number }) => void;
  onVoiceNotice: (message: string) => void;
  onSendText: (raw: string) => void;
  onSendQuick: (quickId: string, label: string) => void;
  onClose: () => void;
}

export function MobileChatDrawer({
  messages,
  chatMuted,
  autoPlayVoice,
  playingVoiceId,
  voiceProgress,
  mutedPlayerIds,
  cooldownNotice,
  onToggleChatMute,
  onToggleAutoPlayVoice,
  onTogglePlayVoice,
  onVoiceReady,
  onVoiceNotice,
  onSendText,
  onSendQuick,
  onClose,
}: MobileChatDrawerProps) {
  const { t } = useLanguage();

  return (
    <div
      className="fixed inset-0 z-40 md:hidden flex flex-col justify-end bg-transparent"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={t.chatTitle}
    >
      <div
        className="animate-drawer-up flex flex-col h-[48dvh] min-h-[290px] w-full rounded-t-[26px] bg-[#0f172a]/90 backdrop-blur-2xl border-t border-white/20 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-[0_-18px_50px_rgba(0,0,0,0.65)]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-2 pb-2 mb-2 border-b border-white/10 shrink-0">
          <div className="flex items-center gap-2">
            <MessageCircle className="h-4 w-4 text-amber-300" />
            <h2 className="text-sm font-extrabold text-white">{t.chatTitle}</h2>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onToggleAutoPlayVoice}
              aria-label={t.autoPlayVoice}
              aria-pressed={autoPlayVoice}
              title={t.autoPlayVoice}
              className={`flex h-8 items-center gap-1 rounded-full px-2.5 text-[10px] font-bold border transition ${
                autoPlayVoice && !chatMuted
                  ? 'bg-amber-400/20 border-amber-300/50 text-amber-200'
                  : 'bg-white/10 border-white/10 text-slate-400'
              }`}
            >
              <Headphones className="h-3 w-3" />
              <span className="hidden xs:inline">{autoPlayVoice ? 'Auto' : 'Off'}</span>
            </button>
            <button
              type="button"
              onClick={onToggleChatMute}
              aria-label={chatMuted ? t.unmuteChat : t.muteChat}
              className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-slate-200"
            >
              {chatMuted ? (
                <VolumeX className="h-3.5 w-3.5 text-rose-300" />
              ) : (
                <Volume2 className="h-3.5 w-3.5 text-emerald-300" />
              )}
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label={t.close}
              className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-slate-200"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <ChatPanelBody
          messages={messages}
          mutedPlayerIds={mutedPlayerIds}
          playingVoiceId={playingVoiceId}
          voiceProgress={voiceProgress}
          onTogglePlayVoice={onTogglePlayVoice}
          onVoiceReady={onVoiceReady}
          onVoiceNotice={onVoiceNotice}
          onSendText={onSendText}
          onSendQuick={onSendQuick}
          cooldownNotice={cooldownNotice}
        />
      </div>
    </div>
  );
}

interface EmoteTrayPopoverProps {
  players: PlayerState[];
  senderId: number;
  cooldownNotice: boolean;
  showQuickChips?: boolean;
  onSendEmote: (emoteId: SoundEmoteId) => void;
  onThrowItem: (itemType: ThrowableItemType, targetPlayerId: number) => void;
  onSendQuick: (quickId: string, label: string) => void;
  onClose: () => void;
}

export function EmoteTrayPopover({
  players,
  senderId,
  cooldownNotice,
  showQuickChips = true,
  onSendEmote,
  onThrowItem,
  onSendQuick,
  onClose,
}: EmoteTrayPopoverProps) {
  const { language, t } = useLanguage();
  const [selectedThrow, setSelectedThrow] = useState<ThrowableItemType | null>(null);
  const targets = players.filter((p) => !p.bankrupt && p.id !== senderId);

  return (
    <div
      className="fixed inset-0 z-40 flex items-end justify-center md:justify-end md:pr-6 pb-[82px] md:pb-6 pointer-events-auto"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="animate-drawer-up w-[calc(100%-24px)] max-w-[360px] rounded-2xl bg-[#10192c]/94 backdrop-blur-2xl border border-white/20 p-3.5 shadow-[0_20px_50px_rgba(0,0,0,0.72)]"
        role="dialog"
        aria-label={t.emoteTrayTitle}
      >
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs font-extrabold text-white">{t.emoteTrayTitle}</span>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="flex h-6 w-6 items-center justify-center rounded-full bg-white/10 text-slate-300"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* 6 Sound Emotes */}
        <div className="text-[10px] font-bold text-slate-400 mb-1.5">{t.soundEmotesLabel}</div>
        <div className="grid grid-cols-6 gap-1.5 mb-3">
          {SOUND_EMOTES.map((em) => (
            <button
              key={em.id}
              type="button"
              onClick={() => {
                onSendEmote(em.id);
                onClose();
              }}
              title={language === 'id' ? em.labelId : em.labelEn}
              aria-label={language === 'id' ? em.labelId : em.labelEn}
              className="flex flex-col items-center justify-center rounded-xl bg-white/[0.07] border border-white/10 py-1.5 hover:bg-white/15 active:scale-90 transition"
            >
              <span className="text-xl leading-none">{em.emoji}</span>
            </button>
          ))}
        </div>

        {/* 4 Throwable Items */}
        <div className="text-[10px] font-bold text-slate-400 mb-1.5">{t.throwablesLabel}</div>
        <div className="grid grid-cols-4 gap-1.5 mb-2">
          {THROWABLE_ITEMS.map((item) => {
            const active = selectedThrow === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  if (targets.length === 1) {
                    onThrowItem(item.id, targets[0].id);
                    onClose();
                  } else {
                    setSelectedThrow(active ? null : item.id);
                  }
                }}
                className={`flex flex-col items-center justify-center rounded-xl border py-1.5 active:scale-90 transition ${
                  active
                    ? 'bg-amber-400/25 border-amber-300/70'
                    : 'bg-white/[0.07] border-white/10 hover:bg-white/15'
                }`}
              >
                <span className="text-lg leading-none">{item.emoji}</span>
                <span className="text-[9.5px] font-bold text-slate-200 mt-0.5">
                  {language === 'id' ? item.labelId : item.labelEn}
                </span>
              </button>
            );
          })}
        </div>

        {/* 1-tap Target Picker when throwing with 2+ rivals */}
        {selectedThrow && targets.length > 0 && (
          <div className="mb-2.5 rounded-xl bg-black/30 border border-white/10 p-2">
            <div className="text-[9.5px] font-semibold text-amber-200 mb-1.5">
              {t.pickTargetLabel}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {targets.map((target) => (
                <button
                  key={target.id}
                  type="button"
                  onClick={() => {
                    onThrowItem(selectedThrow, target.id);
                    onClose();
                  }}
                  className="inline-flex items-center gap-1 rounded-lg bg-white/10 border border-white/15 px-2 py-1 text-[10.5px] font-bold text-white hover:bg-amber-400/25 active:scale-95"
                >
                  <span>{target.avatar}</span>
                  <span>{target.name}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Quick Chat Shortcut Chips (Online only) */}
        {showQuickChips && (
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pt-1 border-t border-white/10">
            {QUICK_CHATS.slice(0, 5).map((q) => {
              const label = language === 'id' ? q.labelId : q.labelEn;
              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => {
                    onSendQuick(q.id, label);
                    onClose();
                  }}
                  className="shrink-0 rounded-full bg-white/[0.08] border border-white/12 px-2 py-0.5 text-[10px] font-semibold text-slate-200 hover:bg-amber-400/20 whitespace-nowrap"
                >
                  {label}
                </button>
              );
            })}
          </div>
        )}

        {cooldownNotice && (
          <p className="mt-1.5 text-center text-[10px] font-semibold text-amber-300">
            {t.cooldownNotice}
          </p>
        )}
      </div>
    </div>
  );
}

interface PlayerSocialPopoverProps {
  target: PlayerState;
  isMuted: boolean;
  canTrade: boolean;
  showMute?: boolean;
  onThrow: (itemType: ThrowableItemType) => void;
  onOpenTrade: () => void;
  onToggleMute: () => void;
  onClose: () => void;
}

export function PlayerSocialPopover({
  target,
  isMuted,
  canTrade,
  showMute = true,
  onThrow,
  onOpenTrade,
  onToggleMute,
  onClose,
}: PlayerSocialPopoverProps) {
  const { language, t } = useLanguage();

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 backdrop-blur-[2px] p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={target.name}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="glass-panel-strong w-full max-w-[290px] rounded-3xl p-4 border border-white/20 shadow-2xl"
      >
        <div className="flex items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2 min-w-0">
            <span
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 border-white text-base"
              style={{
                background: `radial-gradient(circle at 30% 30%, ${target.lightColor}, ${target.color} 78%)`,
              }}
            >
              {target.avatar}
            </span>
            <span className="truncate text-sm font-extrabold text-white">{target.name}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="flex h-7 w-7 items-center justify-center rounded-full bg-white/10 text-slate-300"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* 4 Quick Throws */}
        <div className="grid grid-cols-4 gap-2 mb-3">
          {THROWABLE_ITEMS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onThrow(item.id);
                onClose();
              }}
              aria-label={language === 'id' ? item.labelId : item.labelEn}
              className="flex flex-col items-center justify-center rounded-2xl bg-white/[0.08] border border-white/12 py-2 hover:bg-amber-400/20 hover:border-amber-300/50 active:scale-90 transition"
            >
              <span className="text-xl leading-none">{item.emoji}</span>
              <span className="text-[9.5px] font-bold text-slate-200 mt-1">
                {language === 'id' ? item.labelId : item.labelEn}
              </span>
            </button>
          ))}
        </div>

        <div className={showMute ? 'grid grid-cols-2 gap-2' : 'grid grid-cols-1 gap-2'}>
          <button
            type="button"
            disabled={!canTrade}
            onClick={() => {
              onOpenTrade();
              onClose();
            }}
            className="flex items-center justify-center gap-1.5 rounded-xl border border-amber-300/50 bg-amber-400/20 hover:bg-amber-400/30 py-2 text-xs font-extrabold text-amber-100 disabled:opacity-45 active:scale-95 transition"
          >
            <Handshake className="h-3.5 w-3.5" />
            <span>{t.tradeBtn}</span>
          </button>

          {showMute && (
            <button
              type="button"
              onClick={() => {
                onToggleMute();
                onClose();
              }}
              className={`flex items-center justify-center gap-1 rounded-xl border py-2 text-xs font-bold transition ${
                isMuted
                  ? 'border-emerald-400/40 bg-emerald-500/20 text-emerald-200'
                  : 'border-white/15 bg-white/10 text-slate-100 hover:bg-white/15'
              }`}
            >
              {isMuted ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
              <span>{isMuted ? t.unmutePlayer : t.mutePlayer}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
