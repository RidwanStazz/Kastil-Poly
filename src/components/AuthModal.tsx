import React, { useState } from 'react';
import { LogIn, ShieldCheck, Sparkles, UserPlus, X } from 'lucide-react';
import { PLAYER_AVATARS } from '../data/boardData';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { CharacterToken3D } from './CharacterToken3D';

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
      className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-3 sm:p-4 overflow-y-auto"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={isUpgradeMode ? t.profileUpgradeTitle : t.authTitle}
    >
      <div
        className="arcade-modal flex flex-col w-full max-w-[430px] max-h-[90dvh] rounded-[28px] p-4 sm:p-5 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-2 mb-3 shrink-0">
          <div>
            <h2 className="flex items-center gap-2 text-lg sm:text-xl font-black text-[#3b2109] tracking-tight">
              {isUpgradeMode ? (
                <ShieldCheck className="h-5 w-5 text-emerald-600" />
              ) : (
                <Sparkles className="h-5 w-5 text-amber-600" />
              )}
              <span>{isUpgradeMode ? t.profileUpgradeTitle : t.authTitle}</span>
            </h2>
            <p className="text-[11px] font-bold text-[#7c4d1e] mt-0.5">
              {isUpgradeMode ? t.profileUpgradeDesc : t.authSubtitle}
            </p>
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

        {/* Mode Tabs (hidden in Upgrade mode) */}
        {!isUpgradeMode && (
          <div className="grid grid-cols-2 gap-1.5 rounded-2xl bg-amber-100/90 p-1 border-2 border-amber-300/80 mb-3 shrink-0">
            <button
              type="button"
              onClick={() => {
                setTab('login');
                setError(null);
              }}
              className={`rounded-xl py-1.5 text-xs font-black transition flex items-center justify-center gap-1.5 ${
                tab === 'login'
                  ? 'bg-white text-[#3b2109] shadow-sm border border-amber-300'
                  : 'text-[#8a5b2c] hover:text-[#3b2109]'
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
              className={`rounded-xl py-1.5 text-xs font-black transition flex items-center justify-center gap-1.5 ${
                tab === 'register'
                  ? 'bg-white text-[#3b2109] shadow-sm border border-amber-300'
                  : 'text-[#8a5b2c] hover:text-[#3b2109]'
              }`}
            >
              <UserPlus className="h-3.5 w-3.5" />
              <span>{t.authTabRegister}</span>
            </button>
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex-1 min-h-0 overflow-y-auto overscroll-contain thin-scroll pr-0.5 space-y-3">
          {/* Username */}
          <div>
            <label className="block text-[11px] font-black text-[#5a3514] mb-1">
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
              className="w-full rounded-xl bg-white border-2 border-amber-300 px-3 py-2 text-xs sm:text-sm font-bold text-[#3b2109] placeholder:text-[#b08659] focus:outline-none focus:border-amber-600"
            />
          </div>

          {/* Display Name (register / upgrade) */}
          {(tab === 'register' || isUpgradeMode) && (
            <div>
              <label className="block text-[11px] font-black text-[#5a3514] mb-1">
                {t.authDisplayNameLabel}
              </label>
              <input
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder={t.authDisplayNamePlaceholder}
                maxLength={24}
                className="w-full rounded-xl bg-white border-2 border-amber-300 px-3 py-2 text-xs sm:text-sm font-bold text-[#3b2109] placeholder:text-[#b08659] focus:outline-none focus:border-amber-600"
              />
            </div>
          )}

          {/* Password */}
          <div>
            <label className="block text-[11px] font-black text-[#5a3514] mb-1">
              {t.authPasswordLabel}
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={t.authPasswordPlaceholder}
              maxLength={64}
              className="w-full rounded-xl bg-white border-2 border-amber-300 px-3 py-2 text-xs sm:text-sm font-bold text-[#3b2109] placeholder:text-[#b08659] focus:outline-none focus:border-amber-600"
            />
          </div>

          {/* Avatar Picker (register / upgrade) */}
          {(tab === 'register' || isUpgradeMode) && (
            <div>
              <div className="text-[11px] font-black text-[#5a3514] mb-1.5">{t.authAvatarLabel}</div>
              <div className="grid grid-cols-3 gap-1.5">
                {PLAYER_AVATARS.map((av) => {
                  const active = avatarId === av.id;
                  return (
                    <button
                      key={av.id}
                      type="button"
                      onClick={() => setAvatarId(av.id)}
                      className={`flex items-center gap-1.5 rounded-xl border-2 px-2 py-1.5 text-left transition active:scale-95 ${
                        active
                          ? 'bg-amber-200 border-amber-600 text-[#3b2109] shadow-sm'
                          : 'bg-white border-amber-200 text-[#6a3f15] hover:bg-amber-50'
                      }`}
                    >
                      <CharacterToken3D avatar={av.id} size="xs" portraitOnly className="shrink-0" />
                      <span className="text-[10.5px] font-black truncate">
                        {language === 'id' ? av.labelId : av.labelEn}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {error && (
            <div className="rounded-xl border-2 border-rose-400 bg-rose-100 px-3 py-2 text-[11px] font-black text-rose-800">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="arcade-btn arcade-btn-gold w-full rounded-2xl py-2.5 text-sm font-black disabled:opacity-55"
          >
            {isUpgradeMode
              ? t.profileUpgradeBtn
              : tab === 'register'
                ? t.authSubmitRegister
                : t.authSubmitLogin}
          </button>

          {!isUpgradeMode && (
            <>
              <div className="flex items-center gap-2 text-[10.5px] font-bold text-[#9a6a32] pt-0.5">
                <div className="h-px flex-1 bg-amber-300" />
                <span>{t.authOrLabel}</span>
                <div className="h-px flex-1 bg-amber-300" />
              </div>

              <button
                type="button"
                onClick={handleGuest}
                disabled={submitting}
                className="arcade-btn arcade-btn-sky w-full rounded-2xl py-2.5 text-xs sm:text-sm font-black disabled:opacity-55"
              >
                {t.authGuestBtn}
              </button>
              <p className="text-center text-[10px] font-bold text-[#8a5b2c]">{t.authGuestHint}</p>
            </>
          )}
        </form>
      </div>
    </div>
  );
}
