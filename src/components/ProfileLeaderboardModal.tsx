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
import { CharacterToken3D } from './CharacterToken3D';

export interface ProfileLeaderboardModalProps {
  initialTab?: 'profile' | 'leaderboard';
  onClose: () => void;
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
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-3 sm:p-4 overflow-y-auto"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={t.profileModalTitle}
    >
      <div
        className="arcade-modal flex flex-col w-full max-w-[475px] max-h-[90dvh] rounded-[28px] p-4 sm:p-5 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-2 mb-3 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <h2 className="flex items-center gap-2 text-lg sm:text-xl font-black text-[#3b2109] tracking-tight truncate">
              <Trophy className="h-5 w-5 text-amber-600 shrink-0" />
              <span className="truncate">{t.profileModalTitle}</span>
            </h2>
            <span
              className={`inline-flex items-center gap-1 rounded-full border-2 px-2 py-0.5 text-[10px] font-black shrink-0 ${
                connectionMode === 'online'
                  ? 'border-emerald-500 bg-emerald-100 text-emerald-900'
                  : 'border-amber-500 bg-amber-100 text-amber-900'
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  connectionMode === 'online' ? 'bg-emerald-600' : 'bg-amber-600'
                }`}
              />
              <span>{connectionMode === 'online' ? t.statusOnline : t.statusOffline}</span>
            </span>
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

        {/* 2-Tab Segmented Control */}
        <div className="grid grid-cols-2 gap-1.5 rounded-2xl bg-amber-100/90 p-1 border-2 border-amber-300/80 mb-3 shrink-0">
          <button
            type="button"
            onClick={() => setTab('profile')}
            className={`rounded-xl py-1.5 text-xs font-black transition flex items-center justify-center gap-1.5 ${
              tab === 'profile'
                ? 'bg-white text-[#3b2109] shadow-sm border border-amber-300'
                : 'text-[#8a5b2c] hover:text-[#3b2109]'
            }`}
          >
            <User className="h-3.5 w-3.5" />
            <span>{t.profileTabMe}</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('leaderboard')}
            className={`rounded-xl py-1.5 text-xs font-black transition flex items-center justify-center gap-1.5 ${
              tab === 'leaderboard'
                ? 'bg-white text-[#3b2109] shadow-sm border border-amber-300'
                : 'text-[#8a5b2c] hover:text-[#3b2109]'
            }`}
          >
            <Crown className="h-3.5 w-3.5" />
            <span>{t.profileTabLeaderboard}</span>
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain thin-scroll pr-1 pb-2 space-y-3">
          {tab === 'profile' ? (
            !user ? (
              <div className="arcade-card rounded-2xl p-5 text-center space-y-3">
                <div className="mx-auto flex items-center justify-center">
                  <CharacterToken3D avatar="sultan" size="lg" showPedestal celebrate />
                </div>
                <div>
                  <h3 className="text-base font-black text-[#3b2109]">{t.profileLoginPromptTitle}</h3>
                  <p className="mt-1 text-xs font-bold text-[#6a3f15] leading-relaxed">
                    {t.profileLoginPromptDesc}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setAuthModalMode('login')}
                  className="arcade-btn arcade-btn-gold w-full rounded-2xl py-2.5 text-sm font-black"
                >
                  {t.profileOpenAuthBtn}
                </button>
              </div>
            ) : (
              <>
                {/* Identity Card */}
                <div className="arcade-card rounded-2xl p-3.5 space-y-3">
                  <div className="flex items-start justify-between gap-2.5">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border-2 border-amber-500 bg-gradient-to-br from-sky-200 via-white to-amber-100 shadow overflow-hidden">
                        <CharacterToken3D
                          avatar={editing ? editAvatar : user.avatar_id}
                          size="md"
                          portraitOnly
                        />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-base font-black text-[#3b2109] truncate">
                            {user.display_name}
                          </span>
                          {user.is_guest && (
                            <span className="rounded-md bg-sky-100 border border-sky-400 px-1.5 py-0.5 text-[9px] font-black text-sky-900">
                              {t.profileGuestBadge}
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] font-bold text-[#8a5b2c] truncate">@{user.username}</div>
                        <div className="mt-1">
                          <RankBadge points={user.points} size="xs" showPoints />
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setEditing((v) => !v)}
                      aria-label={t.profileEditBtn}
                      className="arcade-btn arcade-btn-cream flex h-8 w-8 shrink-0 items-center justify-center rounded-xl"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  {/* Inline Edit Form */}
                  {editing && (
                    <div className="border-t-2 border-amber-200 pt-3 space-y-2.5">
                      <input
                        type="text"
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        maxLength={24}
                        placeholder={t.authDisplayNamePlaceholder}
                        className="w-full rounded-xl bg-white border-2 border-amber-300 px-3 py-2 text-xs font-black text-[#3b2109] focus:outline-none focus:border-amber-600"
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
                              className={`flex h-10 items-center justify-center rounded-xl border-2 transition active:scale-90 overflow-hidden ${
                                active
                                  ? 'bg-amber-200 border-amber-600 shadow'
                                  : 'bg-white border-amber-200 hover:bg-amber-50'
                              }`}
                            >
                              <CharacterToken3D avatar={av.id} size="xs" portraitOnly />
                            </button>
                          );
                        })}
                      </div>
                      <button
                        type="button"
                        onClick={handleSaveProfile}
                        disabled={saving}
                        className="arcade-btn arcade-btn-gold w-full rounded-xl py-2 text-xs font-black flex items-center justify-center gap-1.5 disabled:opacity-55"
                      >
                        <Check className="h-3.5 w-3.5" />
                        <span>{t.profileSaveBtn}</span>
                      </button>
                    </div>
                  )}

