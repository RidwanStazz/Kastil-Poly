import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Bot,
  Check,
  Copy,
  Crown,
  Globe,
  Lock,
  MessageCircle,
  Palette,
  Pause,
  Play,
  Plus,
  RefreshCw,
  Send,
  Share2,
  Users,
  X,
} from 'lucide-react';
import { PLAYER_AVATARS, PLAYER_PRESETS } from '../data/boardData';
import { ChaosDeckMode } from '../data/chaosCards';
import { QUICK_CHATS, sanitizeChatMessage, SOCIAL_CONSTANTS } from '../data/socialData';
import { useAuth } from '../context/AuthContext';
import { useBackCloser } from '../context/BackHandlerContext';
import { useLanguage } from '../context/LanguageContext';
import { BOARD_THEMES, useTheme } from '../context/ThemeContext';
import {
  buildOnlineInviteUrl,
  isValidRoomCode,
  normalizeRoomCode,
  OnlineRoom,
  OnlineSocialItem,
  RoomSummary,
  RoomVisibility,
} from '../game/onlineRoom';
import { formatTimeHHMM, formatVoiceDuration } from '../utils/voiceRecorder';
import { RankBadge } from './RankBadge';
import { VoicePTTButton } from './VoicePTTButton';
import { ThemePickerModal } from './ThemePickerModal';

interface OnlineLobbyScreenProps {
  room: OnlineRoom | null;
  socialItems: OnlineSocialItem[];
  openRooms: RoomSummary[];
  loadingOpenRooms: boolean;
  busy: boolean;
  errorMsg: string | null;
  noticeMsg: string | null;
  playingVoiceId: string | null;
  onBackToMenu: () => void;
  onRefreshOpenRooms: () => void;
  onCreateRoom: (opts: {
    maxPlayers: number;
    maxRounds: number;
    chaosMode: ChaosDeckMode;
    visibility: RoomVisibility;
  }) => void;
  onJoinRoom: (code: string) => void;
  onAddBot: () => void;
  onRemoveBot: (botUserId: string) => void;
  onStartMatch: () => void;
  onLeaveRoom: () => void;
  onCancelRoom: () => void;
  onSendWaitingChat: (kind: 'text' | 'quick', content: string) => void;
  onSendWaitingVoice: (payload: { audioData: string; durationMs: number }) => void;
  onVoiceNotice: (msg: string) => void;
  onTogglePlayVoice: (item: OnlineSocialItem) => void;
  onNotify: (msg: string) => void;
}

