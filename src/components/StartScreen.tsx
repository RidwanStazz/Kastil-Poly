import React, { useState } from 'react';
import {
  BookOpen,
  Bot,
  Dices,
  Download,
  Globe,
  HelpCircle,
  Palette,
  Share,
  Trophy,
  User,
  Users,
  Volume2,
  VolumeX,
  X,
  Zap,
} from 'lucide-react';
import { PLAYER_AVATARS } from '../data/boardData';
import { ChaosDeckMode } from '../data/chaosCards';
import { useAuth } from '../context/AuthContext';
import { useBackCloser } from '../context/BackHandlerContext';
import { useLanguage } from '../context/LanguageContext';
import { BOARD_THEMES, useTheme } from '../context/ThemeContext';
import { usePWAInstall } from '../utils/pwaInstall';
import { useViewportLayout } from '../hooks/useViewportLayout';
import { ArcadeWorldBackdrop } from './BoardAtmosphere';
import { CharacterToken3D } from './CharacterToken3D';
import { KastilPolyLogo } from './KastilPolyLogo';
import { AboutMarkOneModal, MatchSetupModal, RulesChaosModal } from './MenuModals';
import { RankBadge } from './RankBadge';
import { AuthModal } from './AuthModal';
import { ProfileLeaderboardModal } from './ProfileLeaderboardModal';
import { ThemePickerModal } from './ThemePickerModal';

interface StartScreenProps {
  playerCount: number;
  playerNames: string[];
  playerAvatars: string[];
  isBotFlags: boolean[];
  maxRounds: number;
  chaosMode: ChaosDeckMode;
  muted: boolean;
  onChangeCount: (count: number) => void;
  onChangeName: (index: number, name: string) => void;
  onChangeAvatar: (index: number, emoji: string) => void;
  onToggleBot: (index: number) => void;
  onChangeMaxRounds: (rounds: number) => void;
  onChangeChaosMode: (mode: ChaosDeckMode) => void;
  onToggleMute: () => void;
  onStartMatch: (mode: 'bot' | 'local') => void;
  onOpenOnlineLobby: () => void;
  onNotify?: (msg: string) => void;
  onlineOpening?: boolean;
}

