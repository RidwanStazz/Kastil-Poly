import React, { useState } from 'react';
import { LogIn, ShieldCheck, Sparkles, UserPlus, X } from 'lucide-react';
import { PLAYER_AVATARS } from '../data/boardData';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';

export interface AuthModalProps {
  initialMode?: 'login' | 'register' | 'upgrade';
  onClose: () => void;
  onSuccess?: () => void;
}

export function AuthModal({ initialMode = 'login', onClose, onSuccess }: AuthModalProps) {
  const { language, t } = useLanguage();
  const { user, login, register, playAsGuest, upgradeGuest } = useAuth();
  const isUpgradeMode = initialMode === 'upgrade' && Boolean(user?.is_guest);

  const [tab, setTab] = useState<'login' | 'register'>(
    initialMode === 'register' || isUpgradeMode ? 'register' : 'login'
  );
  const [username, setUsername] = useState('');
  const [displayName, setDisplayName] = useState(isUpgradeMode ? user?.display_name ?? '' : '');
  const [password, setPassword] = useState('');
  const [avatarId, setAvatarId] = useState(user?.avatar_id || 'sultan');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const cleanUser = username.trim().toLowerCase();

    if (!/^[a-z0-9_]{3,20}$/.test(cleanUser)) {
      setError(t.authErrUsername);
      return;
    }
    if (password.length < 4) {
      setError(t.authErrPassword);
      return;
    }

    setSubmitting(true);
    try {
      let res;
      if (isUpgradeMode) {
        res = await upgradeGuest({
          username: cleanUser,
          display_name: displayName.trim() || cleanUser,
          password,
          avatar_id: avatarId,
        });
      } else if (tab === 'register') {
        res = await register({
          username: cleanUser,
          display_name: displayName.trim() || cleanUser,
          password,
          avatar_id: avatarId,
        });
      } else {
        res = await login(cleanUser, password);
      }

      if (res.ok) {
        onSuccess?.();
        onClose();
      } else {
        setError(res.error ?? t.authErrGeneric);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleGuest = async () => {
    setError(null);
    setSubmitting(true);
    try {
      const res = await playAsGuest(avatarId);
      if (res.ok) {
        onSuccess?.();
        onClose();
      } else {
        setError(res.error ?? t.authErrGeneric);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/72 backdrop-blur-md p-3 sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={isUpgradeMode ? t.profileUpgradeTitle : t.authTitle}
    >
      <div
        className="glass-panel-strong flex flex-col w-full max-w-[430px] max-h-[90dvh] rounded-[26px] p-5 border border-amber-300/35 shadow-[0_28px_80px_rgba(0,0,0,0.85)]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-2 mb-3 shrink-0">
          <div>
            <h2 className="flex items-center gap-2 text-lg sm:text-xl font-extrabold text-white tracking-tight">
              {isUpgradeMode ? (
                <ShieldCheck className="h-5 w-5 text-emerald-300" />
              ) : (
                <Sparkles className="h-5 w-5 text-amber-300" />
              )}
              <span>{isUpgradeMode ? t.profileUpgradeTitle : t.authTitle}</span>
            </h2>
            <p className="text-[11px] text-slate-300 mt-0.5">
              {isUpgradeMode ? t.profileUpgradeDesc : t.authSubtitle}
            </p>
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

        {/* Mode Tabs (hidden in Upgrade mode) */}
        {!isUpgradeMode && (
          <div className="grid grid-cols-2 gap-1 rounded-xl bg-black/30 p-1 border border-white/10 mb-3 shrink-0">
            <button
              type="button"
              onClick={() => {
                setTab('login');
                setError(null);
              }}
              className={`rounded-lg py-1.5 text-xs font-bold transition flex items-center justify-center gap-1.5 ${
                tab === 'login'
                  ? 'bg-white/18 text-white shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <LogIn className="h-3.5 w-3.5" />
              <span>{t.authTabLogin}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setTab('register');
                setError(null);
              }}
              className={`rounded-lg py-1.5 text-xs font-bold transition flex items-center justify-center gap-1.5 ${
                tab === 'register'
                  ? 'bg-white/18 text-white shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <UserPlus className="h-3.5 w-3.5" />
              <span>{t.authTabRegister}</span>
            </button>
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto thin-scroll pr-0.5 space-y-3">
          {/* Username */}
          <div>
            <label className="block text-[11px] font-bold text-slate-200 mb-1">
              {t.authUsernameLabel}
            </label>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder={t.authUsernamePlaceholder}
              autoCapitalize="none"
              autoCorrect="off"
              maxLength={20}
              className="w-full rounded-xl bg-white/[0.07] border border-white/15 px-3 py-2 text-xs sm:text-sm font-semibold text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-300/60"
            />
          </div>

          {/* Display Name (register / upgrade) */}
          {(tab === 'register' || isUpgradeMode) && (
            <div>
              <label className="block text-[11px] font-bold text-slate-200 mb-1">
                {t.authDisplayNameLabel}
              </label>
              <input
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder={t.authDisplayNamePlaceholder}
                maxLength={24}
                className="w-full rounded-xl bg-white/[0.07] border border-white/15 px-3 py-2 text-xs sm:text-sm font-semibold text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-300/60"
              />
            </div>
          )}

          {/* Password */}
          <div>
            <label className="block text-[11px] font-bold text-slate-200 mb-1">
              {t.authPasswordLabel}
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={t.authPasswordPlaceholder}
              maxLength={64}
              className="w-full rounded-xl bg-white/[0.07] border border-white/15 px-3 py-2 text-xs sm:text-sm font-semibold text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-300/60"
            />
          </div>

          {/* Avatar Picker (register / upgrade) */}
          {(tab === 'register' || isUpgradeMode) && (
            <div>
              <div className="text-[11px] font-bold text-slate-200 mb-1.5">{t.authAvatarLabel}</div>
              <div className="grid grid-cols-3 gap-1.5">
                {PLAYER_AVATARS.map((av) => {
                  const active = avatarId === av.id;
                  return (
                    <button
                      key={av.id}
                      type="button"
                      onClick={() => setAvatarId(av.id)}
                      className={`flex items-center gap-1.5 rounded-xl border px-2 py-1.5 text-left transition active:scale-95 ${
                        active
                          ? 'bg-amber-400/22 border-amber-300/65 text-amber-100 shadow-sm'
                          : 'bg-white/[0.05] border-white/10 text-slate-300 hover:bg-white/[0.1]'
                      }`}
                    >
                      <span className="text-base leading-none">{av.emoji}</span>
                      <span className="text-[10.5px] font-bold truncate">
                        {language === 'id' ? av.labelId : av.labelEn}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {error && (
            <div className="rounded-xl border border-rose-400/40 bg-rose-500/15 px-3 py-2 text-[11px] font-semibold text-rose-200">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="gold-cta w-full rounded-2xl py-2.5 text-sm font-extrabold disabled:opacity-60"
          >
            {isUpgradeMode
              ? t.profileUpgradeBtn
              : tab === 'register'
                ? t.authSubmitRegister
                : t.authSubmitLogin}
          </button>

          {!isUpgradeMode && (
            <>
              <div className="flex items-center gap-2 text-[10.5px] text-slate-400 pt-0.5">
                <div className="h-px flex-1 bg-white/10" />
                <span>{t.authOrLabel}</span>
                <div className="h-px flex-1 bg-white/10" />
              </div>

              <button
                type="button"
                onClick={handleGuest}
                disabled={submitting}
                className="w-full rounded-2xl border border-sky-300/40 bg-sky-500/15 hover:bg-sky-500/25 py-2.5 text-xs sm:text-sm font-bold text-sky-100 transition active:scale-[0.98] disabled:opacity-60"
              >
                {t.authGuestBtn}
              </button>
              <p className="text-center text-[10px] text-slate-400">{t.authGuestHint}</p>
            </>
          )}
        </form>
      </div>
    </div>
  );
}