export function OnlineLobbyScreen({
  room,
  socialItems,
  openRooms,
  loadingOpenRooms,
  busy,
  errorMsg,
  noticeMsg,
  playingVoiceId,
  onBackToMenu,
  onRefreshOpenRooms,
  onCreateRoom,
  onJoinRoom,
  onAddBot,
  onRemoveBot,
  onStartMatch,
  onLeaveRoom,
  onCancelRoom,
  onSendWaitingChat,
  onSendWaitingVoice,
  onVoiceNotice,
  onTogglePlayVoice,
  onNotify,
}: OnlineLobbyScreenProps) {
  const { language, t } = useLanguage();
  const { user, connectionMode } = useAuth();
  const { theme } = useTheme();
  const [themeOpen, setThemeOpen] = useState(false);

  useBackCloser(themeOpen, () => setThemeOpen(false), 'lobby-theme-modal');

  // Host Create Form State
  const [maxPlayers, setMaxPlayers] = useState(4);
  const [maxRounds, setMaxRounds] = useState<15 | 25>(15);
  const [chaosMode, setChaosMode] = useState<ChaosDeckMode>('full');
  const [visibility, setVisibility] = useState<RoomVisibility>('public');

  // Join by Code State
  const [codeInput, setCodeInput] = useState('');

  // Waiting Room Helpers
  const [copiedCode, setCopiedCode] = useState(false);
  const [chatDraft, setChatDraft] = useState('');
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [socialItems.length]);

  const userAvatarEmoji =
    PLAYER_AVATARS.find((a) => a.id === user?.avatar_id)?.emoji ?? '👑';

  const isHost = Boolean(room && user && room.hostUserId === user.id);

  const handleCopyCode = async () => {
    if (!room) return;
    try {
      await navigator.clipboard.writeText(room.roomCode);
    } catch {
      // Ignore clipboard failure
    }
    setCopiedCode(true);
    onNotify(t.onlineCodeCopiedToast);
    setTimeout(() => setCopiedCode(false), 1800);
  };

  const handleShareInvite = async () => {
    if (!room) return;
    const inviteUrl = buildOnlineInviteUrl(window.location.origin, room.roomCode);
    const shareText = t.onlineInviteShareText(room.roomCode);
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: t.onlineInviteShareTitle,
          text: shareText,
          url: inviteUrl,
        });
        return;
      } catch {
        // Fallback to clipboard
      }
    }
    try {
      await navigator.clipboard.writeText(`${shareText} ${inviteUrl}`);
    } catch {
      // Ignore
    }
    onNotify(t.onlineInviteCopiedToast);
  };

  const handleJoinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const normalized = normalizeRoomCode(codeInput);
    if (!isValidRoomCode(normalized)) {
      onNotify(t.onlineErrInvalidCode);
      return;
    }
    onJoinRoom(normalized);
  };

  const handleChatSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = sanitizeChatMessage(chatDraft);
    if (!clean) return;
    onSendWaitingChat('text', clean);
    setChatDraft('');
  };

  return (
    <div
      className={`relative min-h-[100dvh] w-full flex flex-col ${theme.arenaBgClass} px-3 sm:px-6 safe-top safe-bottom overflow-y-auto thin-scroll`}
    >
      <div
        className={`pointer-events-none fixed -top-28 -left-24 h-72 w-72 rounded-full ${theme.ambientGlowTop} blur-3xl`}
      />
      <div
        className={`pointer-events-none fixed top-1/3 -right-28 h-80 w-80 rounded-full ${theme.ambientGlowBottom} blur-3xl`}
      />

      {/* Header */}
      <header className="relative z-10 flex items-center justify-between gap-2 py-3 max-w-4xl w-full mx-auto shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={room ? (isHost ? onCancelRoom : onLeaveRoom) : onBackToMenu}
            className="glass-panel flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-slate-100 hover:bg-white/15 active:scale-95 transition"
            aria-label={t.back}
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <div className="min-w-0">
            <h1 className="text-base sm:text-xl font-extrabold text-white tracking-tight truncate">
              {room ? t.onlineWaitingTitle : t.onlineLobbyTitle}
            </h1>
            <div className="flex items-center gap-1.5 text-[10.5px] font-semibold text-slate-300">
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  connectionMode === 'online' ? 'bg-emerald-400' : 'bg-amber-300'
                }`}
              />
              <span>{connectionMode === 'online' ? t.statusOnline : t.statusOffline}</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            data-testid="lobby-theme-btn"
            onClick={() => setThemeOpen(true)}
            aria-label={t.themeBtn}
            title={t.themeBtn}
            className="glass-panel flex h-8 w-8 sm:w-auto sm:px-2.5 items-center justify-center gap-1 rounded-full text-[11px] font-bold text-amber-100 hover:bg-white/15 active:scale-95 transition shrink-0"
          >
            <Palette className="h-3.5 w-3.5 text-amber-300 shrink-0" />
            <span className="hidden sm:inline leading-none">{theme.emoji}</span>
            <span className="hidden md:inline">{t.themeBtn}</span>
          </button>

          {user && (
            <div className="glass-panel flex items-center gap-2 rounded-full pl-1.5 pr-2.5 py-1 max-w-[210px]">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-amber-400/20 border border-amber-300/45 text-xs">
                {userAvatarEmoji}
              </span>
              <span className="truncate text-xs font-bold text-white hidden xs:inline">
                {user.display_name}
              </span>
              <RankBadge points={user.points} size="xs" />
            </div>
          )}
        </div>
      </header>

      {/* Banners */}
      <div className="relative z-10 max-w-4xl w-full mx-auto space-y-2 mb-2 shrink-0">
        {errorMsg && (
          <div className="rounded-2xl border border-rose-400/45 bg-rose-500/20 backdrop-blur-md px-3.5 py-2 text-xs font-bold text-rose-100">
            {errorMsg}
          </div>
        )}
        {noticeMsg && (
          <div className="rounded-2xl border border-amber-300/45 bg-amber-400/20 backdrop-blur-md px-3.5 py-2 text-xs font-bold text-amber-100">
            {noticeMsg}
          </div>
        )}
      </div>

      {/* Main Content */}
      <main className="relative z-10 flex-1 max-w-4xl w-full mx-auto pb-6">
        {!room ? (
          /* ======================== 3-SECTION ONLINE LOBBY ======================== */
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 sm:gap-4">
            {/* Section 1: Create Room */}
            <section className="lg:col-span-6 glass-panel-strong rounded-[24px] p-4 sm:p-5 flex flex-col justify-between gap-4">
              <div>
                <h2 className="flex items-center gap-2 text-base font-extrabold text-white mb-3">
                  <Crown className="h-4.5 w-4.5 text-amber-300" />
                  <span>{t.onlineCreateCardTitle}</span>
                </h2>

                {/* Max Players 2-6 */}
                <div className="mb-3">
                  <div className="text-[11px] font-bold text-slate-300 mb-1.5">
                    {t.playersLabel}
                  </div>
                  <div className="grid grid-cols-5 gap-1.5">
                    {[2, 3, 4, 5, 6].map((cnt) => (
                      <button
                        key={cnt}
                        type="button"
                        onClick={() => setMaxPlayers(cnt)}
                        className={`rounded-xl py-2 text-xs font-extrabold border transition ${
                          maxPlayers === cnt
                            ? 'bg-amber-400/25 border-amber-300/75 text-amber-100'
                            : 'bg-white/[0.06] border-white/10 text-slate-300 hover:bg-white/12'
                        }`}
                      >
                        {cnt}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Duration & Chaos */}
                <div className="grid grid-cols-2 gap-2.5 mb-3">
                  <div>
                    <div className="text-[11px] font-bold text-slate-300 mb-1.5">
                      {t.setupDurationLabel}
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      {([15, 25] as const).map((r) => (
                        <button
                          key={r}
                          type="button"
                          onClick={() => setMaxRounds(r)}
                          className={`rounded-xl py-2 text-xs font-bold border transition ${
                            maxRounds === r
                              ? 'bg-sky-400/25 border-sky-300/70 text-sky-100'
                              : 'bg-white/[0.06] border-white/10 text-slate-300'
                          }`}
                        >
                          {r}R
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <div className="text-[11px] font-bold text-slate-300 mb-1.5">
                      {t.setupChaosLabel}
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        type="button"
                        onClick={() => setChaosMode('full')}
                        className={`rounded-xl py-2 text-[11px] font-bold border transition ${
                          chaosMode === 'full'
                            ? 'bg-fuchsia-400/25 border-fuchsia-300/70 text-fuchsia-100'
                            : 'bg-white/[0.06] border-white/10 text-slate-300'
                        }`}
                      >
                        Full
                      </button>
                      <button
                        type="button"
                        onClick={() => setChaosMode('chill')}
                        className={`rounded-xl py-2 text-[11px] font-bold border transition ${
                          chaosMode === 'chill'
                            ? 'bg-emerald-400/25 border-emerald-300/70 text-emerald-100'
                            : 'bg-white/[0.06] border-white/10 text-slate-300'
                        }`}
                      >
                        {t.chaosModeChill}
                      </button>
                    </div>
                  </div>
                </div>

                {/* Visibility */}
                <div>
                  <div className="text-[11px] font-bold text-slate-300 mb-1.5">
                    {t.onlineVisibilityLabel}
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setVisibility('public')}
                      className={`flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold border transition ${
                        visibility === 'public'
                          ? 'bg-emerald-400/20 border-emerald-300/65 text-emerald-100'
                          : 'bg-white/[0.06] border-white/10 text-slate-300'
                      }`}
                    >
                      <Globe className="h-3.5 w-3.5" />
                      <span>{t.onlinePublicLabel}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setVisibility('private')}
                      className={`flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold border transition ${
                        visibility === 'private'
                          ? 'bg-amber-400/20 border-amber-300/65 text-amber-100'
                          : 'bg-white/[0.06] border-white/10 text-slate-300'
                      }`}
                    >
                      <Lock className="h-3.5 w-3.5" />
                      <span>{t.onlinePrivateLabel}</span>
                    </button>
                  </div>
                </div>
              </div>

              <button
                type="button"
                data-testid="create-room-btn"
                disabled={busy}
                onClick={() =>
                  onCreateRoom({ maxPlayers, maxRounds, chaosMode, visibility })
                }
                className="gold-cta w-full rounded-2xl py-3 text-sm font-extrabold disabled:opacity-55 active:scale-[0.97] transition"
              >
                {t.onlineCreateBtn}
              </button>
            </section>

            {/* Right Column: Join by Code + Open Rooms List */}
            <div className="lg:col-span-6 flex flex-col gap-3.5 sm:gap-4">
              {/* Section 2: Join by Code */}
              <section className="glass-panel rounded-[22px] p-4">
                <h2 className="text-sm font-extrabold text-white mb-2.5">
                  {t.onlineJoinCardTitle}
                </h2>
                <form onSubmit={handleJoinSubmit} className="flex items-center gap-2">
                  <input
                    type="text"
                    value={codeInput}
                    maxLength={6}
                    onChange={(e) => setCodeInput(normalizeRoomCode(e.target.value))}
                    placeholder={t.onlineJoinCodePlaceholder}
                    aria-label={t.onlineJoinCodePlaceholder}
                    className="flex-1 min-w-0 rounded-xl bg-black/35 border border-white/15 px-3.5 py-2.5 font-mono text-sm font-extrabold tracking-[0.22em] text-amber-200 placeholder:text-slate-500 placeholder:tracking-normal focus:outline-none focus:border-amber-300/65 uppercase"
                  />
                  <button
                    type="submit"
                    disabled={busy || codeInput.length < 6}
                    className="rounded-xl bg-sky-400/25 border border-sky-300/60 hover:bg-sky-400/35 px-4 py-2.5 text-xs sm:text-sm font-extrabold text-sky-100 disabled:opacity-45 active:scale-95 transition shrink-0"
                  >
                    {t.onlineJoinBtn}
                  </button>
                </form>
              </section>

              {/* Section 3: Open Public Rooms */}
              <section className="glass-panel rounded-[22px] p-4 flex-1 flex flex-col min-h-[220px]">
                <div className="flex items-center justify-between gap-2 mb-3">
                  <h2 className="flex items-center gap-1.5 text-sm font-extrabold text-white">
                    <Users className="h-4 w-4 text-sky-300" />
                    <span>{t.onlineOpenRoomsTitle}</span>
                  </h2>
                  <button
                    type="button"
                    onClick={onRefreshOpenRooms}
                    disabled={loadingOpenRooms}
                    className="flex items-center gap-1 rounded-full bg-white/10 border border-white/15 px-2.5 py-1 text-[11px] font-bold text-slate-200 hover:bg-white/15 active:scale-95 transition"
                  >
                    <RefreshCw
                      className={`h-3 w-3 ${loadingOpenRooms ? 'animate-spin' : ''}`}
                    />
                    <span>{t.onlineRefreshBtn}</span>
                  </button>
                </div>

                {openRooms.length === 0 ? (
                  <div className="flex-1 flex items-center justify-center text-center px-4 py-8 text-xs text-slate-400">
                    {t.onlineOpenRoomsEmpty}
                  </div>
                ) : (
                  <div className="space-y-2 overflow-y-auto thin-scroll max-h-[280px] pr-0.5">
                    {openRooms.map((item) => {
                      const hostAvatar =
                        PLAYER_AVATARS.find((a) => a.id === item.hostAvatarId)?.emoji ??
                        '👑';
                      return (
                        <div
                          key={item.roomCode}
                          className="flex items-center justify-between gap-2 rounded-2xl bg-white/[0.06] border border-white/10 px-3 py-2.5"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-amber-400/20 border border-amber-300/45 text-sm">
                              {hostAvatar}
                            </span>
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                <span className="truncate text-xs font-extrabold text-white">
                                  {item.hostName}
                                </span>
                                <RankBadge points={item.hostPoints} size="xs" />
                              </div>
                              <div className="flex items-center gap-1.5 text-[10px] text-slate-300 mt-0.5">
                                <span className="font-mono font-bold text-amber-200">
                                  {item.roomCode}
                                </span>
                                <span>•</span>
                                <span>
                                  {t.onlinePlayersCountLabel(
                                    item.playerCount,
                                    item.maxPlayers
                                  )}
                                </span>
                                <span>•</span>
                                <span>{item.maxRounds}R</span>
                              </div>
                            </div>
                          </div>

                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => onJoinRoom(item.roomCode)}
                            className="shrink-0 rounded-xl bg-amber-400/22 border border-amber-300/55 px-3 py-1.5 text-xs font-extrabold text-amber-100 hover:bg-amber-400/35 active:scale-95 transition"
                          >
                            {t.onlineJoinShortBtn}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            </div>
          </div>
        ) : (
          /* ======================== WAITING ROOM VIEW ======================== */
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 sm:gap-4">
            {/* Left: Room Code, Share, Player Slots & Controls */}
            <div className="lg:col-span-7 flex flex-col gap-3.5">
              {/* Glowing Room Code & Invite Card */}
              <section className="glass-panel-strong rounded-[24px] p-4 sm:p-5 border border-amber-300/40">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="text-[10.5px] font-bold uppercase tracking-wider text-amber-200/80">
                      {t.onlineRoomCodeLabel} • {room.maxRounds}R •{' '}
                      {room.chaosMode === 'full' ? t.chaosModeFull : t.chaosModeChill}
                    </div>
                    <div
                      data-testid="waiting-room-code"
                      className="mt-1 font-mono text-3xl sm:text-4xl font-black tracking-[0.22em] text-amber-200 drop-shadow-[0_0_16px_rgba(245,196,81,0.35)]"
                    >
                      {room.roomCode}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 flex-wrap">
                    <button
                      type="button"
                      onClick={handleCopyCode}
                      className="flex items-center gap-1.5 rounded-xl bg-white/10 border border-white/15 px-3 py-2 text-xs font-bold text-white hover:bg-white/15 active:scale-95 transition"
                    >
                      {copiedCode ? (
                        <Check className="h-3.5 w-3.5 text-emerald-300" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                      <span>{t.onlineCopyCodeBtn}</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleShareInvite}
                      className="gold-cta flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-extrabold active:scale-95 transition"
                    >
                      <Share2 className="h-3.5 w-3.5" />
                      <span>{t.onlineShareInviteBtn}</span>
                    </button>
                  </div>
                </div>
              </section>

              {/* 2-6 Player Slots */}
              <section className="glass-panel rounded-[24px] p-4">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs font-extrabold text-white">
                    {t.onlinePlayersCountLabel(room.slots.length, room.maxPlayers)}
                  </span>
                  {isHost && room.slots.length < room.maxPlayers && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={onAddBot}
                      className="flex items-center gap-1 rounded-full bg-sky-400/20 border border-sky-300/50 px-3 py-1 text-[11px] font-extrabold text-sky-100 hover:bg-sky-400/30 active:scale-95 transition"
                    >
                      <Plus className="h-3 w-3" />
                      <span>{t.onlineAddBotBtn.replace(/^\+\s*/, '')}</span>
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {Array.from({ length: room.maxPlayers }, (_, idx) => {
                    const slot = room.slots[idx];
                    const preset = PLAYER_PRESETS[idx];
                    if (!slot) {
                      return (
                        <div
                          key={`empty-${idx}`}
                          className="flex items-center gap-2.5 rounded-2xl border border-dashed border-white/15 bg-white/[0.02] px-3 py-2.5 text-slate-400"
                        >
                          <span
                            className="h-3 w-3 rounded-full opacity-40 shrink-0"
                            style={{ backgroundColor: preset.color }}
                          />
                          <span className="text-[11px] font-medium truncate">
                            {t.onlineEmptySlotLabel}
                          </span>
                        </div>
                      );
                    }

                    const emoji =
                      PLAYER_AVATARS.find((a) => a.id === slot.avatarId)?.emoji ?? '👑';
                    const isSelf = user?.id === slot.userId;

                    return (
                      <div
                        key={slot.userId}
                        className="flex items-center justify-between gap-2 rounded-2xl bg-white/[0.07] border border-white/12 px-3 py-2"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span
                            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 border-white text-sm shadow"
                            style={{
                              background: `radial-gradient(circle at 30% 30%, ${preset.lightColor}, ${preset.color} 78%)`,
                            }}
                          >
                            {emoji}
                          </span>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 min-w-0">
                              <span className="truncate text-xs font-extrabold text-white">
                                {slot.displayName}
                              </span>
                              {slot.isHost && (
                                <span className="rounded bg-amber-400/25 border border-amber-300/50 px-1.5 py-[1px] text-[9px] font-extrabold text-amber-100">
                                  {t.onlineHostBadge}
                                </span>
                              )}
                              {isSelf && (
                                <span className="rounded bg-emerald-400/20 border border-emerald-300/45 px-1.5 py-[1px] text-[9px] font-bold text-emerald-100">
                                  {t.onlineYouBadge}
                                </span>
                              )}
                            </div>
                            <div className="mt-0.5 flex items-center gap-1.5">
                              {slot.isBot ? (
                                <span className="inline-flex items-center gap-1 text-[10px] font-bold text-sky-300">
                                  <Bot className="h-3 w-3" />
                                  {t.setupBotTag}
                                </span>
                              ) : (
                                <RankBadge points={slot.points} size="xs" />
                              )}
                            </div>
                          </div>
                        </div>

                        {isHost && slot.isBot && (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => onRemoveBot(slot.userId)}
                            aria-label={t.onlineRemoveBotLabel}
                            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white/10 text-slate-300 hover:bg-rose-500/25 hover:text-rose-200 transition"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Start / Cancel / Leave Controls */}
                <div className="mt-4 flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                  {isHost ? (
                    <>
                      <button
                        type="button"
                        onClick={onCancelRoom}
                        disabled={busy}
                        className="rounded-2xl border border-rose-400/35 bg-rose-500/15 px-4 py-3 text-xs font-bold text-rose-100 hover:bg-rose-500/25 transition"
                      >
                        {t.onlineCancelRoomBtn}
                      </button>
                      <button
                        type="button"
                        data-testid="waiting-start-btn"
                        disabled={busy || room.slots.length < 2}
                        onClick={onStartMatch}
                        className="gold-cta flex-1 rounded-2xl py-3 text-sm font-extrabold disabled:opacity-45 transition"
                      >
                        {t.onlineStartMatchBtn}
                      </button>
                    </>
                  ) : (
                    <>
                      <div className="flex-1 rounded-2xl border border-white/12 bg-white/[0.05] px-4 py-3 text-xs font-semibold text-slate-200 text-center">
                        {t.onlineWaitingForHost}
                      </div>
                      <button
                        type="button"
                        onClick={onLeaveRoom}
                        disabled={busy}
                        className="rounded-2xl border border-white/15 bg-white/10 px-4 py-3 text-xs font-bold text-slate-100 hover:bg-white/15 transition"
                      >
                        {t.onlineLeaveRoomBtn}
                      </button>
                    </>
                  )}
                </div>

                {isHost && room.slots.length < 2 && (
                  <p className="mt-2 text-center text-[11px] font-medium text-amber-200/85">
                    {t.onlineNeedTwoPlayers}
                  </p>
                )}
              </section>
            </div>

            {/* Right: Waiting Room Live Chat & Walkie-Talkie PTT */}
            <section className="lg:col-span-5 glass-panel rounded-[24px] p-4 flex flex-col h-[340px] lg:h-auto lg:min-h-[420px]">
              <div className="flex items-center gap-2 pb-2.5 mb-2.5 border-b border-white/10 shrink-0">
                <MessageCircle className="h-4 w-4 text-amber-300" />
                <h2 className="text-xs font-extrabold text-white">
                  {t.onlineWaitingChatTitle}
                </h2>
              </div>

              <div className="flex-1 overflow-y-auto thin-scroll space-y-2 pr-1 min-h-0">
                {socialItems.length === 0 ? (
                  <p className="text-xs text-slate-400 text-center py-8 px-3">
                    {t.chatEmpty}
                  </p>
                ) : (
                  socialItems.map((item) => {
                    const isVoice = item.kind === 'voice';
                    const isPlaying = isVoice && playingVoiceId === item.id;
                    return (
                      <div
                        key={item.id}
                        className="flex items-start gap-2 rounded-xl bg-white/[0.05] border border-white/[0.06] px-2.5 py-1.5"
                      >
                        <span
                          className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-white/75 text-xs"
                          style={{ backgroundColor: item.senderColor }}
                        >
                          {item.senderAvatar}
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-baseline justify-between gap-1.5">
                            <span
                              className="truncate text-[11px] font-extrabold"
                              style={{ color: item.senderColor }}
                            >
                              {item.senderName}
                            </span>
                            <span className="text-[9px] font-mono text-slate-400 shrink-0">
                              {formatTimeHHMM(item.createdAt)}
                            </span>
                          </div>
                          {isVoice ? (
                            <div className="mt-1 flex items-center gap-2 rounded-xl bg-black/25 border border-white/10 px-2.5 py-1">
                              <button
                                type="button"
                                onClick={() => onTogglePlayVoice(item)}
                                className="flex h-6 w-6 items-center justify-center rounded-full bg-amber-400 text-slate-950"
                                aria-label={isPlaying ? t.voiceStopBtn : t.voicePlayBtn}
                              >
                                {isPlaying ? (
                                  <Pause className="h-3 w-3" />
                                ) : (
                                  <Play className="h-3 w-3 ml-0.5" />
                                )}
                              </button>
                              <span className="text-[11px] font-semibold text-amber-100">
                                {t.voiceMessageLabel}
                              </span>
                              <span className="ml-auto font-mono text-[10px] text-amber-200">
                                {formatVoiceDuration(item.durationMs ?? 0)}
                              </span>
                            </div>
                          ) : (
                            <div className="text-xs text-slate-100 break-words">
                              {item.content}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
                <div ref={chatEndRef} />
              </div>

              {/* Quick Chats */}
              <div className="mt-2 flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1 shrink-0">
                {QUICK_CHATS.slice(0, 5).map((q) => {
                  const label = language === 'id' ? q.labelId : q.labelEn;
                  return (
                    <button
                      key={q.id}
                      type="button"
                      onClick={() => onSendWaitingChat('quick', label)}
                      className="shrink-0 rounded-full border border-white/15 bg-white/[0.08] px-2.5 py-1 text-[10.5px] font-semibold text-slate-100 hover:bg-amber-400/20 active:scale-95 transition whitespace-nowrap"
                    >
                      {label}
                    </button>
                  );
                })}
              </div>

              {/* Input + PTT Mic + Send */}
              <form onSubmit={handleChatSubmit} className="mt-1.5 flex items-center gap-1.5 shrink-0">
                <input
                  type="text"
                  value={chatDraft}
                  maxLength={SOCIAL_CONSTANTS.MAX_TEXT_LENGTH}
                  onChange={(e) => setChatDraft(e.target.value)}
                  placeholder={t.chatPlaceholder}
                  aria-label={t.chatPlaceholder}
                  className="flex-1 min-w-0 rounded-xl bg-black/30 border border-white/15 px-3 py-2 text-xs text-white placeholder:text-slate-400 focus:outline-none focus:border-amber-300/60"
                />
                <VoicePTTButton
                  variant="mini"
                  onVoiceReady={onSendWaitingVoice}
                  onNotice={onVoiceNotice}
                />
                <button
                  type="submit"
                  disabled={!chatDraft.trim()}
                  aria-label={t.chatSend}
                  className="gold-cta flex h-9 w-9 shrink-0 items-center justify-center rounded-xl disabled:opacity-40 transition"
                >
                  <Send className="h-3.5 w-3.5" />
                </button>
              </form>
            </section>
          </div>
        )}
      </main>
      {themeOpen && (
        <ThemePickerModal
          onClose={() => setThemeOpen(false)}
          onSelectTheme={(id) => {
            const def = BOARD_THEMES[id];
            onNotify(t.themeSwitchToast(language === 'id' ? def.nameId : def.nameEn));
          }}
        />
      )}
    </div>
  );
}
