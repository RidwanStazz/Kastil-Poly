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
import { CharacterToken3D } from './CharacterToken3D';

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
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 backdrop-blur-sm p-3 sm:p-4 overflow-y-auto"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={t.aboutTitle}
    >
      <div
        className="arcade-modal flex flex-col w-full max-w-[360px] max-h-[90dvh] rounded-3xl p-5 sm:p-6 text-center overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain thin-scroll pr-0.5">
        <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl border-2 border-amber-700/40 bg-gradient-to-br from-yellow-200 to-amber-400 shadow">
          <svg viewBox="0 0 64 64" className="h-9 w-9" fill="none" aria-hidden="true">
            <path
              d="M10 47V17h7l9 15 9-15h7v30h-6.5V28.5L26 43.5l-9.5-15V47H10Z"
              fill="#7c2d12"
            />
            <path d="M46.5 22.5 42 25.5v-5.3l6.2-3.7H54V47h-7.5V22.5Z" fill="#7c2d12" />
          </svg>
        </div>

        <h2 className="text-xl font-black text-[#43230a] tracking-tight">{t.aboutTitle}</h2>
        <p className="mt-2 text-xs font-bold text-[#6a3f15] leading-relaxed">{t.aboutDesc}</p>
        <div className="arcade-card mt-3 rounded-xl px-3 py-2 text-[11px] font-black text-amber-800">
          {t.aboutTagline}
        </div>
        <button
          type="button"
          onClick={handleVersionTap}
          className="mt-3 inline-block rounded-full px-3 py-0.5 text-[10.5px] font-bold text-[#8a5d2e] hover:text-[#43230a] transition select-none"
        >
          {t.versionLabel}
        </button>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="arcade-btn arcade-btn-gold mt-3 w-full rounded-2xl py-2.5 text-sm font-black shrink-0"
        >
          {t.close}
        </button>
      </div>

      {serverModalOpen && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/65 backdrop-blur-md p-3 sm:p-4 overflow-y-auto"
          onClick={() => setServerModalOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label={t.serverUrlTitle}
        >
          <div
            className="arcade-modal flex flex-col w-full max-w-[360px] max-h-[90dvh] rounded-3xl p-5 overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between shrink-0 mb-3">
              <h3 className="text-base font-black text-[#43230a]">{t.serverUrlTitle}</h3>
              <button
                type="button"
                onClick={() => setServerModalOpen(false)}
                aria-label={t.close}
                className="arcade-btn arcade-btn-cream flex h-7 w-7 items-center justify-center rounded-full"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain thin-scroll space-y-3">
              <div>
                <label className="block text-[11px] font-black text-[#6a3f15] mb-1">
                  {t.serverUrlLabel}
                </label>
                <input
                  type="url"
                  value={urlInput}
                  onChange={(e) => setUrlInput(e.target.value)}
                  placeholder={t.serverUrlPlaceholder}
                  className="w-full rounded-xl bg-white border-2 border-[#d4a65a] px-3 py-2 text-xs font-bold text-[#3b2109] placeholder:text-[#a88255] focus:outline-none focus:border-amber-600"
                />
              </div>
              {urlError && (
                <div className="text-[11px] font-bold text-rose-700">{urlError}</div>
              )}
              {urlFeedback && (
                <div className="text-[11px] font-bold text-emerald-700">{urlFeedback}</div>
              )}
            </div>
            <div className="grid grid-cols-2 gap-2 pt-3 shrink-0">
              <button
                type="button"
                onClick={handleResetServerUrl}
                className="arcade-btn arcade-btn-cream rounded-xl py-2 text-xs font-black"
              >
                {t.serverUrlReset}
              </button>
              <button
                type="button"
                onClick={handleSaveServerUrl}
                className="arcade-btn arcade-btn-gold rounded-xl py-2 text-xs font-black"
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
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 backdrop-blur-sm p-3 sm:p-4 overflow-y-auto"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={t.rulesModalTitle}
    >
      <div
        className="arcade-modal flex flex-col w-full max-w-[440px] max-h-[90dvh] rounded-3xl p-4 sm:p-5 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-2 mb-3 shrink-0">
          <h2 className="text-lg font-black text-[#43230a] tracking-tight">
            {t.rulesModalTitle}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="arcade-btn arcade-btn-cream flex h-8 w-8 items-center justify-center rounded-full"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-1.5 rounded-2xl bg-[#ebd5aa] p-1 border-2 border-[#c8964c] mb-3 shrink-0">
          <button
            type="button"
            onClick={() => setTab('guide')}
            className={`rounded-xl py-1.5 text-xs font-black transition ${
              tab === 'guide' ? 'bg-amber-500 text-white shadow' : 'text-[#6a3f15] hover:text-[#3b2109]'
            }`}
          >
            {t.rulesQuickTab}
          </button>
          <button
            type="button"
            onClick={() => setTab('chaos')}
            className={`rounded-xl py-1.5 text-xs font-black transition ${
              tab === 'chaos' ? 'bg-purple-600 text-white shadow' : 'text-[#6a3f15] hover:text-[#3b2109]'
            }`}
          >
            {t.rulesChaosTab}
          </button>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain thin-scroll pr-1 pb-2 space-y-3">
          {tab === 'guide' ? (
            <>
              <div className="arcade-card h-auto rounded-2xl px-3.5 pt-3.5 pb-4">
                <div className="flex items-center gap-1.5 text-xs font-black text-amber-800 mb-2">
                  <Crown className="h-4 w-4 text-amber-600 shrink-0" />
                  <span>{t.rulesWinHeading}</span>
                </div>
                <ul className="space-y-1.5 text-xs font-bold text-[#4a2b10] leading-snug">
                  <li>{t.rulesWin1}</li>
                  <li>{t.rulesWin2}</li>
                  <li>{t.rulesWin3}</li>
                  <li>{t.rulesWin4}</li>
                </ul>
              </div>

              <div className="arcade-card h-auto rounded-2xl px-3.5 pt-3.5 pb-4">
                <div className="flex items-center gap-1.5 text-xs font-black text-sky-800 mb-2">
                  <Dices className="h-4 w-4 text-sky-600 shrink-0" />
                  <span>{t.rulesCoreHeading}</span>
                </div>
                <ul className="space-y-1.5 text-xs font-bold text-[#4a2b10] leading-snug">
                  <li>{t.rulesCore1}</li>
                  <li>{t.rulesCore2}</li>
                  <li>{t.rulesCore3}</li>
                </ul>
              </div>
            </>
          ) : (
            <div className="grid grid-cols-1 gap-2.5">
              {CHAOS_CARDS.map((card) => {
                const copy = t.chaosCards[card.id];
                return (
                  <div
                    key={card.id}
                    className="arcade-card h-auto flex items-start gap-2.5 rounded-xl px-3 pt-2.5 pb-3"
                  >
                    <span
                      className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border border-black/15 text-white"
                      style={{ backgroundColor: card.accentHex }}
                    >
                      {card.category === 'positive' ? (
                        <Shield className="h-3.5 w-3.5" />
                      ) : card.category === 'danger' ? (
                        <Flame className="h-3.5 w-3.5" />
                      ) : (
                        <Zap className="h-3.5 w-3.5" />
                      )}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-black text-[#3b2109] leading-snug">{copy.title}</div>
                      <div className="mt-0.5 text-[11px] font-bold text-[#6a3f15] leading-snug break-words">{copy.desc}</div>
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
          className="arcade-btn arcade-btn-gold mt-4 w-full rounded-2xl py-2.5 text-sm font-black shrink-0"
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
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 backdrop-blur-sm p-3 sm:p-4 overflow-y-auto"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={mode === 'bot' ? t.setupBotTitle : t.setupLocalTitle}
    >
      <div
        className="arcade-modal flex flex-col w-full max-w-[460px] max-h-[90dvh] rounded-[28px] p-4 sm:p-5 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-2 mb-3 shrink-0">
          <div>
            <h2 className="flex items-center gap-2 text-lg sm:text-xl font-black text-[#43230a] tracking-tight">
              {mode === 'bot' ? (
                <Bot className="h-5 w-5 text-amber-600" />
              ) : (
                <Users className="h-5 w-5 text-sky-600" />
              )}
              <span>{mode === 'bot' ? t.setupBotTitle : t.setupLocalTitle}</span>
            </h2>
            <p className="text-[11px] font-bold text-[#7c4d19] mt-0.5">{t.setupSubtitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="arcade-btn arcade-btn-cream flex h-8 w-8 items-center justify-center rounded-full shrink-0"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain thin-scroll pr-1 pb-2 space-y-3.5">
          {/* Player Count 2 | 3 | 4 | 5 | 6 */}
          <div>
            <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-black text-[#4a2b10]">
              <Users className="h-3.5 w-3.5 text-amber-700" />
              <span>{t.playersLabel}</span>
            </div>
            <div className="grid grid-cols-5 gap-1.5 rounded-2xl bg-[#ebd5aa] p-1 border-2 border-[#c8964c]">
              {[2, 3, 4, 5, 6].map((cnt) => {
                const active = playerCount === cnt;
                return (
                  <button
                    key={cnt}
                    type="button"
                    onClick={() => onChangeCount(cnt)}
                    className={`rounded-xl py-1.5 text-xs font-black transition active:scale-95 ${
                      active
                        ? 'bg-amber-500 text-white shadow'
                        : 'text-[#6a3f15] hover:bg-white/60'
                    }`}
                  >
                    {cnt}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Player Slots with 3D Figurine Previews */}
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
                  className="arcade-card h-auto flex items-center gap-2 rounded-2xl px-2.5 py-2"
                >
                  <button
                    type="button"
                    onClick={nextAvatar}
                    title={PLAYER_AVATARS.find((a) => a.emoji === activeEmoji)?.[language === 'id' ? 'labelId' : 'labelEn']}
                    aria-label={`${t.playerNamePlaceholder} ${idx + 1} avatar`}
                    className="relative flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-white shadow active:scale-90 transition"
                    style={{
                      background: `radial-gradient(circle at 30% 25%, #fffef5, ${preset.lightColor} 45%, ${preset.color} 95%)`,
                    }}
                  >
                    <CharacterToken3D avatar={activeEmoji} playerColor={preset.color} size="xs" portraitOnly showPedestal={false} />
                  </button>

                  <input
                    type="text"
                    maxLength={14}
                    value={playerNames[idx] ?? ''}
                    onChange={(e) => onChangeName(idx, e.target.value)}
                    placeholder={`${t.playerNamePlaceholder} ${idx + 1}`}
                    aria-label={`${t.playerNamePlaceholder} ${idx + 1}`}
                    className="flex-1 min-w-0 bg-transparent text-xs sm:text-sm font-black text-[#3b2109] placeholder:text-[#a88255] focus:outline-none"
                  />

                  {mode === 'bot' && (
                    <button
                      type="button"
                      onClick={() => onToggleBot(idx)}
                      disabled={idx === 0}
                      className={`shrink-0 inline-flex items-center gap-1 rounded-xl px-2 py-1 text-[10px] font-black border-2 transition ${
                        isBot
                          ? 'bg-sky-500 border-sky-800/40 text-white'
                          : 'bg-amber-400 border-amber-800/40 text-amber-950'
                      } ${idx === 0 ? 'opacity-75 cursor-default' : 'hover:brightness-105 active:scale-95'}`}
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
            <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-black text-[#4a2b10]">
              <Sparkles className="h-3.5 w-3.5 text-sky-600" />
              <span>{t.setupDurationLabel}</span>
            </div>
            <div className="grid grid-cols-2 gap-1.5 rounded-2xl bg-[#ebd5aa] p-1 border-2 border-[#c8964c]">
              {[
                { val: 15, label: t.durationFast },
                { val: 25, label: t.durationNormal },
              ].map((opt) => (
                <button
                  key={opt.val}
                  type="button"
                  onClick={() => onChangeMaxRounds(opt.val)}
                  className={`rounded-xl py-2 text-[11px] font-black transition ${
                    maxRounds === opt.val
                      ? 'bg-sky-500 text-white shadow'
                      : 'text-[#6a3f15] hover:bg-white/60'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Chaos Mode Preset */}
          <div>
            <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-black text-[#4a2b10]">
              <Zap className="h-3.5 w-3.5 text-purple-600" />
              <span>{t.setupChaosLabel}</span>
            </div>
            <div className="grid grid-cols-2 gap-1.5 rounded-2xl bg-[#ebd5aa] p-1 border-2 border-[#c8964c]">
              {[
                { val: 'full' as const, label: t.chaosModeFull },
                { val: 'chill' as const, label: t.chaosModeChill },
              ].map((opt) => (
                <button
                  key={opt.val}
                  type="button"
                  onClick={() => onChangeChaosMode(opt.val)}
                  className={`rounded-xl py-2 text-[11px] font-black transition ${
                    chaosMode === opt.val
                      ? 'bg-purple-600 text-white shadow'
                      : 'text-[#6a3f15] hover:bg-white/60'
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
              <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-black text-[#4a2b10]">
                <Palette className="h-3.5 w-3.5 text-amber-700" />
                <span>{t.setupThemeLabel}</span>
              </div>
              <button
                type="button"
                data-testid="setup-theme-btn"
                onClick={onOpenThemePicker}
                className="arcade-card h-auto w-full flex items-center justify-between gap-2 rounded-2xl px-3.5 py-2.5 text-left hover:brightness-105 active:scale-[0.99] transition"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span className="text-base leading-none shrink-0">{theme.emoji}</span>
                  <span className="text-xs font-black text-[#3b2109] truncate">
                    {language === 'id' ? theme.nameId : theme.nameEn}
                  </span>
                  <span className="flex items-center gap-1 shrink-0">
                    {theme.previewSwatches.map((hex) => (
                      <span
                        key={hex}
                        className="h-2.5 w-2.5 rounded-full border border-white shadow-sm"
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </span>
                </div>
                <span className="rounded-lg bg-amber-400 border border-amber-700/40 px-2 py-0.5 text-[10px] font-black text-amber-950 shrink-0">
                  {t.themeBtn}
                </span>
              </button>
            </div>
          )}
        </div>

        <button
          type="button"
          data-start="true"
          onClick={onStart}
          className="arcade-btn arcade-btn-gold mt-4 w-full rounded-2xl py-3 text-sm sm:text-base font-black tracking-wide shrink-0"
        >
          {t.setupStartBtn}
        </button>
      </div>
    </div>
  );
}
