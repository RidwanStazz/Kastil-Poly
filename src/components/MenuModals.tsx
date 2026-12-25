import React, { useState } from 'react';
import {
  Bot,
  Crown,
  Dices,
  Flame,
  Palette,
  Shield,
  Sparkles,
  User,
  Users,
  X,
  Zap,
} from 'lucide-react';
import { PLAYER_AVATARS, PLAYER_PRESETS } from '../data/boardData';
import { CHAOS_CARDS, ChaosDeckMode } from '../data/chaosCards';
import { useBackCloser } from '../context/BackHandlerContext';
import { useLanguage } from '../context/LanguageContext';
import { useTheme } from '../context/ThemeContext';

export interface AboutMarkOneModalProps {
  onClose: () => void;
}

export function AboutMarkOneModal({ onClose }: AboutMarkOneModalProps) {
  const { t } = useLanguage();
  const [tapCount, setTapCount] = useState(0);
  const [serverModalOpen, setServerModalOpen] = useState(false);
  const [urlInput, setUrlInput] = useState('');
  const [urlFeedback, setUrlFeedback] = useState<string | null>(null);
  const [urlError, setUrlError] = useState<string | null>(null);

  useBackCloser(serverModalOpen, () => setServerModalOpen(false), 'about-server-settings');

  const handleVersionTap = async () => {
    const next = tapCount + 1;
    if (next >= 5) {
      setTapCount(0);
      const { getApiBaseUrl } = await import('../config/api');
      setUrlInput(getApiBaseUrl());
      setUrlFeedback(null);
      setUrlError(null);
      setServerModalOpen(true);
    } else {
      setTapCount(next);
    }
  };

  const handleSaveServerUrl = async () => {
    setUrlError(null);
    setUrlFeedback(null);
    const { setCustomApiBaseUrl } = await import('../config/api');
    try {
      setCustomApiBaseUrl(urlInput);
      setUrlFeedback(t.serverUrlSaved);
    } catch {
      setUrlError(t.serverUrlInvalid);
    }
  };

  const handleResetServerUrl = async () => {
    const { resetApiBaseUrl } = await import('../config/api');
    resetApiBaseUrl();
    setUrlInput('');
    setUrlError(null);
    setUrlFeedback(t.serverUrlResetDone);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-sm p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={t.aboutTitle}
    >
      <div
        className="glass-panel-strong w-full max-w-[360px] rounded-3xl p-6 text-center border border-amber-300/35 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl border border-amber-300/45 bg-gradient-to-br from-amber-300/20 to-amber-600/10">
          <svg viewBox="0 0 64 64" className="h-9 w-9" fill="none" aria-hidden="true">
            <defs>
              <linearGradient id="m1About" x1="8" y1="12" x2="56" y2="52" gradientUnits="userSpaceOnUse">
                <stop stopColor="#fef3c7" />
                <stop offset="0.5" stopColor="#f59e0b" />
                <stop offset="1" stopColor="#b45309" />
              </linearGradient>
            </defs>
            <path
              d="M10 47V17h7l9 15 9-15h7v30h-6.5V28.5L26 43.5l-9.5-15V47H10Z"
              fill="url(#m1About)"
            />
            <path d="M46.5 22.5 42 25.5v-5.3l6.2-3.7H54V47h-7.5V22.5Z" fill="url(#m1About)" />
          </svg>
        </div>

        <h2 className="text-xl font-extrabold text-white tracking-tight">{t.aboutTitle}</h2>
        <p className="mt-2 text-xs text-slate-300 leading-relaxed">{t.aboutDesc}</p>
        <div className="mt-3 rounded-xl bg-white/[0.06] border border-white/10 px-3 py-2 text-[11px] font-semibold text-amber-200">
          {t.aboutTagline}
        </div>
        <button
          type="button"
          onClick={handleVersionTap}
          className="mt-3 inline-block rounded-full px-3 py-0.5 text-[10.5px] font-semibold text-slate-400 hover:text-slate-200 transition select-none"
        >
          {t.versionLabel}
        </button>
        <button
          type="button"
          onClick={onClose}
          className="gold-cta mt-3 w-full rounded-2xl py-2.5 text-sm font-extrabold"
        >
          {t.close}
        </button>
      </div>

      {serverModalOpen && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/75 backdrop-blur-md p-4"
          onClick={() => setServerModalOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label={t.serverUrlTitle}
        >
          <div
            className="glass-panel-strong w-full max-w-[360px] rounded-3xl p-5 border border-sky-300/35 shadow-2xl space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-white">{t.serverUrlTitle}</h3>
              <button
                type="button"
                onClick={() => setServerModalOpen(false)}
                aria-label={t.close}
                className="flex h-7 w-7 items-center justify-center rounded-full bg-white/10 text-slate-300 hover:bg-white/20"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-300 mb-1">
                {t.serverUrlLabel}
              </label>
              <input
                type="url"
                value={urlInput}
                onChange={(e) => setUrlInput(e.target.value)}
                placeholder={t.serverUrlPlaceholder}
                className="w-full rounded-xl bg-black/35 border border-white/15 px-3 py-2 text-xs font-semibold text-white placeholder:text-slate-500 focus:outline-none focus:border-sky-300/60"
              />
            </div>
            {urlError && (
              <div className="text-[11px] font-semibold text-rose-300">{urlError}</div>
            )}
            {urlFeedback && (
              <div className="text-[11px] font-semibold text-emerald-300">{urlFeedback}</div>
            )}
            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                onClick={handleResetServerUrl}
                className="rounded-xl border border-white/15 bg-white/10 py-2 text-xs font-bold text-slate-200 hover:bg-white/15"
              >
                {t.serverUrlReset}
              </button>
              <button
                type="button"
                onClick={handleSaveServerUrl}
                className="gold-cta rounded-xl py-2 text-xs font-extrabold"
              >
                {t.serverUrlSave}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export interface RulesChaosModalProps {
  onClose: () => void;
}

export function RulesChaosModal({ onClose }: RulesChaosModalProps) {
  const { t } = useLanguage();
  const [tab, setTab] = useState<'guide' | 'chaos'>('guide');

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={t.rulesModalTitle}
    >
      <div
        className="glass-panel-strong flex flex-col w-full max-w-[440px] max-h-[82dvh] rounded-3xl p-5 border border-white/20 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-2 mb-3 shrink-0">
          <h2 className="text-lg font-extrabold text-white tracking-tight">
            {t.rulesModalTitle}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-slate-300 hover:bg-white/20"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Segmented Tabs */}
        <div className="grid grid-cols-2 gap-1 rounded-xl bg-black/30 p-1 border border-white/10 mb-3 shrink-0">
          <button
            type="button"
            onClick={() => setTab('guide')}
            className={`rounded-lg py-1.5 text-xs font-bold transition ${
              tab === 'guide' ? 'bg-white/18 text-white shadow-sm' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            {t.rulesQuickTab}
          </button>
          <button
            type="button"
            onClick={() => setTab('chaos')}
            className={`rounded-lg py-1.5 text-xs font-bold transition ${
              tab === 'chaos' ? 'bg-white/18 text-white shadow-sm' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            {t.rulesChaosTab}
          </button>
        </div>

        <div className="flex-1 overflow-y-auto thin-scroll pr-1 space-y-3">
          {tab === 'guide' ? (
            <>
              <div className="rounded-2xl bg-amber-400/10 border border-amber-300/25 p-3.5">
                <div className="flex items-center gap-1.5 text-xs font-extrabold text-amber-200 mb-2">
                  <Crown className="h-4 w-4" />
                  <span>{t.rulesWinHeading}</span>
                </div>
                <ul className="space-y-1.5 text-xs text-slate-200">
                  <li>{t.rulesWin1}</li>
                  <li>{t.rulesWin2}</li>
                  <li>{t.rulesWin3}</li>
                  <li>{t.rulesWin4}</li>
                </ul>
              </div>

              <div className="rounded-2xl bg-white/[0.06] border border-white/10 p-3.5">
                <div className="flex items-center gap-1.5 text-xs font-extrabold text-sky-200 mb-2">
                  <Dices className="h-4 w-4" />
                  <span>{t.rulesCoreHeading}</span>
                </div>
                <ul className="space-y-1.5 text-xs text-slate-200">
                  <li>{t.rulesCore1}</li>
                  <li>{t.rulesCore2}</li>
                  <li>{t.rulesCore3}</li>
                </ul>
              </div>
            </>
          ) : (
            <div className="grid grid-cols-1 gap-2">
              {CHAOS_CARDS.map((card) => {
                const copy = t.chaosCards[card.id];
                return (
                  <div
                    key={card.id}
                    className="flex items-start gap-2.5 rounded-xl bg-white/[0.05] border border-white/10 p-2.5"
                  >
                    <span
                      className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg"
                      style={{ backgroundColor: `${card.accentHex}26`, color: card.accentHex }}
                    >
                      {card.category === 'positive' ? (
                        <Shield className="h-3.5 w-3.5" />
                      ) : card.category === 'danger' ? (
                        <Flame className="h-3.5 w-3.5" />
                      ) : (
                        <Zap className="h-3.5 w-3.5" />
                      )}
                    </span>
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-white">{copy.title}</div>
                      <div className="text-[10.5px] text-slate-300 leading-snug">{copy.desc}</div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={onClose}
          className="gold-cta mt-4 w-full rounded-2xl py-2.5 text-sm font-extrabold shrink-0"
        >
          {t.close}
        </button>
      </div>
    </div>
  );
}

export interface MatchSetupModalProps {
  mode: 'bot' | 'local';
  playerCount: number;
  playerNames: string[];
  playerAvatars: string[];
  isBotFlags: boolean[];
  maxRounds: number;
  chaosMode: ChaosDeckMode;
  onChangeCount: (count: number) => void;
  onChangeName: (index: number, name: string) => void;
  onChangeAvatar: (index: number, emoji: string) => void;
  onToggleBot: (index: number) => void;
  onChangeMaxRounds: (rounds: number) => void;
  onChangeChaosMode: (mode: ChaosDeckMode) => void;
  onOpenThemePicker?: () => void;
  onClose: () => void;
  onStart: () => void;
}

export function MatchSetupModal({
  mode,
  playerCount,
  playerNames,
  playerAvatars,
  isBotFlags,
  maxRounds,
  chaosMode,
  onChangeCount,
  onChangeName,
  onChangeAvatar,
  onToggleBot,
  onChangeMaxRounds,
  onChangeChaosMode,
  onOpenThemePicker,
  onClose,
  onStart,
}: MatchSetupModalProps) {
  const { language, t } = useLanguage();
  const { theme } = useTheme();

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-md p-3 sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={mode === 'bot' ? t.setupBotTitle : t.setupLocalTitle}
    >
      <div
        className="glass-panel-strong flex flex-col w-full max-w-[460px] max-h-[90dvh] rounded-[26px] p-4 sm:p-5 border border-amber-300/30 shadow-[0_28px_80px_rgba(0,0,0,0.85)]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-2 mb-3 shrink-0">
          <div>
            <h2 className="flex items-center gap-2 text-lg sm:text-xl font-extrabold text-white tracking-tight">
              {mode === 'bot' ? (
                <Bot className="h-5 w-5 text-amber-300" />
              ) : (
                <Users className="h-5 w-5 text-sky-300" />
              )}
              <span>{mode === 'bot' ? t.setupBotTitle : t.setupLocalTitle}</span>
            </h2>
            <p className="text-[11px] text-slate-300 mt-0.5">{t.setupSubtitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-slate-300 hover:bg-white/20 shrink-0"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable body */}
        <div className="flex-1 overflow-y-auto thin-scroll pr-0.5 space-y-3.5">
          {/* Player Count 2 | 3 | 4 | 5 | 6 */}
          <div>
            <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-bold text-slate-200">
              <Users className="h-3.5 w-3.5 text-amber-300" />
              <span>{t.playersLabel}</span>
            </div>
            <div className="grid grid-cols-5 gap-1.5 rounded-xl bg-black/30 p-1 border border-white/10">
              {[2, 3, 4, 5, 6].map((cnt) => {
                const active = playerCount === cnt;
                return (
                  <button
                    key={cnt}
                    type="button"
                    onClick={() => onChangeCount(cnt)}
                    className={`rounded-lg py-1.5 text-xs font-extrabold transition active:scale-95 ${
                      active
                        ? 'bg-amber-400/25 text-amber-100 border border-amber-300/60 shadow-sm'
                        : 'text-slate-400 hover:text-white hover:bg-white/[0.06]'
                    }`}
                  >
                    {cnt}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Player Slots */}
          <div className="space-y-2">
            {Array.from({ length: playerCount }, (_, idx) => {
              const preset = PLAYER_PRESETS[idx];
              const isBot = mode === 'bot' ? isBotFlags[idx] : false;
              const activeEmoji = playerAvatars[idx] ?? PLAYER_AVATARS[idx % PLAYER_AVATARS.length].emoji;
              const nextAvatar = () => {
                const curIdx = PLAYER_AVATARS.findIndex((a) => a.emoji === activeEmoji);
                const next = PLAYER_AVATARS[(curIdx + 1) % PLAYER_AVATARS.length];
                onChangeAvatar(idx, next.emoji);
              };

              return (
                <div
                  key={idx}
                  className="flex items-center gap-2 rounded-xl bg-white/[0.05] border border-white/10 px-2.5 py-1.5"
                >
                  {/* Color dot + Avatar cycle button */}
                  <button
                    type="button"
                    onClick={nextAvatar}
                    title={PLAYER_AVATARS.find((a) => a.emoji === activeEmoji)?.[language === 'id' ? 'labelId' : 'labelEn']}
                    aria-label={`${t.playerNamePlaceholder} ${idx + 1} avatar`}
                    className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 border-white/85 text-base shadow active:scale-90 transition"
                    style={{
                      background: `radial-gradient(circle at 30% 30%, ${preset.lightColor}, ${preset.color} 78%)`,
                    }}
                  >
                    <span className="leading-none drop-shadow-sm">{activeEmoji}</span>
                  </button>

                  {/* Name input */}
                  <input
                    type="text"
                    maxLength={14}
                    value={playerNames[idx] ?? ''}
                    onChange={(e) => onChangeName(idx, e.target.value)}
                    placeholder={`${t.playerNamePlaceholder} ${idx + 1}`}
                    aria-label={`${t.playerNamePlaceholder} ${idx + 1}`}
                    className="flex-1 min-w-0 bg-transparent text-xs sm:text-sm font-bold text-white placeholder:text-slate-500 focus:outline-none"
                  />

                  {/* Bot/Human toggle in VS Bot mode */}
                  {mode === 'bot' && (
                    <button
                      type="button"
                      onClick={() => onToggleBot(idx)}
                      disabled={idx === 0}
                      className={`shrink-0 inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[10px] font-bold border transition ${
                        isBot
                          ? 'bg-sky-500/20 border-sky-400/45 text-sky-200'
                          : 'bg-amber-400/15 border-amber-300/40 text-amber-200'
                      } ${idx === 0 ? 'opacity-70 cursor-default' : 'hover:brightness-110 active:scale-95'}`}
                    >
                      {isBot ? <Bot className="h-3 w-3" /> : <User className="h-3 w-3" />}
                      <span>{isBot ? t.setupBotTag : t.setupHumanTag}</span>
                    </button>
                  )}
                </div>
              );
            })}
          </div>

          {/* Match Duration Preset */}
          <div>
            <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-bold text-slate-200">
              <Sparkles className="h-3.5 w-3.5 text-sky-300" />
              <span>{t.setupDurationLabel}</span>
            </div>
            <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-black/30 p-1 border border-white/10">
              {[
                { val: 15, label: t.durationFast },
                { val: 25, label: t.durationNormal },
              ].map((opt) => (
                <button
                  key={opt.val}
                  type="button"
                  onClick={() => onChangeMaxRounds(opt.val)}
                  className={`rounded-lg py-2 text-[11px] font-bold transition ${
                    maxRounds === opt.val
                      ? 'bg-white/18 text-white border border-white/25'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Chaos Mode Preset */}
          <div>
            <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-bold text-slate-200">
              <Zap className="h-3.5 w-3.5 text-fuchsia-300" />
              <span>{t.setupChaosLabel}</span>
            </div>
            <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-black/30 p-1 border border-white/10">
              {[
                { val: 'full' as const, label: t.chaosModeFull },
                { val: 'chill' as const, label: t.chaosModeChill },
              ].map((opt) => (
                <button
                  key={opt.val}
                  type="button"
                  onClick={() => onChangeChaosMode(opt.val)}
                  className={`rounded-lg py-2 text-[11px] font-bold transition ${
                    chaosMode === opt.val
                      ? 'bg-fuchsia-500/25 text-fuchsia-100 border border-fuchsia-300/45'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* World Theme Selector Row */}
          {onOpenThemePicker && (
            <div>
              <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-bold text-slate-200">
                <Palette className="h-3.5 w-3.5 text-amber-300" />
                <span>{t.setupThemeLabel}</span>
              </div>
              <button
                type="button"
                data-testid="setup-theme-btn"
                onClick={onOpenThemePicker}
                className="w-full flex items-center justify-between gap-2 rounded-xl bg-white/[0.06] border border-white/12 px-3 py-2 text-left hover:bg-white/[0.11] active:scale-[0.99] transition"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span className="text-base leading-none shrink-0">{theme.emoji}</span>
                  <span className="text-xs font-extrabold text-white truncate">
                    {language === 'id' ? theme.nameId : theme.nameEn}
                  </span>
                  <span className="flex items-center gap-1 shrink-0">
                    {theme.previewSwatches.map((hex) => (
                      <span
                        key={hex}
                        className="h-2 w-2 rounded-full border border-white/70"
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </span>
                </div>
                <span className="rounded-lg bg-amber-400/20 border border-amber-300/45 px-2 py-0.5 text-[10px] font-extrabold text-amber-100 shrink-0">
                  {t.themeBtn}
                </span>
              </button>
            </div>
          )}
        </div>

        {/* Start CTA */}
        <button
          type="button"
          data-start="true"
          onClick={onStart}
          className="gold-cta mt-4 w-full rounded-2xl py-3 text-sm sm:text-base font-extrabold tracking-wide shrink-0"
        >
          {t.setupStartBtn}
        </button>
      </div>
    </div>
  );
}
