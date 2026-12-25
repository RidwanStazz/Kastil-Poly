import React, { useState } from 'react';
import {
  BookOpen,
  Bot,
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
} from 'lucide-react';
import { PLAYER_AVATARS } from '../data/boardData';
import { ChaosDeckMode } from '../data/chaosCards';
import { useAuth } from '../context/AuthContext';
import { useBackCloser } from '../context/BackHandlerContext';
import { useLanguage } from '../context/LanguageContext';
import { BOARD_THEMES, useTheme } from '../context/ThemeContext';
import { usePWAInstall } from '../utils/pwaInstall';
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
  const { theme } = useTheme();
  const [setupMode, setSetupMode] = useState<'bot' | 'local' | null>(null);
  const [rulesOpen, setRulesOpen] = useState(false);
  const [aboutOpen, setAboutOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [themeOpen, setThemeOpen] = useState(false);
  const [iosInstallOpen, setIosInstallOpen] = useState(false);
  const { canInstall, triggerInstall } = usePWAInstall();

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
    <div
      className={`relative h-[100dvh] w-full flex flex-col justify-between ${theme.arenaBgClass} px-3.5 sm:px-6 safe-top safe-bottom overflow-hidden`}
    >
      {/* Ambient glows */}
      <div
        className={`pointer-events-none absolute -top-28 -left-24 h-72 w-72 rounded-full ${theme.ambientGlowTop} blur-3xl`}
      />
      <div
        className={`pointer-events-none absolute top-1/3 -right-28 h-80 w-80 rounded-full ${theme.ambientGlowBottom} blur-3xl`}
      />
      <div className="pointer-events-none absolute -bottom-24 left-1/3 h-72 w-72 rounded-full bg-indigo-500/14 blur-3xl" />

      {/* Top Bar */}
      <header className="relative z-10 flex items-center justify-between gap-1.5 sm:gap-2 pt-1.5 sm:pt-3 max-w-2xl w-full mx-auto shrink-0">
        <div className="flex items-center gap-2 sm:gap-2.5 min-w-0">
          <div className="flex h-8 w-8 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-amber-300/25 via-amber-500/15 to-slate-800/40 border border-amber-300/40 shadow-[0_6px_18px_rgba(245,196,81,0.22)]">
            <svg viewBox="0 0 48 48" className="h-6 w-6" fill="none" aria-hidden="true">
              <path
                d="M10 38V22l6 4 8-12 8 12 6-4v16H10Z"
                fill="url(#kpNavGold)"
                stroke="#fef3c7"
                strokeWidth="1.8"
                strokeLinejoin="round"
              />
              <path d="M18 38v-7a6 6 0 0 1 12 0v7" fill="#0f172a" fillOpacity="0.65" />
              <circle cx="24" cy="10" r="2.6" fill="#fde68a" />
              <defs>
                <linearGradient id="kpNavGold" x1="10" y1="14" x2="38" y2="38" gradientUnits="userSpaceOnUse">
                  <stop stopColor="#fde68a" />
                  <stop offset="0.55" stopColor="#f59e0b" />
                  <stop offset="1" stopColor="#b45309" />
                </linearGradient>
              </defs>
            </svg>
          </div>
          <div className="min-w-0">
            <h1 className="text-base sm:text-xl font-extrabold tracking-tight text-white leading-none truncate">
              Kastil Poly
            </h1>
            <div className="mt-0.5 text-[8.5px] sm:text-[9.5px] font-bold tracking-[0.14em] text-amber-200/85 uppercase leading-none truncate">
              {t.brandSub}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
          {/* Mini Profile Chip */}
          <button
            type="button"
            onClick={() => (user ? setProfileOpen(true) : setAuthOpen(true))}
            aria-label={user ? user.display_name : t.menuProfileGuestCta}
            className="glass-panel flex items-center gap-1 sm:gap-1.5 rounded-full pl-1 pr-1.5 sm:pr-2 py-0.5 text-[11px] font-bold text-white hover:bg-white/15 active:scale-95 transition max-w-[100px] sm:max-w-[140px]"
          >
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-amber-400/20 border border-amber-300/45 text-xs leading-none">
              {user ? userAvatarEmoji : <User className="h-3.5 w-3.5 text-amber-200" />}
            </span>
            <span className="truncate hidden sm:inline">
              {user ? user.display_name : t.menuProfileGuestCta}
            </span>
            <span
              className={`h-1.5 w-1.5 rounded-full shrink-0 ${
                connectionMode === 'online' ? 'bg-emerald-400' : 'bg-amber-300/80'
              }`}
              title={connectionMode === 'online' ? t.statusOnline : t.statusOffline}
            />
          </button>

          {/* Theme Picker Button */}
          <button
            type="button"
            data-testid="menu-theme-btn"
            onClick={() => setThemeOpen(true)}
            aria-label={t.themeBtn}
            title={t.themeBtn}
            className="glass-panel flex h-8 w-8 sm:w-auto sm:px-2.5 items-center justify-center gap-1 rounded-full text-[11px] font-bold text-amber-100 hover:bg-white/15 active:scale-95 transition shrink-0"
          >
            <Palette className="h-3.5 w-3.5 text-amber-300 shrink-0" />
            <span className="hidden sm:inline leading-none">{theme.emoji}</span>
            <span className="hidden md:inline">{t.themeBtn}</span>
          </button>

          <div className="glass-panel flex items-center rounded-full p-0.5 text-[10.5px] sm:text-[11px] font-bold">
            <button
              type="button"
              onClick={() => setLanguage('id')}
              className={`px-1.5 sm:px-2 py-0.5 rounded-full transition ${
                language === 'id' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-300 hover:text-white'
              }`}
            >
              ID
            </button>
            <button
              type="button"
              onClick={() => setLanguage('en')}
              className={`px-1.5 sm:px-2 py-0.5 rounded-full transition ${
                language === 'en' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-300 hover:text-white'
              }`}
            >
              EN
            </button>
          </div>

          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? t.audioOff : t.audioOn}
            className="glass-panel flex h-8 w-8 items-center justify-center rounded-full text-slate-200 hover:bg-white/15 active:scale-95 transition"
          >
            {muted ? (
              <VolumeX className="h-3.5 w-3.5 text-rose-300" />
            ) : (
              <Volume2 className="h-3.5 w-3.5 text-emerald-300" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setRulesOpen(true)}
            aria-label={t.rulesModalTitle}
            className="glass-panel flex h-8 w-8 items-center justify-center rounded-full text-slate-200 hover:bg-white/15 active:scale-95 transition"
          >
            <HelpCircle className="h-4 w-4 text-amber-200" />
          </button>
        </div>
      </header>

      {/* Compact Bento Main Menu */}
      <main className="relative z-10 flex-1 min-h-0 flex flex-col justify-center max-w-2xl w-full mx-auto py-3">
        <div className="flex flex-col gap-3 sm:gap-4 w-full">
          {/* Row 1: Hero Spotlight Card — Mabar Online (Active) */}
          <div className="relative overflow-hidden rounded-[24px] border border-amber-300/45 bg-gradient-to-br from-sky-500/22 via-indigo-900/35 to-amber-400/18 backdrop-blur-xl p-4 sm:p-5 shadow-[0_20px_50px_-16px_rgba(0,0,0,0.65)]">
            <div className="pointer-events-none absolute -right-10 -top-10 h-36 w-36 rounded-full bg-amber-300/22 blur-2xl" />
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-300/50 bg-emerald-500/20 px-2.5 py-0.5 text-[10px] font-extrabold tracking-wide text-emerald-100 mb-1.5 shadow-[0_0_16px_rgba(52,211,153,0.3)]">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-300 animate-pulse" />
                  <span>{t.comingSoonBadge}</span>
                </div>
                <h2 className="flex items-center gap-2 text-lg sm:text-2xl font-extrabold text-white tracking-tight">
                  <Globe className="h-5 w-5 sm:h-6 sm:w-6 text-sky-300 shrink-0" />
                  <span>{t.menuOnlineTitle}</span>
                </h2>
                <p className="mt-0.5 text-xs sm:text-sm text-slate-200/85">
                  {t.menuOnlineSub}
                </p>
              </div>

              <button
                type="button"
                data-testid="online-play-btn"
                disabled={onlineOpening}
                onClick={onOpenOnlineLobby}
                className="gold-cta shrink-0 rounded-2xl px-3.5 sm:px-5 py-2.5 text-xs sm:text-sm font-extrabold shadow-[0_10px_24px_rgba(245,196,81,0.32)] disabled:opacity-60 active:scale-[0.97] transition self-center"
              >
                {onlineOpening ? t.onlineOpeningGuest : t.onlineReadyPlayCta}
              </button>
            </div>

            <div className="mt-3 flex items-center gap-1.5 sm:gap-2 flex-wrap text-[10.5px] sm:text-xs font-semibold text-sky-100/90">
              <span className="rounded-lg bg-white/[0.08] border border-white/12 px-2 py-0.5 whitespace-nowrap">
                💬 {t.menuFeatureChat}
              </span>
              <span className="rounded-lg bg-white/[0.08] border border-white/12 px-2 py-0.5 whitespace-nowrap">
                🎙️ {t.menuFeatureVoice}
              </span>
              <span className="rounded-lg bg-white/[0.08] border border-white/12 px-2 py-0.5 whitespace-nowrap">
                😄 {t.menuFeatureEmote}
              </span>
              <span className="rounded-lg bg-white/[0.08] border border-white/12 px-2 py-0.5 whitespace-nowrap">
                🔗 {t.menuFeatureInvite}
              </span>
            </div>
          </div>

          {/* Row 2: Active Playable Modes (2-col Bento) */}
          <div className="grid grid-cols-2 gap-3 sm:gap-4">
            <button
              type="button"
              onClick={() => setSetupMode('bot')}
              className="group relative flex flex-col justify-between text-left rounded-[22px] border border-amber-300/45 bg-gradient-to-br from-amber-400/22 via-amber-500/10 to-white/[0.06] backdrop-blur-xl p-4 sm:p-5 min-h-[126px] sm:min-h-[146px] shadow-[0_14px_34px_-12px_rgba(245,196,81,0.28)] hover:border-amber-200/70 hover:brightness-105 active:scale-[0.97] transition"
            >
              <div className="flex h-10 w-10 sm:h-11 sm:w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-300 to-amber-500 text-slate-950 shadow-lg">
                <Bot className="h-5 w-5 sm:h-6 sm:w-6" strokeWidth={2.4} />
              </div>
              <div className="mt-3">
                <div className="text-sm sm:text-lg font-extrabold text-white tracking-tight leading-snug">
                  {t.menuBotTitle}
                </div>
                <div className="mt-0.5 text-[10.5px] sm:text-xs font-medium text-amber-100/85">
                  {t.menuBotSub}
                </div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setSetupMode('local')}
              className="group relative flex flex-col justify-between text-left rounded-[22px] border border-sky-300/35 bg-gradient-to-br from-sky-400/18 via-indigo-400/10 to-white/[0.06] backdrop-blur-xl p-4 sm:p-5 min-h-[126px] sm:min-h-[146px] shadow-[0_14px_34px_-12px_rgba(56,189,248,0.24)] hover:border-sky-200/65 hover:brightness-105 active:scale-[0.97] transition"
            >
              <div className="flex h-10 w-10 sm:h-11 sm:w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-sky-300 to-cyan-500 text-slate-950 shadow-lg">
                <Users className="h-5 w-5 sm:h-6 sm:w-6" strokeWidth={2.4} />
              </div>
              <div className="mt-3">
                <div className="text-sm sm:text-lg font-extrabold text-white tracking-tight leading-snug">
                  {t.menuLocalTitle}
                </div>
                <div className="mt-0.5 text-[10.5px] sm:text-xs font-medium text-sky-100/85">
                  {t.menuLocalSub}
                </div>
              </div>
            </button>
          </div>

          {/* Row 3: Info & Profile (2-col Bento) */}
          <div className="grid grid-cols-2 gap-3 sm:gap-4">
            <button
              type="button"
              onClick={() => setRulesOpen(true)}
              className="glass-panel flex flex-col justify-between text-left rounded-[20px] p-3.5 sm:p-4 min-h-[96px] sm:min-h-[108px] hover:bg-white/[0.12] active:scale-[0.97] transition"
            >
              <div className="flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-xl bg-fuchsia-400/20 border border-fuchsia-300/35 text-fuchsia-200">
                <BookOpen className="h-4 w-4 sm:h-4.5 sm:w-4.5" />
              </div>
              <div className="mt-2">
                <div className="text-xs sm:text-sm font-extrabold text-white leading-snug">
                  {t.menuRulesTitle}
                </div>
                <div className="text-[10px] sm:text-[11px] text-slate-300">{t.menuRulesSub}</div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setProfileOpen(true)}
              className="glass-panel relative flex flex-col justify-between text-left rounded-[20px] p-3.5 sm:p-4 min-h-[96px] sm:min-h-[108px] border-emerald-300/30 hover:border-emerald-200/60 hover:bg-white/[0.12] active:scale-[0.97] transition"
            >
              <div className="flex items-start justify-between gap-1.5 w-full">
                <div className="flex h-8 w-8 sm:h-9 sm:w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-400/20 border border-emerald-300/40 text-emerald-200 text-base">
                  {user ? userAvatarEmoji : <Trophy className="h-4 w-4 sm:h-4.5 sm:w-4.5" />}
                </div>
                {user ? (
                  <RankBadge points={user.points} size="xs" />
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/18 border border-emerald-300/40 px-2 py-0.5 text-[8.5px] sm:text-[9.5px] font-bold text-emerald-100 whitespace-nowrap">
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        connectionMode === 'online' ? 'bg-emerald-400' : 'bg-amber-300'
                      }`}
                    />
                    {t.menuProfileGuestCta}
                  </span>
                )}
              </div>
              <div className="mt-2 min-w-0 w-full">
                <div className="text-xs sm:text-sm font-extrabold text-white leading-snug truncate">
                  {user ? user.display_name : t.menuProfileTitle}
                </div>
                <div className="text-[10px] sm:text-[11px] text-emerald-100/80 truncate tabular-nums">
                  {user ? `${user.points} ${t.profileRatingLabel}` : t.menuProfileSub}
                </div>
              </div>
            </button>
          </div>
        </div>
      </main>

      {/* Thin clickable MARK ONE Footer + optional Install CTA */}
      <footer className="relative z-10 pb-1 flex items-center justify-center gap-3 shrink-0">
        <button
          type="button"
          onClick={() => setAboutOpen(true)}
          className="text-[11px] font-semibold tracking-wider text-slate-400 hover:text-amber-200 transition px-2 py-1"
        >
          {t.craftedFooter}
        </button>
        {canInstall && (
          <button
            type="button"
            onClick={() => void handleInstallClick()}
            className="glass-panel inline-flex items-center gap-1 rounded-full border border-amber-300/40 bg-amber-400/12 px-2.5 py-1 text-[10.5px] font-bold text-amber-100 hover:bg-amber-400/22 active:scale-95 transition"
          >
            <Download className="h-3 w-3 text-amber-300" />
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
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
          onClick={() => setIosInstallOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label={t.installIosTitle}
        >
          <div
            className="glass-panel-strong w-full max-w-[360px] rounded-3xl p-5 border border-amber-300/35 shadow-2xl space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-400/20 border border-amber-300/40 text-amber-200">
                  <Share className="h-4 w-4" />
                </span>
                <h2 className="text-base font-extrabold text-white">{t.installIosTitle}</h2>
              </div>
              <button
                type="button"
                onClick={() => setIosInstallOpen(false)}
                aria-label={t.close}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-slate-300 hover:bg-white/20"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-2 rounded-2xl bg-white/[0.05] border border-white/10 p-3.5 text-xs text-slate-200 leading-relaxed">
              <p>{t.installIosStep1}</p>
              <p>{t.installIosStep2}</p>
              <p>{t.installIosStep3}</p>
            </div>
            <button
              type="button"
              onClick={() => setIosInstallOpen(false)}
              className="gold-cta w-full rounded-2xl py-2.5 text-sm font-extrabold"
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
