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
import { PLAYER_PRESETS } from '../data/boardData';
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
import { ArcadeWorldBackdrop } from './BoardAtmosphere';
import { CharacterToken3D } from './CharacterToken3D';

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
    <div className="relative min-h-[100dvh] h-[100dvh] w-full flex flex-col px-3 sm:px-6 pt-[max(0.75rem,env(safe-area-inset-top))] pb-[max(1.25rem,env(safe-area-inset-bottom))] overflow-y-auto overflow-x-hidden thin-scroll">
      <ArcadeWorldBackdrop themeId={theme.id} fxQuality="full" />
      {/* Header */}
      <header className="relative z-10 flex items-center justify-between gap-2 py-3 max-w-4xl w-full mx-auto shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={room ? (isHost ? onCancelRoom : onLeaveRoom) : onBackToMenu}
            className="arcade-btn arcade-btn-cream flex h-9 w-9 shrink-0 items-center justify-center rounded-full"
            aria-label={t.back}
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <div className="min-w-0">
            <h1 className="arcade-title-3d text-lg sm:text-2xl font-black tracking-tight truncate">
              {room ? t.onlineWaitingTitle : t.onlineLobbyTitle}
            </h1>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-white/85 border border-amber-300 px-2 py-0.5 text-[10px] font-black text-[#5a3514] shadow-sm">
              <span
                className={`h-2 w-2 rounded-full ${
                  connectionMode === 'online' ? 'bg-emerald-500' : 'bg-amber-500'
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
            className="arcade-btn arcade-btn-cream flex h-9 px-2.5 items-center justify-center gap-1 rounded-full text-[11px] font-black shrink-0"
          >
            <Palette className="h-3.5 w-3.5 text-amber-700 shrink-0" />
            <span className="hidden sm:inline leading-none">{theme.emoji}</span>
            <span className="hidden md:inline">{t.themeBtn}</span>
          </button>

          {user && (
            <div className="arcade-pill-cream flex items-center gap-2 rounded-full pl-1 pr-2.5 py-1 max-w-[215px]">
              <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-sky-100 to-amber-100 border border-amber-400 overflow-hidden">
                <CharacterToken3D avatar={user.avatar_id} size="xs" portraitOnly />
              </div>
              <span className="truncate text-xs font-black text-[#3b2109] hidden xs:inline">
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
          <div className="rounded-2xl border-2 border-rose-500 bg-rose-100 px-3.5 py-2 text-xs font-black text-rose-900 shadow">
            {errorMsg}
          </div>
        )}
        {noticeMsg && (
          <div className="rounded-2xl border-2 border-amber-500 bg-amber-100 px-3.5 py-2 text-xs font-black text-amber-900 shadow">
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
            <section className="lg:col-span-6 arcade-panel rounded-[26px] p-4 sm:p-5 flex flex-col justify-between gap-4">
              <div>
                <h2 className="flex items-center gap-2 text-base font-black text-[#3b2109] mb-3">
                  <Crown className="h-5 w-5 text-amber-600" />
                  <span>{t.onlineCreateCardTitle}</span>
                </h2>

                {/* Max Players 2-6 */}
                <div className="mb-3">
                  <div className="text-[11px] font-black text-[#6a3f15] mb-1.5">
                    {t.playersLabel}
                  </div>
                  <div className="grid grid-cols-5 gap-1.5">
                    {[2, 3, 4, 5, 6].map((cnt) => (
                      <button
                        key={cnt}
                        type="button"
                        onClick={() => setMaxPlayers(cnt)}
                        className={`arcade-btn rounded-xl py-2 text-xs font-black ${
                          maxPlayers === cnt ? 'arcade-btn-gold' : 'arcade-btn-cream'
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
                    <div className="text-[11px] font-black text-[#6a3f15] mb-1.5">
                      {t.setupDurationLabel}
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      {([15, 25] as const).map((r) => (
                        <button
                          key={r}
                          type="button"
                          onClick={() => setMaxRounds(r)}
                          className={`arcade-btn rounded-xl py-2 text-xs font-black ${
                            maxRounds === r ? 'arcade-btn-sky' : 'arcade-btn-cream'
                          }`}
                        >
                          {r}R
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <div className="text-[11px] font-black text-[#6a3f15] mb-1.5">
                      {t.setupChaosLabel}
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        type="button"
                        onClick={() => setChaosMode('full')}
                        className={`arcade-btn rounded-xl py-2 text-[11px] font-black ${
                          chaosMode === 'full' ? 'arcade-btn-purple' : 'arcade-btn-cream'
                        }`}
                      >
                        Full
                      </button>
                      <button
                        type="button"
                        onClick={() => setChaosMode('chill')}
                        className={`arcade-btn rounded-xl py-2 text-[11px] font-black ${
                          chaosMode === 'chill' ? 'arcade-btn-emerald' : 'arcade-btn-cream'
                        }`}
                      >
                        {t.chaosModeChill}
                      </button>
                    </div>
                  </div>
                </div>

                {/* Visibility */}
                <div>
                  <div className="text-[11px] font-black text-[#6a3f15] mb-1.5">
                    {t.onlineVisibilityLabel}
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setVisibility('public')}
                      className={`arcade-btn flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-black ${
                        visibility === 'public' ? 'arcade-btn-emerald' : 'arcade-btn-cream'
                      }`}
                    >
                      <Globe className="h-3.5 w-3.5" />
                      <span>{t.onlinePublicLabel}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setVisibility('private')}
                      className={`arcade-btn flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-black ${
                        visibility === 'private' ? 'arcade-btn-gold' : 'arcade-btn-cream'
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
                className="arcade-btn arcade-btn-gold w-full rounded-2xl py-3 text-sm font-black disabled:opacity-55"
              >
                {t.onlineCreateBtn}
              </button>
            </section>

            {/* Right Column: Join by Code + Open Rooms List */}
            <div className="lg:col-span-6 flex flex-col gap-3.5 sm:gap-4">
              {/* Section 2: Join by Code */}
              <section className="arcade-panel rounded-[24px] p-4">
                <h2 className="text-sm font-black text-[#3b2109] mb-2.5">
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
                    className="flex-1 min-w-0 rounded-xl bg-white border-2 border-amber-300 px-3.5 py-2.5 font-mono text-sm font-black tracking-[0.22em] text-[#3b2109] placeholder:text-[#b08659] placeholder:tracking-normal focus:outline-none focus:border-amber-600 uppercase"
                  />
                  <button
                    type="submit"
                    disabled={busy || codeInput.length < 6}
                    className="arcade-btn arcade-btn-sky rounded-xl px-4 py-2.5 text-xs sm:text-sm font-black disabled:opacity-45 shrink-0"
                  >
                    {t.onlineJoinBtn}
                  </button>
                </form>
              </section>

              {/* Section 3: Open Public Rooms */}
              <section className="arcade-panel rounded-[24px] p-4 flex-1 flex flex-col min-h-[220px]">
                <div className="flex items-center justify-between gap-2 mb-3">
                  <h2 className="flex items-center gap-1.5 text-sm font-black text-[#3b2109]">
                    <Users className="h-4 w-4 text-sky-700" />
                    <span>{t.onlineOpenRoomsTitle}</span>
                  </h2>
                  <button
                    type="button"
                    onClick={onRefreshOpenRooms}
                    disabled={loadingOpenRooms}
                    className="arcade-btn arcade-btn-cream flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-black"
                  >
                    <RefreshCw
                      className={`h-3 w-3 ${loadingOpenRooms ? 'animate-spin' : ''}`}
                    />
                    <span>{t.onlineRefreshBtn}</span>
                  </button>
                </div>

                {openRooms.length === 0 ? (
                  <div className="flex-1 flex items-center justify-center text-center px-4 py-8 text-xs font-bold text-[#8a5b2c]">
                    {t.onlineOpenRoomsEmpty}
                  </div>
                ) : (
                  <div className="space-y-2 overflow-y-auto thin-scroll max-h-[280px] pr-0.5">
                    {openRooms.map((item) => (
                      <div
                        key={item.roomCode}
                        className="arcade-card flex items-center justify-between gap-2 rounded-2xl px-3 py-2.5"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-sky-100 to-amber-100 border-2 border-amber-400 overflow-hidden">
                            <CharacterToken3D avatar={item.hostAvatarId} size="xs" portraitOnly />
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="truncate text-xs font-black text-[#3b2109]">
                                {item.hostName}
                              </span>
                              <RankBadge points={item.hostPoints} size="xs" />
                            </div>
                            <div className="flex items-center gap-1.5 text-[10px] font-bold text-[#7c4d1e] mt-0.5">
                              <span className="font-mono font-black text-amber-800">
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
                          className="arcade-btn arcade-btn-gold shrink-0 rounded-xl px-3 py-1.5 text-xs font-black"
                        >
                          {t.onlineJoinShortBtn}
                        </button>
                      </div>
                    ))}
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
              {/* Room Code & Invite Card */}
              <section className="arcade-panel rounded-[26px] p-4 sm:p-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="text-[10.5px] font-black uppercase tracking-wider text-amber-800">
                      {t.onlineRoomCodeLabel} • {room.maxRounds}R •{' '}
                      {room.chaosMode === 'full' ? t.chaosModeFull : t.chaosModeChill}
                    </div>
                    <div
                      data-testid="waiting-room-code"
                      className="mt-1 font-mono text-3xl sm:text-4xl font-black tracking-[0.22em] text-[#3b2109]"
                    >
                      {room.roomCode}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 flex-wrap">
                    <button
                      type="button"
                      onClick={handleCopyCode}
                      className="arcade-btn arcade-btn-cream flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-black"
                    >
                      {copiedCode ? (
                        <Check className="h-3.5 w-3.5 text-emerald-600" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                      <span>{t.onlineCopyCodeBtn}</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleShareInvite}
                      className="arcade-btn arcade-btn-emerald flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-black"
                    >
                      <Share2 className="h-3.5 w-3.5" />
                      <span>{t.onlineShareInviteBtn}</span>
                    </button>
                  </div>
                </div>
              </section>

              {/* 2-6 Player Slots */}
              <section className="arcade-panel rounded-[26px] p-4">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs font-black text-[#3b2109]">
                    {t.onlinePlayersCountLabel(room.slots.length, room.maxPlayers)}
                  </span>
                  {isHost && room.slots.length < room.maxPlayers && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={onAddBot}
                      className="arcade-btn arcade-btn-sky flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-black"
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
                          className="flex items-center gap-2.5 rounded-2xl border-2 border-dashed border-amber-300 bg-white/50 px-3 py-2.5 text-[#8a5b2c]"
                        >
                          <span
                            className="h-3 w-3 rounded-full opacity-50 shrink-0"
                            style={{ backgroundColor: preset.color }}
                          />
                          <span className="text-[11px] font-bold truncate">
                            {t.onlineEmptySlotLabel}
                          </span>
                        </div>
                      );
                    }

                    const isSelf = user?.id === slot.userId;

                    return (
                      <div
                        key={slot.userId}
                        className="arcade-card flex items-center justify-between gap-2 rounded-2xl px-3 py-2"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div
                            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 border-white shadow overflow-hidden"
                            style={{
                              background: `radial-gradient(circle at 30% 30%, ${preset.lightColor}, ${preset.color} 80%)`,
                            }}
                          >
                            <CharacterToken3D avatar={slot.avatarId} size="xs" portraitOnly />
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 min-w-0">
                              <span className="truncate text-xs font-black text-[#3b2109]">
                                {slot.displayName}
                              </span>
                              {slot.isHost && (
                                <span className="rounded bg-amber-300 border border-amber-600 px-1.5 py-[1px] text-[9px] font-black text-[#3b2109]">
                                  {t.onlineHostBadge}
                                </span>
                              )}
                              {isSelf && (
                                <span className="rounded bg-emerald-200 border border-emerald-500 px-1.5 py-[1px] text-[9px] font-black text-emerald-900">
                                  {t.onlineYouBadge}
                                </span>
                              )}
                            </div>
                            <div className="mt-0.5 flex items-center gap-1.5">
                              {slot.isBot ? (
                                <span className="inline-flex items-center gap-1 text-[10px] font-black text-sky-700">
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
                            className="arcade-btn arcade-btn-coral flex h-7 w-7 shrink-0 items-center justify-center rounded-full"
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
                        className="arcade-btn arcade-btn-coral rounded-2xl px-4 py-3 text-xs font-black"
                      >
                        {t.onlineCancelRoomBtn}
                      </button>
                      <button
                        type="button"
                        data-testid="waiting-start-btn"
                        disabled={busy || room.slots.length < 2}
                        onClick={onStartMatch}
                        className="arcade-btn arcade-btn-gold flex-1 rounded-2xl py-3 text-sm font-black disabled:opacity-45"
                      >
                        {t.onlineStartMatchBtn}
                      </button>
                    </>
                  ) : (
                    <>
                      <div className="arcade-card flex-1 rounded-2xl px-4 py-3 text-xs font-black text-[#6a3f15] text-center">
                        {t.onlineWaitingForHost}
                      </div>
                      <button
                        type="button"
                        onClick={onLeaveRoom}
                        disabled={busy}
                        className="arcade-btn arcade-btn-cream rounded-2xl px-4 py-3 text-xs font-black"
                      >
                        {t.onlineLeaveRoomBtn}
                      </button>
                    </>
                  )}
                </div>

                {isHost && room.slots.length < 2 && (
                  <p className="mt-2 text-center text-[11px] font-black text-amber-800">
                    {t.onlineNeedTwoPlayers}
                  </p>
                )}
              </section>
            </div>

            {/* Right: Waiting Room Live Chat & Walkie-Talkie PTT */}
            <section className="lg:col-span-5 arcade-panel rounded-[26px] p-4 flex flex-col h-[340px] lg:h-auto lg:min-h-[420px]">
              <div className="flex items-center gap-2 pb-2.5 mb-2.5 border-b-2 border-amber-200 shrink-0">
                <MessageCircle className="h-4 w-4 text-amber-700" />
                <h2 className="text-xs font-black text-[#3b2109]">
                  {t.onlineWaitingChatTitle}
                </h2>
              </div>

              <div className="flex-1 overflow-y-auto thin-scroll space-y-2 pr-1 min-h-0">
                {socialItems.length === 0 ? (
                  <p className="text-xs font-bold text-[#8a5b2c] text-center py-8 px-3">
                    {t.chatEmpty}
                  </p>
                ) : (
                  socialItems.map((item) => {
                    const isVoice = item.kind === 'voice';
                    const isPlaying = isVoice && playingVoiceId === item.id;
                    return (
                      <div
                        key={item.id}
                        className="flex items-start gap-2 rounded-xl bg-white/90 border border-amber-300/75 px-2.5 py-1.5 shadow-sm"
                      >
                        <span
                          className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-white text-xs shadow-sm"
                          style={{ backgroundColor: item.senderColor }}
                        >
                          {item.senderAvatar}
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-baseline justify-between gap-1.5">
                            <span
                              className="truncate text-[11px] font-black"
                              style={{ color: item.senderColor }}
                            >
                              {item.senderName}
                            </span>
                            <span className="text-[9px] font-mono font-bold text-[#9a6a32] shrink-0">
                              {formatTimeHHMM(item.createdAt)}
                            </span>
                          </div>
                          {isVoice ? (
                            <div className="mt-1 flex items-center gap-2 rounded-xl bg-amber-100 border border-amber-400/70 px-2.5 py-1">
                              <button
                                type="button"
                                onClick={() => onTogglePlayVoice(item)}
                                className="arcade-btn arcade-btn-gold flex h-6 w-6 items-center justify-center rounded-full"
                                aria-label={isPlaying ? t.voiceStopBtn : t.voicePlayBtn}
                              >
                                {isPlaying ? (
                                  <Pause className="h-3 w-3" />
                                ) : (
                                  <Play className="h-3 w-3 ml-0.5" />
                                )}
                              </button>
                              <span className="text-[11px] font-black text-amber-900">
                                {t.voiceMessageLabel}
                              </span>
                              <span className="ml-auto font-mono text-[10px] font-black text-amber-800">
                                {formatVoiceDuration(item.durationMs ?? 0)}
                              </span>
                            </div>
                          ) : (
                            <div className="text-xs font-bold text-[#3b2109] break-words">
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
                      className="arcade-btn arcade-btn-cream shrink-0 rounded-full px-2.5 py-1 text-[10.5px] font-black whitespace-nowrap"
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
                  className="flex-1 min-w-0 rounded-xl bg-white border-2 border-amber-300 px-3 py-2 text-xs font-bold text-[#3b2109] placeholder:text-[#b08659] focus:outline-none focus:border-amber-600"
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
                  className="arcade-btn arcade-btn-gold flex h-9 w-9 shrink-0 items-center justify-center rounded-xl disabled:opacity-40"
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