                  {/* Tier Progress Bar */}
                  {tier && (
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-[10.5px] font-black">
                        <span className="text-[#6a3f15]">
                          {tier.nextMinPoints
                            ? t.profileNextTierLabel(
                                tier.pointsToNext,
                                language === 'id' ? tier.nextNameId! : tier.nextNameEn!
                              )
                            : t.profileMaxTierLabel}
                        </span>
                        <span className="text-amber-800 font-black tabular-nums">
                          {user.points}
                          {tier.nextMinPoints ? ` / ${tier.nextMinPoints}` : ''}
                        </span>
                      </div>
                      <div className="h-2.5 w-full overflow-hidden rounded-full bg-amber-200/80 border border-amber-400/70">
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
                    className="arcade-btn arcade-btn-emerald w-full rounded-2xl px-3.5 py-2.5 flex items-center justify-between gap-2 text-left"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <ShieldCheck className="h-5 w-5 shrink-0" />
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-black leading-snug">{t.profileUpgradeBtn}</div>
                        <div className="text-[10.5px] font-bold opacity-95 leading-snug">
                          {t.profileUpgradeDesc}
                        </div>
                      </div>
                    </div>
                  </button>
                )}

                {/* Stats Grid */}
                <div className="grid grid-cols-2 gap-2">
                  <div className="arcade-card h-auto rounded-xl px-3 pt-3 pb-3.5">
                    <div className="text-[10px] font-black text-[#8a5b2c] leading-snug">
                      {t.profileRatingLabel}
                    </div>
                    <div className="mt-0.5 text-lg font-black text-amber-800 tabular-nums leading-tight">
                      {user.points}
                    </div>
                  </div>
                  <div className="arcade-card h-auto rounded-xl px-3 pt-3 pb-3.5">
                    <div className="text-[10px] font-black text-[#8a5b2c] leading-snug">
                      {t.profileMatchesLabel}
                    </div>
                    <div className="mt-0.5 text-lg font-black text-[#3b2109] tabular-nums leading-tight">
                      {user.wins} / {user.matches}
                    </div>
                  </div>
                  <div className="arcade-card h-auto rounded-xl px-3 pt-3 pb-3.5">
                    <div className="text-[10px] font-black text-[#8a5b2c] leading-snug">
                      {t.profileWinRateLabel}
                    </div>
                    <div className="mt-0.5 text-lg font-black text-emerald-700 tabular-nums leading-tight">
                      {winRate}%
                    </div>
                  </div>
                  <div className="arcade-card h-auto rounded-xl px-3 pt-3 pb-3.5">
                    <div className="flex items-center gap-1 text-[10px] font-black text-[#8a5b2c] leading-snug">
                      <Award className="h-3 w-3 text-sky-600 shrink-0" />
                      <span>{t.profileLandmarksLabel}</span>
                    </div>
                    <div className="mt-0.5 text-lg font-black text-sky-700 tabular-nums leading-tight">
                      {user.landmarks_built}
                    </div>
                  </div>
                </div>

                <div className="arcade-card rounded-xl px-3 py-2.5 flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-xs font-black text-[#5a3514]">
                    <Flame className="h-3.5 w-3.5 text-rose-600" />
                    <span>{t.profileTakeoversLabel}</span>
                  </span>
                  <span className="text-sm font-black text-rose-700 tabular-nums">
                    {user.takeovers_done}
                  </span>
                </div>

                {/* Sign Out */}
                <button
                  type="button"
                  onClick={() => void signOut()}
                  className="arcade-btn arcade-btn-coral w-full rounded-xl py-2.5 text-xs font-black flex items-center justify-center gap-1.5"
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
                <div className="rounded-xl border-2 border-amber-400 bg-amber-100 px-3 py-1.5 text-[10.5px] font-black text-amber-900 text-center">
                  {t.leaderboardOfflineNote}
                </div>
              )}

              {loadingLb ? (
                <div className="py-10 text-center text-xs font-black text-[#8a5b2c]">
                  {t.leaderboardLoading}
                </div>
              ) : leaderboard.length === 0 ? (
                <div className="py-10 text-center text-xs font-black text-[#8a5b2c]">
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
                      className={`flex items-center justify-between gap-2 rounded-2xl border-2 px-3 py-2 transition ${
                        isMe
                          ? 'border-amber-500 bg-gradient-to-r from-amber-100 via-yellow-50 to-amber-100 shadow-sm'
                          : 'arcade-card'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className={`w-8 text-center text-xs font-black shrink-0 tabular-nums ${
                            rank <= 3 ? 'text-lg leading-none' : 'text-[#8a5b2c]'
                          }`}
                        >
                          {medal}
                        </span>
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 border-amber-400 bg-gradient-to-br from-sky-100 to-amber-50 shadow-sm overflow-hidden">
                          <CharacterToken3D avatar={row.avatar_id} size="xs" portraitOnly />
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-black text-[#3b2109] truncate">
                              {row.display_name}
                            </span>
                            {isMe && (
                              <span className="rounded bg-amber-300 border border-amber-600 px-1 py-0.5 text-[8.5px] font-black text-[#3b2109] leading-none">
                                {t.leaderboardYouBadge}
                              </span>
                            )}
                          </div>
                          <div className="mt-0.5 flex items-center gap-1.5">
                            <RankBadge points={row.points} size="xs" />
                            <span className="text-[9.5px] font-bold text-[#7c4d1e] tabular-nums">
                              {row.wins} {t.leaderboardWinsShort}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <div className="text-sm font-black text-amber-800 tabular-nums leading-none">
                          {row.points}
                        </div>
                        <div className="mt-0.5 text-[9px] font-bold text-[#8a5b2c]">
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