export function StartScreen({
  playerCount,
  playerNames,
  playerAvatars,
  isBotFlags,
  maxRounds,
  chaosMode,
  muted,
  onChangeCount,
  onChangeName,
  onChangeAvatar,
  onToggleBot,
  onChangeMaxRounds,
  onChangeChaosMode,
  onToggleMute,
  onStartMatch,
  onOpenOnlineLobby,
  onNotify,
  onlineOpening = false,
}: StartScreenProps) {
  const { language, setLanguage, t } = useLanguage();
  const { user, connectionMode } = useAuth();
  const { theme, themeId } = useTheme();
  const [setupMode, setSetupMode] = useState<'bot' | 'local' | null>(null);
  const [rulesOpen, setRulesOpen] = useState(false);
  const [aboutOpen, setAboutOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [themeOpen, setThemeOpen] = useState(false);
  const [iosInstallOpen, setIosInstallOpen] = useState(false);
  const { canInstall, triggerInstall } = usePWAInstall();
  const { isCompactLandscapeMenu } = useViewportLayout();

  useBackCloser(Boolean(setupMode), () => setSetupMode(null), 'menu-setup-modal');
  useBackCloser(rulesOpen, () => setRulesOpen(false), 'menu-rules-modal');
  useBackCloser(aboutOpen, () => setAboutOpen(false), 'menu-about-modal');
  useBackCloser(profileOpen, () => setProfileOpen(false), 'menu-profile-modal');
  useBackCloser(authOpen, () => setAuthOpen(false), 'menu-auth-modal');
  useBackCloser(themeOpen, () => setThemeOpen(false), 'menu-theme-modal');
  useBackCloser(iosInstallOpen, () => setIosInstallOpen(false), 'menu-ios-install-modal');

  const handleInstallClick = async () => {
    const outcome = await triggerInstall();
    if (outcome === 'ios_guide') {
      setIosInstallOpen(true);
    }
  };

  const userAvatarEmoji =
    PLAYER_AVATARS.find((a) => a.id === user?.avatar_id)?.emoji ?? '👑';

  return (
    <div className="relative min-h-[100dvh] h-[100dvh] w-full flex flex-col justify-between px-3.5 sm:px-6 pt-[max(0.75rem,env(safe-area-inset-top))] pb-[max(1.25rem,env(safe-area-inset-bottom))] overflow-y-auto overflow-x-hidden thin-scroll">
      {/* Vibrant Festive Sky/World Background */}
      <ArcadeWorldBackdrop themeId={themeId} fxQuality="full" />

      {/* Top Utility Bar */}
      <header className={`relative z-10 flex items-center justify-between gap-1.5 sm:gap-2 ${isCompactLandscapeMenu ? 'pt-0 max-w-4xl' : 'pt-1 sm:pt-1.5 max-w-2xl'} w-full mx-auto shrink-0`}>
        {/* Mini Profile Pill */}
        <button
          type="button"
          onClick={() => (user ? setProfileOpen(true) : setAuthOpen(true))}
          aria-label={user ? user.display_name : t.menuProfileGuestCta}
          className="arcade-btn arcade-btn-sky flex items-center gap-1.5 rounded-full pl-1 pr-2.5 py-0.5 text-[11px] font-black max-w-[140px] sm:max-w-[175px]"
        >
          <span className="flex h-6 w-6 sm:h-7 sm:w-7 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-yellow-200 bg-white">
            {user ? (
              <CharacterToken3D avatar={userAvatarEmoji} size="xs" portraitOnly showPedestal={false} />
            ) : (
              <User className="h-3.5 w-3.5 text-sky-700" />
            )}
          </span>
          <span className="truncate leading-none">
            {user ? user.display_name : t.menuProfileGuestCta}
          </span>
          <span
            className={`h-2 w-2 rounded-full border border-white shrink-0 ${
              connectionMode === 'online' ? 'bg-emerald-400' : 'bg-amber-300'
            }`}
            title={connectionMode === 'online' ? t.statusOnline : t.statusOffline}
          />
        </button>

        {/* Right Utility Buttons */}
        <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
          <button
            type="button"
            data-testid="menu-theme-btn"
            onClick={() => setThemeOpen(true)}
            aria-label={t.themeBtn}
            title={t.themeBtn}
            className="arcade-btn arcade-btn-cream flex h-8 w-8 sm:w-auto sm:px-2.5 items-center justify-center gap-1 rounded-full text-[11px] font-black shrink-0"
          >
            <Palette className="h-3.5 w-3.5 text-amber-700 shrink-0" />
            <span className="hidden sm:inline leading-none">{theme.emoji}</span>
            <span className="hidden md:inline">{t.themeBtn}</span>
          </button>

          <div className="arcade-pill-cream flex items-center rounded-full p-0.5 text-[10px] sm:text-[11px] font-black">
            <button
              type="button"
              onClick={() => setLanguage('id')}
              className={`px-1.5 sm:px-2 py-0.5 rounded-full transition ${
                language === 'id'
                  ? 'bg-amber-500 text-white shadow-sm'
                  : 'text-[#6a3f15] hover:text-amber-900'
              }`}
            >
              ID
            </button>
            <button
              type="button"
              onClick={() => setLanguage('en')}
              className={`px-1.5 sm:px-2 py-0.5 rounded-full transition ${
                language === 'en'
                  ? 'bg-amber-500 text-white shadow-sm'
                  : 'text-[#6a3f15] hover:text-amber-900'
              }`}
            >
              EN
            </button>
          </div>

          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? t.audioOff : t.audioOn}
            className="arcade-btn arcade-btn-cream flex h-8 w-8 items-center justify-center rounded-full"
          >
            {muted ? (
              <VolumeX className="h-3.5 w-3.5 text-rose-600" />
            ) : (
              <Volume2 className="h-3.5 w-3.5 text-emerald-700" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setRulesOpen(true)}
            aria-label={t.rulesModalTitle}
            className="arcade-btn arcade-btn-cream flex h-8 w-8 items-center justify-center rounded-full"
          >
            <HelpCircle className="h-4 w-4 text-amber-800" />
          </button>
        </div>
      </header>

      {/* Main Festive Arcade Lobby */}
      <main className={`relative z-10 flex-1 flex flex-col justify-center items-center ${isCompactLandscapeMenu ? 'max-w-4xl py-2' : 'max-w-2xl py-2 sm:py-3'} w-full mx-auto`}>
        {/* Big Golden 3D Crowned Logo */}
        <div className={`${isCompactLandscapeMenu ? 'mb-2 scale-90 origin-center' : 'mb-2 sm:mb-4'} flex flex-col items-center shrink-0`}>
          <KastilPolyLogo size={isCompactLandscapeMenu ? 'md' : 'lg'} showByline />
        </div>

        <div className={isCompactLandscapeMenu ? 'grid grid-cols-12 gap-3 w-full items-stretch' : 'flex flex-col gap-2.5 sm:gap-3.5 w-full'}>
          {/* Row 1: Hero Card — Mabar Online */}
          <div className={`relative overflow-hidden rounded-[26px] border-[3px] border-[#0c4a6e] bg-gradient-to-b from-[#38bdf8] via-[#0284c7] to-[#0369a1] ${isCompactLandscapeMenu ? 'col-span-12 p-3.5 sm:p-4' : 'p-3.5 sm:p-5'} shadow-[0_7px_0_#082f49,0_18px_36px_-10px_rgba(15,23,42,0.45),inset_0_3px_0_rgba(255,255,255,0.5)]`}>
            <Globe
              aria-hidden="true"
              className="pointer-events-none absolute -right-6 -bottom-6 h-28 w-28 sm:h-36 sm:w-36 text-white opacity-[0.10]"
              strokeWidth={1.6}
            />
            <div className="relative z-10 flex items-center justify-between gap-2.5 sm:gap-4 w-full">
              <div className="min-w-0 flex-1">
                <div className="inline-flex items-center gap-1.5 rounded-full border-2 border-emerald-900/40 bg-emerald-400 px-2.5 py-0.5 text-[9.5px] sm:text-[10.5px] font-black tracking-wide text-emerald-950 mb-1 shadow-sm">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-900 animate-pulse" />
                  <span>{t.comingSoonBadge}</span>
                </div>
                <h2 className="flex items-center gap-2 text-lg sm:text-2xl font-black text-white arcade-outline-text leading-tight">
                  <Globe className="h-5 w-5 sm:h-6 sm:w-6 text-yellow-200 shrink-0" />
                  <span className="truncate">{t.menuOnlineTitle}</span>
                </h2>
                <p className="mt-0.5 text-[11px] sm:text-xs font-bold text-sky-50/95 leading-snug w-full">
                  {t.menuOnlineSub}
                </p>
              </div>

              <button
                type="button"
                data-testid="online-play-btn"
                disabled={onlineOpening}
                onClick={onOpenOnlineLobby}
                className="arcade-btn arcade-btn-gold gold-cta-shimmer shrink-0 rounded-2xl px-3.5 sm:px-6 py-2.5 sm:py-3 text-xs sm:text-base font-black disabled:opacity-60"
              >
                {onlineOpening ? t.onlineOpeningGuest : t.onlineReadyPlayCta}
              </button>
            </div>

            <div className="relative z-10 mt-2.5 grid grid-cols-4 gap-1.5 sm:gap-2 w-full text-[9.5px] sm:text-[11px] font-extrabold text-white">
              <span className="flex items-center justify-center gap-1 rounded-lg bg-slate-950/25 border border-white/25 px-1 sm:px-2 py-1 whitespace-nowrap truncate">
                <span>💬</span>
                <span className="truncate">{t.menuFeatureChat}</span>
              </span>
              <span className="flex items-center justify-center gap-1 rounded-lg bg-slate-950/25 border border-white/25 px-1 sm:px-2 py-1 whitespace-nowrap truncate">
                <span>🎙️</span>
                <span className="truncate">{t.menuFeatureVoice}</span>
              </span>
              <span className="flex items-center justify-center gap-1 rounded-lg bg-slate-950/25 border border-white/25 px-1 sm:px-2 py-1 whitespace-nowrap truncate">
                <span>😄</span>
                <span className="truncate">{t.menuFeatureEmote}</span>
              </span>
              <span className="flex items-center justify-center gap-1 rounded-lg bg-slate-950/25 border border-white/25 px-1 sm:px-2 py-1 whitespace-nowrap truncate">
                <span>🔗</span>
                <span className="truncate">{t.menuFeatureInvite}</span>
              </span>
            </div>
          </div>

          {/* Row 2: Active Playable Modes (2-col Chunky 3D Arcade Bento Cards) */}
          <div className={isCompactLandscapeMenu ? 'col-span-6 grid grid-cols-2 gap-2.5' : 'grid grid-cols-2 gap-2.5 sm:gap-3.5'}>
            <button
              type="button"
              onClick={() => setSetupMode('bot')}
              className={`arcade-btn arcade-btn-gold overflow-hidden flex flex-col justify-between text-left rounded-[22px] p-3 sm:p-4 ${isCompactLandscapeMenu ? 'min-h-[112px]' : 'min-h-[118px] sm:min-h-[144px]'} w-full`}
            >
              <Bot
                aria-hidden="true"
                className="pointer-events-none absolute -right-3 -bottom-3 h-20 w-20 sm:h-24 sm:w-24 text-amber-950 opacity-[0.14] -rotate-12"
                strokeWidth={2}
              />
              <div className="relative z-10 flex items-center justify-between gap-1.5 w-full">
                <div className="flex h-9 w-9 sm:h-11 sm:w-11 shrink-0 items-center justify-center rounded-2xl border-2 border-amber-900/40 bg-white/95 text-amber-700 shadow">
                  <Bot className="h-5 w-5 sm:h-6 sm:w-6" strokeWidth={2.5} />
                </div>
                <span className="inline-flex items-center rounded-full border border-amber-950/35 bg-amber-950/25 px-2 py-0.5 text-[9px] sm:text-[10px] font-black tracking-wide text-yellow-100 whitespace-nowrap shadow-sm">
                  {t.menuBotBadge}
                </span>
              </div>
              <div className="relative z-10 mt-2 w-full min-w-0">
                <div className="text-base sm:text-lg font-extrabold leading-tight w-full">
                  {t.menuBotTitle}
                </div>
                <div className="mt-0.5 text-xs sm:text-sm font-bold leading-snug opacity-95 w-full">
                  {t.menuBotSub}
                </div>
              </div>
              <div className="relative z-10 mt-1.5 flex items-center justify-end w-full">
                <span className="text-[10px] sm:text-xs font-black text-yellow-100 tracking-wide">
                  {t.menuActionStart}
                </span>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setSetupMode('local')}
              className={`arcade-btn arcade-btn-emerald overflow-hidden flex flex-col justify-between text-left rounded-[22px] p-3 sm:p-4 ${isCompactLandscapeMenu ? 'min-h-[112px]' : 'min-h-[118px] sm:min-h-[144px]'} w-full`}
            >
              <Dices
                aria-hidden="true"
                className="pointer-events-none absolute -right-3 -bottom-3 h-20 w-20 sm:h-24 sm:w-24 text-emerald-950 opacity-[0.14] rotate-12"
                strokeWidth={2}
              />
              <div className="relative z-10 flex items-center justify-between gap-1.5 w-full">
                <div className="flex h-9 w-9 sm:h-11 sm:w-11 shrink-0 items-center justify-center rounded-2xl border-2 border-emerald-900/35 bg-white/95 text-emerald-700 shadow">
                  <Users className="h-5 w-5 sm:h-6 sm:w-6" strokeWidth={2.5} />
                </div>
                <span className="inline-flex items-center rounded-full border border-emerald-950/35 bg-emerald-950/25 px-2 py-0.5 text-[9px] sm:text-[10px] font-black tracking-wide text-emerald-50 whitespace-nowrap shadow-sm">
                  {t.menuLocalBadge}
                </span>
              </div>
              <div className="relative z-10 mt-2 w-full min-w-0">
                <div className="text-base sm:text-lg font-extrabold leading-tight w-full">
                  {t.menuLocalTitle}
                </div>
                <div className="mt-0.5 text-xs sm:text-sm font-bold leading-snug opacity-95 w-full">
                  {t.menuLocalSub}
                </div>
              </div>
              <div className="relative z-10 mt-1.5 flex items-center justify-end w-full">
                <span className="text-[10px] sm:text-xs font-black text-emerald-100 tracking-wide">
                  {t.menuActionStart}
                </span>
              </div>
            </button>
          </div>

          {/* Row 3: Rules & Profile (Warm Cream Chunky Bento Cards) */}
          <div className={isCompactLandscapeMenu ? 'col-span-6 grid grid-cols-2 gap-2.5' : 'grid grid-cols-2 gap-2.5 sm:gap-3.5'}>
            <button
              type="button"
              onClick={() => setRulesOpen(true)}
              className={`arcade-btn arcade-btn-cream overflow-hidden flex flex-col justify-between text-left rounded-[22px] p-3 sm:p-4 ${isCompactLandscapeMenu ? 'min-h-[112px]' : 'min-h-[106px] sm:min-h-[128px]'} w-full`}
            >
              <Zap
                aria-hidden="true"
                className="pointer-events-none absolute -right-2.5 -bottom-2.5 h-16 w-16 sm:h-22 sm:w-22 text-purple-800 opacity-[0.14] -rotate-12"
                strokeWidth={2}
              />
              <div className="relative z-10 flex items-center justify-between gap-1.5 w-full">
                <div className="flex h-9 w-9 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-xl border-2 border-purple-700/30 bg-purple-100 text-purple-700 shadow-sm">
                  <BookOpen className="h-4.5 w-4.5 sm:h-5 sm:w-5" />
                </div>
                <span className="inline-flex items-center rounded-full border border-purple-700/30 bg-purple-100 px-2 py-0.5 text-[9px] sm:text-[10px] font-black tracking-wide text-purple-900 whitespace-nowrap shadow-sm">
                  {t.menuRulesBadge}
                </span>
              </div>
              <div className="relative z-10 mt-1.5 min-w-0 w-full">
                <div className="text-base sm:text-lg font-extrabold text-[#43230a] leading-tight w-full">
                  {t.menuRulesTitle}
                </div>
                <div className="mt-0.5 text-xs sm:text-sm font-bold text-[#7c4d19] leading-snug opacity-95 w-full">
                  {t.menuRulesSub}
                </div>
              </div>
              <div className="relative z-10 mt-1 flex items-center justify-end w-full">
                <span className="text-[10px] sm:text-xs font-black text-purple-800 tracking-wide">
                  {t.menuActionOpen}
                </span>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setProfileOpen(true)}
              className={`arcade-btn arcade-btn-cream overflow-hidden flex flex-col justify-between text-left rounded-[22px] p-3 sm:p-4 ${isCompactLandscapeMenu ? 'min-h-[112px]' : 'min-h-[106px] sm:min-h-[128px]'} w-full`}
            >
              <Trophy
                aria-hidden="true"
                className="pointer-events-none absolute -right-2.5 -bottom-2.5 h-16 w-16 sm:h-22 sm:w-22 text-amber-800 opacity-[0.14] rotate-6"
                strokeWidth={2}
              />
              <div className="relative z-10 flex items-center justify-between gap-1.5 w-full">
                <div className="flex h-9 w-9 sm:h-10 sm:w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl border-2 border-emerald-700/30 bg-emerald-100 text-emerald-700 shadow-sm">
                  {user ? (
                    <CharacterToken3D avatar={userAvatarEmoji} size="xs" portraitOnly showPedestal={false} />
                  ) : (
                    <Trophy className="h-4.5 w-4.5 sm:h-5 sm:w-5" />
                  )}
                </div>
                {user ? (
                  <RankBadge points={user.points} size="xs" />
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500 border border-emerald-800/30 px-2 py-0.5 text-[8.5px] sm:text-[9.5px] font-black text-white whitespace-nowrap shadow-sm">
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        connectionMode === 'online' ? 'bg-yellow-200' : 'bg-white/75'
                      }`}
                    />
                    {connectionMode === 'online' ? t.statusOnline : t.menuProfileGuestCta}
                  </span>
                )}
              </div>
              <div className="relative z-10 mt-1.5 min-w-0 w-full">
                <div className="text-base sm:text-lg font-extrabold text-[#43230a] leading-tight truncate w-full">
                  {user ? user.display_name : t.menuProfileTitle}
                </div>
                <div className="mt-0.5 text-xs sm:text-sm font-bold text-[#7c4d19] leading-snug opacity-95 truncate w-full tabular-nums">
                  {user ? `${user.points} ${t.profileRatingLabel}` : t.menuProfileSub}
                </div>
              </div>
              <div className="relative z-10 mt-1 flex items-center justify-end w-full">
                <span className="text-[10px] sm:text-xs font-black text-emerald-800 tracking-wide">
                  {t.menuActionOpen}
                </span>
              </div>
            </button>
          </div>
        </div>
      </main>

      {/* Compact Footer */}
      <footer className="relative z-10 pt-3 pb-1 flex items-center justify-center gap-2.5 shrink-0">
        <button
          type="button"
          onClick={() => setAboutOpen(true)}
          className="arcade-pill-cream rounded-full px-3 py-1 text-[10px] sm:text-[11px] font-black tracking-wide hover:brightness-105 transition"
        >
          {t.craftedFooter}
        </button>
        {canInstall && (
          <button
            type="button"
            onClick={() => void handleInstallClick()}
            className="arcade-btn arcade-btn-gold inline-flex items-center gap-1 rounded-full px-3 py-1 text-[10px] sm:text-[11px] font-black"
          >
            <Download className="h-3 w-3" />
            <span>{t.installAppBtn}</span>
          </button>
        )}
      </footer>

      {/* Modals */}
      {aboutOpen && <AboutMarkOneModal onClose={() => setAboutOpen(false)} />}
      {rulesOpen && <RulesChaosModal onClose={() => setRulesOpen(false)} />}
      {profileOpen && <ProfileLeaderboardModal onClose={() => setProfileOpen(false)} />}
      {authOpen && <AuthModal onClose={() => setAuthOpen(false)} />}
      {iosInstallOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 backdrop-blur-sm p-3 sm:p-4 overflow-y-auto"
          onClick={() => setIosInstallOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label={t.installIosTitle}
        >
          <div
            className="arcade-modal flex flex-col w-full max-w-[360px] max-h-[90dvh] rounded-3xl p-5 overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2 shrink-0 mb-3">
              <div className="flex items-center gap-2 min-w-0">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-amber-400 border-2 border-amber-700/40 text-amber-950">
                  <Share className="h-4 w-4" />
                </span>
                <h2 className="text-base font-black text-[#43230a] truncate">{t.installIosTitle}</h2>
              </div>
              <button
                type="button"
                onClick={() => setIosInstallOpen(false)}
                aria-label={t.close}
                className="arcade-btn arcade-btn-cream flex h-8 w-8 shrink-0 items-center justify-center rounded-full"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="arcade-card flex-1 min-h-0 overflow-y-auto overscroll-contain space-y-2 rounded-2xl p-3.5 text-xs font-bold text-[#523012] leading-relaxed">
              <p>{t.installIosStep1}</p>
              <p>{t.installIosStep2}</p>
              <p>{t.installIosStep3}</p>
            </div>
            <button
              type="button"
              onClick={() => setIosInstallOpen(false)}
              className="arcade-btn arcade-btn-gold mt-3 shrink-0 w-full rounded-2xl py-2.5 text-sm font-black"
            >
              {t.close}
            </button>
          </div>
        </div>
      )}
      {setupMode && (
        <MatchSetupModal
          mode={setupMode}
          playerCount={playerCount}
          playerNames={playerNames}
          playerAvatars={playerAvatars}
          isBotFlags={isBotFlags}
          maxRounds={maxRounds}
          chaosMode={chaosMode}
          onChangeCount={onChangeCount}
          onChangeName={onChangeName}
          onChangeAvatar={onChangeAvatar}
          onToggleBot={onToggleBot}
          onChangeMaxRounds={onChangeMaxRounds}
          onChangeChaosMode={onChangeChaosMode}
          onOpenThemePicker={() => setThemeOpen(true)}
          onClose={() => setSetupMode(null)}
          onStart={() => {
            const chosen = setupMode;
            setSetupMode(null);
            onStartMatch(chosen);
          }}
        />
      )}
      {themeOpen && (
        <ThemePickerModal
          onClose={() => setThemeOpen(false)}
          onSelectTheme={(id) => {
            const def = BOARD_THEMES[id];
            onNotify?.(t.themeSwitchToast(language === 'id' ? def.nameId : def.nameEn));
          }}
        />
      )}
    </div>
  );
}
