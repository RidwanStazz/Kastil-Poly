import React from 'react';

export type CharacterId = 'sultan' | 'fox' | 'cyborg' | 'lion' | 'wizard' | 'dragon';

export function resolveCharacterId(avatarOrId?: string | null): CharacterId {
  const val = (avatarOrId ?? '').trim().toLowerCase();
  if (val === 'sultan' || val === '👑') return 'sultan';
  if (val === 'fox' || val === '🦊') return 'fox';
  if (val === 'cyborg' || val === '🤖') return 'cyborg';
  if (val === 'lion' || val === '🦁') return 'lion';
  if (val === 'wizard' || val === '🧙‍♂️' || val === '🧙') return 'wizard';
  if (val === 'dragon' || val === '🐉') return 'dragon';
  return 'sultan';
}

export type TokenSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';

const SIZE_MAP: Record<TokenSize, { w: number; h: number }> = {
  xs: { w: 28, h: 32 },
  sm: { w: 36, h: 42 },
  md: { w: 48, h: 56 },
  lg: { w: 66, h: 78 },
  xl: { w: 92, h: 108 },
};

interface CharacterToken3DProps {
  avatar?: string | null;
  playerColor?: string;
  size?: TokenSize;
  active?: boolean;
  moving?: boolean;
  celebrate?: boolean;
  showPedestal?: boolean;
  portraitOnly?: boolean;
  className?: string;
  label?: string;
}

