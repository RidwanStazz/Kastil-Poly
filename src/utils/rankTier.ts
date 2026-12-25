export type TycoonTierId =
  | 'rookie'
  | 'merchant'
  | 'broker'
  | 'mogul'
  | 'tycoon'
  | 'grand_sultan';

export interface TycoonTierInfo {
  id: TycoonTierId;
  nameId: string;
  nameEn: string;
  minPoints: number;
  maxPoints: number | null;
  colorHex: string;
  accentHex: string;
  badgeBgClass: string;
  badgeBorderClass: string;
  badgeTextClass: string;
  progressBarClass: string;
  iconEmoji: string;
  progressPercent: number;
  pointsToNext: number;
  nextMinPoints: number | null;
  nextNameId: string | null;
  nextNameEn: string | null;
}

export const INITIAL_TYCOON_POINTS = 1000;
export const MIN_TYCOON_POINTS = 500;

interface TierDef {
  id: TycoonTierId;
  nameId: string;
  nameEn: string;
  minPoints: number;
  maxPoints: number | null;
  colorHex: string;
  accentHex: string;
  badgeBgClass: string;
  badgeBorderClass: string;
  badgeTextClass: string;
  progressBarClass: string;
  iconEmoji: string;
}

const TIER_DEFS: TierDef[] = [
  {
    id: 'rookie',
    nameId: 'Perintis',
    nameEn: 'Rookie',
    minPoints: 0,
    maxPoints: 1099,
    colorHex: '#cd7f32',
    accentHex: '#f59e0b',
    badgeBgClass: 'bg-amber-100',
    badgeBorderClass: 'border-amber-500/65',
    badgeTextClass: 'text-amber-900',
    progressBarClass: 'from-amber-600 via-amber-500 to-yellow-400',
    iconEmoji: '🥉',
  },
  {
    id: 'merchant',
    nameId: 'Pedagang',
    nameEn: 'Merchant',
    minPoints: 1100,
    maxPoints: 1299,
    colorHex: '#94a3b8',
    accentHex: '#cbd5e1',
    badgeBgClass: 'bg-slate-100',
    badgeBorderClass: 'border-slate-400/75',
    badgeTextClass: 'text-slate-800',
    progressBarClass: 'from-slate-500 via-slate-400 to-slate-300',
    iconEmoji: '🥈',
  },
  {
    id: 'broker',
    nameId: 'Juragan',
    nameEn: 'Broker',
    minPoints: 1300,
    maxPoints: 1499,
    colorHex: '#10b981',
    accentHex: '#34d399',
    badgeBgClass: 'bg-emerald-100',
    badgeBorderClass: 'border-emerald-500/65',
    badgeTextClass: 'text-emerald-900',
    progressBarClass: 'from-emerald-600 via-emerald-500 to-teal-400',
    iconEmoji: '💚',
  },
  {
    id: 'mogul',
    nameId: 'Konglomerat',
    nameEn: 'Mogul',
    minPoints: 1500,
    maxPoints: 1699,
    colorHex: '#2563eb',
    accentHex: '#60a5fa',
    badgeBgClass: 'bg-sky-100',
    badgeBorderClass: 'border-sky-500/65',
    badgeTextClass: 'text-sky-900',
    progressBarClass: 'from-blue-600 via-sky-500 to-cyan-400',
    iconEmoji: '💎',
  },
  {
    id: 'tycoon',
    nameId: 'Taipan',
    nameEn: 'Tycoon',
    minPoints: 1700,
    maxPoints: 1999,
    colorHex: '#9333ea',
    accentHex: '#c084fc',
    badgeBgClass: 'bg-purple-100',
    badgeBorderClass: 'border-purple-500/65',
    badgeTextClass: 'text-purple-900',
    progressBarClass: 'from-purple-600 via-fuchsia-500 to-pink-400',
    iconEmoji: '🔮',
  },
  {
    id: 'grand_sultan',
    nameId: 'Sultan Agung',
    nameEn: 'Grand Sultan',
    minPoints: 2000,
    maxPoints: null,
    colorHex: '#d97706',
    accentHex: '#fde68a',
    badgeBgClass: 'bg-gradient-to-r from-amber-200 via-yellow-100 to-amber-200',
    badgeBorderClass: 'border-amber-600/75',
    badgeTextClass: 'text-amber-950',
    progressBarClass: 'from-amber-600 via-yellow-400 to-amber-300',
    iconEmoji: '👑',
  },
];

export function getTycoonTier(points: number): TycoonTierInfo {
  const safePoints = Math.max(0, Math.round(points));
  let idx = 0;
  for (let i = TIER_DEFS.length - 1; i >= 0; i--) {
    if (safePoints >= TIER_DEFS[i].minPoints) {
      idx = i;
      break;
    }
  }
  const current = TIER_DEFS[idx];
  const next = TIER_DEFS[idx + 1] ?? null;

  if (!next) {
    return {
      ...current,
      progressPercent: 100,
      pointsToNext: 0,
      nextMinPoints: null,
      nextNameId: null,
      nextNameEn: null,
    };
  }

  // For Rookie (<1100), measure progress from MIN_TYCOON_POINTS (500) -> 1100 so 1000 feels rewarding
  const floorBase = current.id === 'rookie' ? MIN_TYCOON_POINTS : current.minPoints;
  const span = Math.max(1, next.minPoints - floorBase);
  const progressPercent = Math.max(
    4,
    Math.min(100, Math.round(((safePoints - floorBase) / span) * 100))
  );

  return {
    ...current,
    progressPercent,
    pointsToNext: Math.max(0, next.minPoints - safePoints),
    nextMinPoints: next.minPoints,
    nextNameId: next.nameId,
    nextNameEn: next.nameEn,
  };
}

/** Calculate Tycoon point delta based on final rank (1-indexed). */
export function calculateMatchPointDelta(rank: number): number {
  if (rank === 1) return 35;
  if (rank === 2) return 10;
  return -15;
}

export function applyPointDelta(currentPoints: number, delta: number): number {
  return Math.max(MIN_TYCOON_POINTS, Math.round(currentPoints + delta));
}
