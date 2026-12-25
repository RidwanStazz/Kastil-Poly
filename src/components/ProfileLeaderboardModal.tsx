import React, { useEffect, useState } from 'react';
import {
  Award,
  Check,
  Crown,
  Flame,
  LogOut,
  Pencil,
  ShieldCheck,
  Trophy,
  User,
  X,
} from 'lucide-react';
import { PLAYER_AVATARS } from '../data/boardData';
import { useAuth } from '../context/AuthContext';
import { useBackCloser } from '../context/BackHandlerContext';
import { useLanguage } from '../context/LanguageContext';
import { apiClient, type ServiceMode, type UserProfile } from '../services/apiClient';
import { getTycoonTier } from '../utils/rankTier';
import { RankBadge } from './RankBadge';
import { AuthModal } from './AuthModal';

export interface ProfileLeaderboardModalProps {
  initialTab?: 'profile' | 'leaderboard';
  onClose: () => void;
}

function getAvatarEmoji(avatarId: string): string {
  return PLAYER_AVATARS.find((a) => a.id === avatarId)?.emoji ?? '👑';
}

export function ProfileLeaderboardModal({
  initialTab = 'profile',
  onClose,
}: ProfileLeaderboardModalProps) {
  const { language, t } = useLanguage();
  const { user, connectionMode, updateProfile, signOut } = useAuth();
  const [tab, setTab] = useState<'profile' | 'leaderboard'>(initialTab);

  // Edit profile state
  const [editing, setEditing] = useState(false);
  const [editName, setEditName] = useState(user?.display_name ?? '');
  const [editAvatar, setEditAvatar] = useState(user?.avatar_id ?? 'sultan');
  const [saving, setSaving] = useState(false);

  // Leaderboard state
  const [leaderboard, setLeaderboard] = useState<UserProfile[]>([]);
  const [lbMode, setLbMode] = useState<ServiceMode>(connectionMode);
  const [loadingLb, setLoadingLb] = useState(false);

  // Nested Auth / Upgrade modal
  const [authModalMode, setAuthModalMode] = useState<'login' | 'register' | 'upgrade' | null>(null);

  useBackCloser(editing, () => setEditing(false), 'profile-edit-form');
  useBackCloser(Boolean(authModalMode), () => setAuthModalMode(null), 'profile-nested-auth');

  useEffect(() => {
    if (user) {
      setEditName(user.display_name);
      setEditAvatar(user.avatar_id);
    }
  }, [user]);

  useEffect(() => {
    if (tab !== 'leaderboard') return;
    let cancelled = false;
    setLoadingLb(true);
    void apiClient.fetchLeaderboard(user).then((res) => {
      if (cancelled) return;
      setLeaderboard(res.data?.leaderboard ?? []);
      setLbMode(res.mode);
      setLoadingLb(false);
    });
    return () => {
      cancelled = true;
    };
  }, [tab, user]);

  const handleSaveProfile = async () => {
    if (!user) return;
    setSaving(true);
    const res = await updateProfile({
      display_name: editName.trim() || user.display_name,
      avatar_id: editAvatar,
    });
    setSaving(false);
    if (res.ok) setEditing(false);
  };

  const tier = user ? getTycoonTier(user.points) : null;
  const winRate =
    user && user.matches > 0 ? Math.round((user.wins / user.matches) * 100) : 0;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/72 backdrop-blur-md p-3 sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={t.profileModalTitle}
    >
      <div
        className="glass-panel-strong flex flex-col w-full max-w-[470px] max-h-[88dvh] rounded-[26px] p-4 sm:p-5 border border-white/20 shadow-[0_28px_80px_rgba(0,0,0,0.85)]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-2 mb-3 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <h2 className="flex items-center gap-2 text-lg sm:text-xl font-extrabold text-white tracking-tight truncate">
              <Trophy className="h-5 w-5 text-amber-300 shrink-0" />
              <span className="truncate">{t.profileModalTitle}</span>
            </h2>
            <span
              className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold shrink-0 ${
                connectionMode === 'online'
                  ? 'border-emerald-300/45 bg-emerald-500/18 text-emerald-200'
                  : 'border-amber-300/35 bg-amber-400/12 text-amber-100'
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  connectionMode === 'online' ? 'bg-emerald-400' : 'bg-amber-300'
                }`}
              />
              <span>{connectionMode === 'online' ? t.statusOnline : t.statusOffline}</span>
            </span>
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

        {/* 2-Tab iOS Segmented Control */}
        <div className="grid grid-cols-2 gap-1 rounded-xl bg-black/30 p-1 border border-white/10 mb-3 shrink-0">
          <button
            type="button"
            onClick={() => setTab('profile')}
            className={`rounded-lg py-1.5 text-xs font-bold transition flex items-center justify-center gap-1.5 ${
              tab === 'profile'
                ? 'bg-white/18 text-white shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <User className="h-3.5 w-3.5" />
            <span>{t.profileTabMe}</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('leaderboard')}
            className={`rounded-lg py-1.5 text-xs font-bold transition flex items-center justify-center gap-1.5 ${
              tab === 'leaderboard'
                ? 'bg-white/18 text-white shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Crown className="h-3.5 w-3.5" />
            <span>{t.profileTabLeaderboard}</span>
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto thin-scroll pr-0.5 space-y-3">
          {tab === 'profile' ? (
            !user ? (
              <div className="rounded-2xl border border-amber-300/25 bg-gradient-to-br from-amber-400/12 via-white/[0.04] to-sky-400/10 p-5 text-center space-y-3">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-amber-300/40 bg-amber-400/15 text-2xl">
                  👑
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-white">{t.profileLoginPromptTitle}</h3>
                  <p className="mt-1 text-xs text-slate-300 leading-relaxed">
                    {t.profileLoginPromptDesc}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setAuthModalMode('login')}
                  className="gold-cta w-full rounded-2xl py-2.5 text-sm font-extrabold"
                >
                  {t.profileOpenAuthBtn}
                </button>
              </div>
            ) : (
              <>
                {/* Identity Card */}
                <div className="rounded-2xl border border-white/15 bg-white/[0.06] p-3.5 space-y-3">
                  <div className="flex items-start justify-between gap-2.5">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="flex h-13 w-13 shrink-0 items-center justify-center rounded-2xl border-2 border-amber-300/55 bg-gradient-to-br from-amber-400/25 to-indigo-500/20 text-2xl shadow-lg">
                        {getAvatarEmoji(editing ? editAvatar : user.avatar_id)}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-base font-extrabold text-white truncate">
                            {user.display_name}
                          </span>
                          {user.is_guest && (
                            <span className="rounded-md bg-sky-500/20 border border-sky-300/35 px-1.5 py-0.5 text-[9px] font-bold text-sky-200">
                              {t.profileGuestBadge}
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-slate-400 truncate">@{user.username}</div>
                        <div className="mt-1">
                          <RankBadge points={user.points} size="xs" showPoints />
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setEditing((v) => !v)}
                      aria-label={t.profileEditBtn}
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-white/10 text-slate-200 hover:bg-white/20 transition"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  {/* Inline Edit Form */}
                  {editing && (
                    <div className="border-t border-white/10 pt-3 space-y-2.5">
                      <input
                        type="text"
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        maxLength={24}
                        placeholder={t.authDisplayNamePlaceholder}
                        className="w-full rounded-xl bg-black/30 border border-white/15 px-3 py-2 text-xs font-bold text-white focus:outline-none focus:border-amber-300/60"
                      />
                      <div className="grid grid-cols-6 gap-1.5">
                        {PLAYER_AVATARS.map((av) => {
                          const active = editAvatar === av.id;
                          return (
                            <button
                              key={av.id}
                              type="button"
                              onClick={() => setEditAvatar(av.id)}
                              title={language === 'id' ? av.labelId : av.labelEn}
                              className={`flex h-9 items-center justify-center rounded-xl border text-lg transition active:scale-90 ${
                                active
                                  ? 'bg-amber-400/25 border-amber-300/70 shadow'
                                  : 'bg-white/[0.05] border-white/10 hover:bg-white/10'
                              }`}
                            >
                              {av.emoji}
                            </button>
                          );
                        })}
                      </div>
                      <button
                        type="button"
                        onClick={handleSaveProfile}
                        disabled={saving}
                        className="gold-cta w-full rounded-xl py-2 text-xs font-extrabold flex items-center justify-center gap-1.5 disabled:opacity-60"
                      >
                        <Check className="h-3.5 w-3.5" />
                        <span>{t.profileSaveBtn}</span>
                      </button>
                    </div>
                  )}

                  {/* Tier Progress Bar */}
                  {tier && (
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-[10.5px] font-semibold">
                        <span className="text-slate-300">
                          {tier.nextMinPoints
                            ? t.profileNextTierLabel(
                                tier.pointsToNext,
                                language === 'id' ? tier.nextNameId! : tier.nextNameEn!
                              )
                            : t.profileMaxTierLabel}
                        </span>
                        <span className="text-amber-200 font-bold tabular-nums">
                          {user.points}
                          {tier.nextMinPoints ? ` / ${tier.nextMinPoints}` : ''}
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-black/40 border border-white/10">
                        <div
                          className={`h-full rounded-full bg-gradient-to-r ${tier.progressBarClass} transition-all duration-500`}
                          style={{ width: `${tier.progressPercent}%` }}
                        />
                      </div>
                    </div>
                  )}
                </div>

                {/* Guest Upgrade CTA */}
                {user.is_guest && (
                  <button
                    type="button"
                    onClick={() => setAuthModalMode('upgrade')}
                    className="w-full rounded-2xl border border-emerald-300/45 bg-emerald-500/18 hover:bg-emerald-500/26 px-3.5 py-2.5 flex items-center justify-between gap-2 text-left transition active:scale-[0.98]"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <ShieldCheck className="h-4.5 w-4.5 text-emerald-300 shrink-0" />
                      <div className="min-w-0">
                        <div className="text-xs font-extrabold text-emerald-100 truncate">
                          {t.profileUpgradeBtn}
                        </div>
                        <div className="text-[10px] text-emerald-200/80 truncate">
                          {t.profileUpgradeDesc}
                        </div>
                      </div>
                    </div>
                  </button>
                )}

                {/* Stats Grid */}
                <div className="grid grid-cols-2 gap-2">
                  <div className="rounded-xl border border-white/10 bg-white/[0.05] p-3">
                    <div className="text-[10px] font-semibold text-slate-400">
                      {t.profileRatingLabel}
                    </div>
                    <div className="mt-0.5 text-lg font-extrabold text-amber-200 tabular-nums">
                      {user.points}
                    </div>
                  </div>
                  <div className="rounded-xl border border-white/10 bg-white/[0.05] p-3">
                    <div className="text-[10px] font-semibold text-slate-400">
                      {t.profileMatchesLabel}
                    </div>
                    <div className="mt-0.5 text-lg font-extrabold text-white tabular-nums">
                      {user.wins} / {user.matches}
                    </div>
                  </div>
                  <div className="rounded-xl border border-white/10 bg-white/[0.05] p-3">
                    <div className="text-[10px] font-semibold text-slate-400">
                      {t.profileWinRateLabel}
                    </div>
                    <div className="mt-0.5 text-lg font-extrabold text-emerald-300 tabular-nums">
                      {winRate}%
                    </div>
                  </div>
                  <div className="rounded-xl border border-white/10 bg-white/[0.05] p-3">
                    <div className="flex items-center gap-1 text-[10px] font-semibold text-slate-400">
                      <Award className="h-3 w-3 text-sky-300" />
                      <span>{t.profileLandmarksLabel}</span>
                    </div>
                    <div className="mt-0.5 text-lg font-extrabold text-sky-200 tabular-nums">
                      {user.landmarks_built}
                    </div>
                  </div>
                </div>

                <div className="rounded-xl border border-white/10 bg-white/[0.05] px-3 py-2.5 flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-300">
                    <Flame className="h-3.5 w-3.5 text-rose-300" />
                    <span>{t.profileTakeoversLabel}</span>
                  </span>
                  <span className="text-sm font-extrabold text-rose-200 tabular-nums">
                    {user.takeovers_done}
                  </span>
                </div>

                {/* Sign Out */}
                <button
                  type="button"
                  onClick={() => void signOut()}
                  className="w-full rounded-xl border border-rose-400/35 bg-rose-500/12 hover:bg-rose-500/22 py-2.5 text-xs font-bold text-rose-200 flex items-center justify-center gap-1.5 transition active:scale-[0.98]"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span>{t.profileSignOutBtn}</span>
                </button>
              </>
            )
          ) : (
            /* Tab 2: Leaderboard Top 20 */
            <div className="space-y-2">
              {lbMode === 'offline' && (
                <div className="rounded-xl border border-amber-300/25 bg-amber-400/10 px-3 py-1.5 text-[10.5px] font-semibold text-amber-100 text-center">
                  {t.leaderboardOfflineNote}
                </div>
              )}

              {loadingLb ? (
                <div className="py-10 text-center text-xs font-semibold text-slate-400">
                  {t.leaderboardLoading}
                </div>
              ) : leaderboard.length === 0 ? (
                <div className="py-10 text-center text-xs font-semibold text-slate-400">
                  {t.leaderboardEmpty}
                </div>
              ) : (
                leaderboard.map((row, idx) => {
                  const isMe = user?.id === row.id;
                  const rank = idx + 1;
                  const medal =
                    rank === 1 ? '🥇' : rank === 2 ? '🥈' : rank === 3 ? '🥉' : `#${rank}`;
                  return (
                    <div
                      key={row.id}
                      className={`flex items-center justify-between gap-2 rounded-2xl border px-3 py-2 transition ${
                        isMe
                          ? 'border-amber-300/60 bg-amber-400/15 shadow-[0_0_18px_rgba(245,196,81,0.18)]'
                          : 'border-white/10 bg-white/[0.04]'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className={`w-8 text-center text-xs font-extrabold shrink-0 tabular-nums ${
                            rank <= 3 ? 'text-lg leading-none' : 'text-slate-400'
                          }`}
                        >
                          {medal}
                        </span>
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/25 bg-white/10 text-base">
                          {getAvatarEmoji(row.avatar_id)}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-extrabold text-white truncate">
                              {row.display_name}
                            </span>
                            {isMe && (
                              <span className="rounded bg-amber-300/25 border border-amber-300/50 px-1 py-0.5 text-[8.5px] font-extrabold text-amber-100 leading-none">
                                {t.leaderboardYouBadge}
                              </span>
                            )}
                          </div>
                          <div className="mt-0.5 flex items-center gap-1.5">
                            <RankBadge points={row.points} size="xs" />
                            <span className="text-[9.5px] text-slate-400 tabular-nums">
                              {row.wins} {t.leaderboardWinsShort}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <div className="text-sm font-extrabold text-amber-200 tabular-nums leading-none">
                          {row.points}
                        </div>
                        <div className="mt-0.5 text-[9px] font-semibold text-slate-400">
                          {t.profileRatingLabel.split(' ')[0]}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}
        </div>
      </div>

      {authModalMode && (
        <AuthModal initialMode={authModalMode} onClose={() => setAuthModalMode(null)} />
      )}
    </div>
  );
}