function renderCharacterSvg(id: CharacterId, uid: string) {
  switch (id) {
    case 'sultan':
      return (
        <g>
          {/* Royal cape behind */}
          <path
            d="M24 44 C18 52, 16 66, 20 72 L60 72 C64 66, 62 52, 56 44 Z"
            fill="#b91c1c"
            stroke="#5c0d0d"
            strokeWidth="2"
          />
          <path
            d="M26 45 C22 52, 21 63, 24 68 L30 68 C29 60, 29 50, 32 45 Z"
            fill="#ef4444"
            opacity="0.7"
          />
          {/* Body / Royal Robe */}
          <path
            d="M27 46 C27 42, 53 42, 53 46 L56 69 C56 72, 24 72, 24 69 Z"
            fill={`url(#${uid}-sultan-robe)`}
            stroke="#5c2808"
            strokeWidth="2.2"
          />
          {/* Gold sash & buckle */}
          <rect x="36" y="45" width="8" height="25" rx="2" fill="#facc15" stroke="#92400e" strokeWidth="1.2" />
          <circle cx="40" cy="56" r="4.2" fill="#ef4444" stroke="#fde047" strokeWidth="1.8" />
          {/* White ermine collar */}
          <path
            d="M26 46 Q40 53 54 46 Q53 41 40 41 Q27 41 26 46 Z"
            fill="#fffdf5"
            stroke="#b47727"
            strokeWidth="1.6"
          />
          {/* Little hands */}
          <circle cx="24" cy="57" r="4.6" fill="#ffd1a8" stroke="#7c3a14" strokeWidth="1.6" />
          <circle cx="56" cy="57" r="4.6" fill="#ffd1a8" stroke="#7c3a14" strokeWidth="1.6" />
          {/* Head */}
          <circle cx="40" cy="31" r="14.5" fill={`url(#${uid}-skin)`} stroke="#7c3a14" strokeWidth="2.2" />
          {/* Hair sides */}
          <path d="M26 30 C25 22, 30 18, 33 19 L30 33 Z" fill="#5c2d12" />
          <path d="M54 30 C55 22, 50 18, 47 19 L50 33 Z" fill="#5c2d12" />
          {/* Rosy cheeks */}
          <ellipse cx="32" cy="34.5" rx="3" ry="1.8" fill="#fb7185" opacity="0.55" />
          <ellipse cx="48" cy="34.5" rx="3" ry="1.8" fill="#fb7185" opacity="0.55" />
          {/* Eyes */}
          <circle cx="34.8" cy="30.5" r="2.7" fill="#1e293b" />
          <circle cx="45.2" cy="30.5" r="2.7" fill="#1e293b" />
          <circle cx="35.6" cy="29.6" r="1" fill="#fff" />
          <circle cx="46" cy="29.6" r="1" fill="#fff" />
          {/* Happy mustache/smile */}
          <path d="M36 37 Q40 40.2 44 37" fill="none" stroke="#7c2d12" strokeWidth="1.8" strokeLinecap="round" />
          {/* 3D Golden Crown */}
          <path
            d="M25 21 L22 9 L32 15 L40 5 L48 15 L58 9 L55 21 Z"
            fill={`url(#${uid}-gold)`}
            stroke="#8a4b08"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <rect x="25" y="18.5" width="30" height="4.5" rx="2" fill="#f59e0b" stroke="#8a4b08" strokeWidth="1.5" />
          <circle cx="40" cy="14" r="2.3" fill="#ef4444" stroke="#fef08a" strokeWidth="0.9" />
          <circle cx="30.5" cy="16.2" r="1.5" fill="#0ea5e9" />
          <circle cx="49.5" cy="16.2" r="1.5" fill="#22c55e" />
        </g>
      );

    case 'fox':
      return (
        <g>
          {/* Fluffy tail peeking out */}
          <path
            d="M52 57 C66 56, 70 43, 62 38 C59 42, 55 47, 50 51 Z"
            fill="#f97316"
            stroke="#7c2d12"
            strokeWidth="2"
          />
          <path d="M62 38 C66 41, 66 47, 61 48 C59 45, 59 41, 62 38 Z" fill="#fff7ed" />
          {/* Body / Adventurer tunic */}
          <path
            d="M28 48 C28 44, 52 44, 52 48 L55 68 C55 72, 25 72, 25 68 Z"
            fill="#0284c7"
            stroke="#0c4a6e"
            strokeWidth="2.1"
          />
          {/* Cream chest scarf */}
          <path d="M27 47 Q40 54 53 47 Q48 43 40 43 Q32 43 27 47 Z" fill="#facc15" stroke="#92400e" strokeWidth="1.5" />
          <path d="M35 49 L40 62 L45 49 Z" fill="#fff7ed" opacity="0.95" />
          {/* Paws */}
          <circle cx="24.5" cy="57" r="4.5" fill="#fb923c" stroke="#7c2d12" strokeWidth="1.6" />
          <circle cx="55.5" cy="57" r="4.5" fill="#fb923c" stroke="#7c2d12" strokeWidth="1.6" />
          {/* Fox ears */}
          <path d="M24 26 L20 9 L35 19 Z" fill="#f97316" stroke="#7c2d12" strokeWidth="2.1" strokeLinejoin="round" />
          <path d="M25.5 23 L23 13.5 L32 19.5 Z" fill="#fed7aa" />
          <path d="M56 26 L60 9 L45 19 Z" fill="#f97316" stroke="#7c2d12" strokeWidth="2.1" strokeLinejoin="round" />
          <path d="M54.5 23 L57 13.5 L48 19.5 Z" fill="#fed7aa" />
          {/* Fox head */}
          <ellipse cx="40" cy="31.5" rx="16.5" ry="14" fill={`url(#${uid}-fox)`} stroke="#7c2d12" strokeWidth="2.2" />
          {/* White cheek fur */}
          <path
            d="M23.5 32 Q31 31 35 37 Q40 34 45 37 Q49 31 56.5 32 C56 41, 48 45.5, 40 45.5 C32 45.5, 24 41, 23.5 32 Z"
            fill="#fffaf0"
          />
          {/* Eyes */}
          <circle cx="33.5" cy="29.5" r="2.8" fill="#1e293b" />
          <circle cx="46.5" cy="29.5" r="2.8" fill="#1e293b" />
          <circle cx="34.4" cy="28.6" r="1.1" fill="#ffffff" />
          <circle cx="47.4" cy="28.6" r="1.1" fill="#ffffff" />
          {/* Blush */}
          <ellipse cx="29" cy="34.5" rx="2.7" ry="1.6" fill="#fb7185" opacity="0.55" />
          <ellipse cx="51" cy="34.5" rx="2.7" ry="1.6" fill="#fb7185" opacity="0.55" />
          {/* Nose & smile */}
          <ellipse cx="40" cy="35" rx="3" ry="2.2" fill="#271408" />
          <path d="M36 39 Q40 42 44 39" fill="none" stroke="#7c2d12" strokeWidth="1.7" strokeLinecap="round" />
        </g>
      );

    case 'cyborg':
      return (
        <g>
          {/* Antenna */}
          <line x1="40" y1="16" x2="40" y2="6" stroke="#0c4a6e" strokeWidth="3" strokeLinecap="round" />
          <circle cx="40" cy="6" r="3.8" fill="#22d3ee" stroke="#0c4a6e" strokeWidth="1.6" />
          <circle cx="39" cy="4.8" r="1.2" fill="#fff" />
          {/* Body chassis */}
          <rect
            x="25"
            y="45"
            width="30"
            height="25"
            rx="8"
            fill={`url(#${uid}-metal)`}
            stroke="#0f172a"
            strokeWidth="2.2"
          />
          {/* Chest core */}
          <rect x="31" y="50" width="18" height="11" rx="3.5" fill="#0f172a" stroke="#38bdf8" strokeWidth="1.4" />
          <circle cx="40" cy="55.5" r="3.6" fill="#22d3ee" />
          <circle cx="39" cy="54.5" r="1.2" fill="#e0f2fe" />
          {/* Robot arms */}
          <rect x="18" y="48" width="7" height="15" rx="3.5" fill="#94a3b8" stroke="#0f172a" strokeWidth="1.8" />
          <rect x="55" y="48" width="7" height="15" rx="3.5" fill="#94a3b8" stroke="#0f172a" strokeWidth="1.8" />
          {/* Ear pods */}
          <rect x="18" y="25" width="7" height="11" rx="3" fill="#0ea5e9" stroke="#0f172a" strokeWidth="1.8" />
          <rect x="55" y="25" width="7" height="11" rx="3" fill="#0ea5e9" stroke="#0f172a" strokeWidth="1.8" />
          {/* Head helmet */}
          <rect
            x="22"
            y="15"
            width="36"
            height="29"
            rx="11"
            fill={`url(#${uid}-metal)`}
            stroke="#0f172a"
            strokeWidth="2.2"
          />
          {/* Top specular shine */}
          <ellipse cx="40" cy="20" rx="11" ry="2.8" fill="#ffffff" opacity="0.65" />
          {/* Visor screen */}
          <rect x="26.5" y="23" width="27" height="15" rx="6" fill="#0f172a" stroke="#22d3ee" strokeWidth="1.5" />
          {/* Glowing LED eyes & smile */}
          <circle cx="34" cy="29.8" r="3" fill="#22d3ee" />
          <circle cx="46" cy="29.8" r="3" fill="#22d3ee" />
          <circle cx="34.9" cy="28.9" r="1" fill="#fff" />
          <circle cx="46.9" cy="28.9" r="1" fill="#fff" />
          <path d="M36 34.5 Q40 36.8 44 34.5" fill="none" stroke="#67e8f9" strokeWidth="1.7" strokeLinecap="round" />
        </g>
      );

    case 'lion':
      return (
        <g>
          {/* Body / Champion vest */}
          <path
            d="M27 47 C27 43, 53 43, 53 47 L56 69 C56 72, 24 72, 24 69 Z"
            fill="#f59e0b"
            stroke="#78350f"
            strokeWidth="2.2"
          />
          <path d="M30 47 L40 60 L50 47 Z" fill="#dc2626" stroke="#7f1d1d" strokeWidth="1.4" />
          <circle cx="40" cy="60" r="3.4" fill="#fde047" stroke="#92400e" strokeWidth="1.2" />
          {/* Paws */}
          <circle cx="24" cy="57" r="4.6" fill="#fbbf24" stroke="#78350f" strokeWidth="1.6" />
          <circle cx="56" cy="57" r="4.6" fill="#fbbf24" stroke="#78350f" strokeWidth="1.6" />
          {/* Big fluffy mane */}
          <path
            d="M40 7 L46 12 L54 10 L56 18 L63 22 L60 30 L64 38 L56 42 L53 49 L45 48 L40 53 L35 48 L27 49 L24 42 L16 38 L20 30 L17 22 L24 18 L26 10 L34 12 Z"
            fill={`url(#${uid}-mane)`}
            stroke="#6c2308"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          {/* Lion ears */}
          <circle cx="27.5" cy="18.5" r="5" fill="#fbbf24" stroke="#78350f" strokeWidth="1.8" />
          <circle cx="52.5" cy="18.5" r="5" fill="#fbbf24" stroke="#78350f" strokeWidth="1.8" />
          {/* Face */}
          <circle cx="40" cy="31" r="14" fill="#fcd34d" stroke="#78350f" strokeWidth="2.1" />
          {/* Muzzle */}
          <ellipse cx="40" cy="36.2" rx="7.5" ry="5.5" fill="#fffbeb" />
          {/* Eyes */}
          <circle cx="34.2" cy="29.5" r="2.6" fill="#1e293b" />
          <circle cx="45.8" cy="29.5" r="2.6" fill="#1e293b" />
          <circle cx="35" cy="28.6" r="1" fill="#fff" />
          <circle cx="46.6" cy="28.6" r="1" fill="#fff" />
          {/* Nose & happy mouth */}
          <path d="M36.5 34 L43.5 34 L40 37.8 Z" fill="#7c2d12" />
          <path d="M36 39 Q40 41.5 44 39" fill="none" stroke="#78350f" strokeWidth="1.6" strokeLinecap="round" />
        </g>
      );

    case 'wizard':
      return (
        <g>
          {/* Star cloak */}
          <path
            d="M25 46 C22 54, 21 66, 24 71 L56 71 C59 66, 58 54, 55 46 Z"
            fill={`url(#${uid}-wizard-robe)`}
            stroke="#312e81"
            strokeWidth="2.2"
          />
          {/* Gold robe trim & stars */}
          <path d="M36 47 L44 47 L46 71 L34 71 Z" fill="#581c87" />
          <circle cx="31" cy="60" r="1.8" fill="#fde047" />
          <circle cx="49" cy="58" r="1.8" fill="#fde047" />
          <circle cx="40" cy="59" r="2.2" fill="#38bdf8" />
          {/* Mini magic wand */}
          <line x1="56" y1="58" x2="64" y2="42" stroke="#92400e" strokeWidth="2.8" strokeLinecap="round" />
          <path d="M64 36 L65.5 40.5 L70 42 L65.5 43.5 L64 48 L62.5 43.5 L58 42 L62.5 40.5 Z" fill="#fde047" stroke="#b45309" strokeWidth="0.9" />
          {/* Hands */}
          <circle cx="24" cy="56" r="4.3" fill="#ffd1a8" stroke="#7c3a14" strokeWidth="1.5" />
          <circle cx="56" cy="56" r="4.3" fill="#ffd1a8" stroke="#7c3a14" strokeWidth="1.5" />
          {/* Head */}
          <circle cx="40" cy="33" r="13.5" fill={`url(#${uid}-skin)`} stroke="#7c3a14" strokeWidth="2.1" />
          {/* Cute fluffy beard */}
          <path
            d="M27 36 C27 45, 33 52, 40 53 C47 52, 53 45, 53 36 C49 40, 45 41, 40 39 C35 41, 31 40, 27 36 Z"
            fill="#f8fafc"
            stroke="#94a3b8"
            strokeWidth="1.6"
          />
          {/* Eyes */}
          <circle cx="34.8" cy="31.5" r="2.6" fill="#1e293b" />
          <circle cx="45.2" cy="31.5" r="2.6" fill="#1e293b" />
          <circle cx="35.6" cy="30.6" r="1" fill="#fff" />
          <circle cx="46" cy="30.6" r="1" fill="#fff" />
          {/* Pointy wizard hat */}
          <ellipse cx="40" cy="23.5" rx="19" ry="5" fill="#4f46e5" stroke="#1e1b4b" strokeWidth="2" />
          <path
            d="M25 22 L38 2 L48 10 L55 22 Z"
            fill={`url(#${uid}-wizard-robe)`}
            stroke="#1e1b4b"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <circle cx="38" cy="14" r="2.1" fill="#fde047" />
          <circle cx="45" cy="18.5" r="1.4" fill="#fde047" />
        </g>
      );

    case 'dragon':
    default:
      return (
        <g>
          {/* Little wings */}
          <path d="M26 48 L12 40 L18 55 L28 57 Z" fill="#f59e0b" stroke="#065f46" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M54 48 L68 40 L62 55 L52 57 Z" fill="#f59e0b" stroke="#065f46" strokeWidth="1.8" strokeLinejoin="round" />
          {/* Body */}
          <path
            d="M27 46 C27 42, 53 42, 53 46 L56 69 C56 72, 24 72, 24 69 Z"
            fill={`url(#${uid}-dragon)`}
            stroke="#064e3b"
            strokeWidth="2.2"
          />
          {/* Golden belly */}
          <ellipse cx="40" cy="59" rx="9" ry="10.5" fill="#fde68a" stroke="#b45309" strokeWidth="1.3" />
          {/* Little claws */}
          <circle cx="24" cy="57" r="4.4" fill="#10b981" stroke="#064e3b" strokeWidth="1.6" />
          <circle cx="56" cy="57" r="4.4" fill="#10b981" stroke="#064e3b" strokeWidth="1.6" />
          {/* Cute horns */}
          <path d="M29 20 L23 8 L35 16 Z" fill="#fde047" stroke="#92400e" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M51 20 L57 8 L45 16 Z" fill="#fde047" stroke="#92400e" strokeWidth="1.8" strokeLinejoin="round" />
          {/* Head */}
          <ellipse cx="40" cy="30.5" rx="15.5" ry="14" fill={`url(#${uid}-dragon)`} stroke="#064e3b" strokeWidth="2.2" />
          {/* Cheek crest spikes */}
          <path d="M24.5 31 L19 30 L24 36 Z" fill="#fbbf24" stroke="#065f46" strokeWidth="1.2" />
          <path d="M55.5 31 L61 30 L56 36 Z" fill="#fbbf24" stroke="#065f46" strokeWidth="1.2" />
          {/* Snout */}
          <ellipse cx="40" cy="36" rx="8.5" ry="5.5" fill="#6ee7b7" />
          <circle cx="37" cy="35" r="1.2" fill="#064e3b" />
          <circle cx="43" cy="35" r="1.2" fill="#064e3b" />
          <path d="M35.5 38.5 Q40 41.2 44.5 38.5" fill="none" stroke="#064e3b" strokeWidth="1.6" strokeLinecap="round" />
          {/* Eyes */}
          <circle cx="33.8" cy="27.8" r="2.9" fill="#fef08a" stroke="#064e3b" strokeWidth="1" />
          <circle cx="46.2" cy="27.8" r="2.9" fill="#fef08a" stroke="#064e3b" strokeWidth="1" />
          <circle cx="33.8" cy="27.8" r="1.7" fill="#0f172a" />
          <circle cx="46.2" cy="27.8" r="1.7" fill="#0f172a" />
          <circle cx="34.6" cy="27" r="0.8" fill="#fff" />
          <circle cx="47" cy="27" r="0.8" fill="#fff" />
        </g>
      );
  }
}

