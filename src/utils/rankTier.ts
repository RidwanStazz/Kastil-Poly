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
    badgeBgClass: 'bg-amber-900/35',
    badgeBorderClass: 'border-amber-500/45',
    badgeTextClass: 'text-amber-200',
    progressBarClass: 'from-amber-700 via-amber-500 to-amber-300',
    iconEmoji: '🥉',
  },
  {
    id: 'merchant',
    nameId: 'Pedagang',
    nameEn: 'Merchant',
    minPoints: 1100,
    maxPoints: 1299,
    colorHex: '#cbd5e1',
    accentHex: '#e2e8f0',
    badgeBgClass: 'bg-slate-400/20',
    badgeBorderClass: 'border-slate-300/45',
    badgeTextClass: 'text-slate-100',
    progressBarClass: 'from-slate-400 via-slate-200 to-white',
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
    badgeBgClass: 'bg-emerald-500/20',
    badgeBorderClass: 'border-emerald-300/45',
    badgeTextClass: 'text-emerald-200',
    progressBarClass: 'from-emerald-600 via-emerald-400 to-teal-200',
    iconEmoji: '💚',
  },
  {
    id: 'mogul',
    nameId: 'Konglomerat',
    nameEn: 'Mogul',
    minPoints: 1500,
    maxPoints: 1699,
    colorHex: '#3b82f6',
    accentHex: '#60a5fa',
    badgeBgClass: 'bg-sky-500/20',
    badgeBorderClass: 'border-sky-300/45',
    badgeTextClass: 'text-sky-200',
    progressBarClass: 'from-blue-600 via-sky-400 to-cyan-200',
    iconEmoji: '💎',
  },
  {
    id: 'tycoon',
    nameId: 'Taipan',
    nameEn: 'Tycoon',
    minPoints: 1700,
    maxPoints: 1999,
    colorHex: '#a855f7',
    accentHex: '#c084fc',
    badgeBgClass: 'bg-purple-500/20',
    badgeBorderClass: 'border-purple-300/45',
    badgeTextClass: 'text-purple-200',
    progressBarClass: 'from-purple-600 via-fuchsia-400 to-pink-200',
    iconEmoji: '🔮',
  },
  {
    id: 'grand_sultan',
    nameId: 'Sultan Agung',
    nameEn: 'Grand Sultan',
    minPoints: 2000,
    maxPoints: null,
    colorHex: '#f59e0b',
    accentHex: '#fde68a',
    badgeBgClass: 'bg-gradient-to-r from-amber-400/25 via-yellow-300/20 to-amber-500/25',
    badgeBorderClass: 'border-amber-200/70',
    badgeTextClass: 'text-amber-100',
    progressBarClass: 'from-amber-500 via-yellow-300 to-amber-100',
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