export const CharacterToken3D: React.FC<CharacterToken3DProps> = ({
  avatar,
  playerColor = '#3b82f6',
  size = 'md',
  active = false,
  moving = false,
  celebrate = false,
  showPedestal = true,
  portraitOnly = false,
  className = '',
  label,
}) => {
  const id = resolveCharacterId(avatar);
  const reactId = React.useId().replace(/:/g, '');
  const dims = SIZE_MAP[size];

  const animClass = celebrate
    ? 'animate-figurine-idle'
    : moving
      ? 'animate-figurine-hop'
      : active
        ? 'animate-figurine-idle'
        : '';

  return (
    <span
      className={`relative inline-flex items-end justify-center select-none ${animClass} ${className}`}
      style={{
        width: portraitOnly ? dims.w : dims.w,
        height: portraitOnly ? dims.w : dims.h,
      }}
      role={label ? 'img' : undefined}
      aria-label={label}
    >
      {/* Celebrate golden star aura */}
      {celebrate && (
        <span
          aria-hidden="true"
          className="animate-star-aura pointer-events-none absolute -inset-2 rounded-full"
          style={{
            background:
              'conic-gradient(from 0deg, rgba(254,240,138,0.85), transparent 22%, rgba(251,191,36,0.9) 45%, transparent 65%, rgba(254,240,138,0.85) 85%, transparent)',
            filter: 'blur(2px)',
          }}
        />
      )}

      {/* Active turn ground glow */}
      {active && showPedestal && !portraitOnly && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute bottom-0 left-1/2 -translate-x-1/2 rounded-full opacity-80 blur-[4px]"
          style={{
            width: dims.w * 0.96,
            height: dims.w * 0.34,
            backgroundColor: playerColor,
          }}
        />
      )}

      <svg
        viewBox={portraitOnly ? '14 4 52 50' : '6 2 68 88'}
        className="relative z-10 h-full w-full overflow-visible drop-shadow-[0_3px_4px_rgba(15,23,42,0.42)]"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={`${reactId}-gold`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#fef08a" />
            <stop offset="50%" stopColor="#facc15" />
            <stop offset="100%" stopColor="#d97706" />
          </linearGradient>
          <linearGradient id={`${reactId}-skin`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#ffe7cc" />
            <stop offset="100%" stopColor="#f7b985" />
          </linearGradient>
          <linearGradient id={`${reactId}-sultan-robe`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#38bdf8" />
            <stop offset="55%" stopColor="#2563eb" />
            <stop offset="100%" stopColor="#1e3a8a" />
          </linearGradient>
          <linearGradient id={`${reactId}-fox`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#fb923c" />
            <stop offset="65%" stopColor="#f97316" />
            <stop offset="100%" stopColor="#c2410c" />
          </linearGradient>
          <linearGradient id={`${reactId}-metal`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#f1f5f9" />
            <stop offset="50%" stopColor="#cbd5e1" />
            <stop offset="100%" stopColor="#64748b" />
          </linearGradient>
          <linearGradient id={`${reactId}-mane`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#d97706" />
            <stop offset="100%" stopColor="#9a3412" />
          </linearGradient>
          <linearGradient id={`${reactId}-wizard-robe`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#818cf8" />
            <stop offset="55%" stopColor="#4f46e5" />
            <stop offset="100%" stopColor="#312e81" />
          </linearGradient>
          <linearGradient id={`${reactId}-dragon`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#4ade80" />
            <stop offset="55%" stopColor="#10b981" />
            <stop offset="100%" stopColor="#047857" />
          </linearGradient>
        </defs>

        {!portraitOnly && showPedestal && (
          <g>
            {/* Contact shadow */}
            <ellipse cx="40" cy="83" rx="22" ry="6.2" fill="rgba(15,23,42,0.34)" />
            {/* 3D Pedestal side rim */}
            <path
              d="M19 73 L19 79 C19 83.2 61 83.2 61 79 L61 73 Z"
              fill={playerColor}
              stroke="#1e293b"
              strokeWidth="2"
            />
            <path
              d="M19 73 L19 79 C19 83.2 61 83.2 61 79 L61 73 Z"
              fill="rgba(15,23,42,0.28)"
            />
            {/* Pedestal glossy top disc */}
            <ellipse
              cx="40"
              cy="73"
              rx="21"
              ry="7"
              fill={playerColor}
              stroke="#fff8dc"
              strokeWidth="2.4"
            />
            <ellipse
              cx="40"
              cy="71.6"
              rx="15"
              ry="3.6"
              fill="rgba(255,255,255,0.35)"
            />
          </g>
        )}

        {renderCharacterSvg(id, reactId)}
      </svg>
    </span>
  );
};
