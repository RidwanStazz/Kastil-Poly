import React from 'react';
import type { ThemeId } from '../data/boardThemes';

interface BoardAtmosphereProps {
  themeId: ThemeId;
  fxQuality: 'full' | 'light';
}

function MiniCloud({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 160 72" className={className} fill="none" aria-hidden="true">
      <path
        d="M28 58h104c14 0 24-9 24-21 0-11-8-20-19-21-3-12-14-20-27-20-10 0-19 5-24 13-3-1-6-2-9-2-12 0-22 9-23 20C14 29 6 37 6 47c0 11 9 11 22 11Z"
        fill="#ffffff"
        fillOpacity="0.95"
      />
      <path
        d="M22 52h116c8 0 14-3 16-8-4 8-12 14-22 14H28c-11 0-20 0-22-9 3 2 9 3 16 3Z"
        fill="#dbeafe"
        fillOpacity="0.7"
      />
    </svg>
  );
}

function FloatingCoin({ className, style }: { className?: string; style?: React.CSSProperties }) {
  return (
    <svg viewBox="0 0 40 40" className={className} style={style} fill="none" aria-hidden="true">
      <circle cx="20" cy="20" r="18" fill="#f59e0b" stroke="#92400e" strokeWidth="2.5" />
      <circle cx="20" cy="20" r="13.5" fill="#fde047" stroke="#b45309" strokeWidth="1.5" />
      <text
        x="20"
        y="25.5"
        textAnchor="middle"
        fill="#b45309"
        fontSize="16"
        fontWeight="900"
        fontFamily="Fredoka, Nunito, sans-serif"
      >
        $
      </text>
      <ellipse cx="14" cy="12" rx="5" ry="2.2" transform="rotate(-25 14 12)" fill="#fff" fillOpacity="0.65" />
    </svg>
  );
}

function MiniFloatingIsland({ variant = 'castle', className }: { variant?: 'castle' | 'pink' | 'rune' | 'mesa'; className?: string }) {
  const isPink = variant === 'pink';
  const isRune = variant === 'rune';
  const isMesa = variant === 'mesa';

  return (
    <svg viewBox="0 0 110 100" className={className} fill="none" aria-hidden="true">
      {/* Floating rock underside */}
      <path
        d="M16 58 L94 58 L78 88 L56 96 L32 84 Z"
        fill={isRune ? '#4c1d95' : isMesa ? '#9a3412' : '#9c7853'}
        stroke={isRune ? '#a855f7' : isMesa ? '#451a03' : '#5c4028'}
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <path
        d="M28 58 L54 58 L56 94 L34 83 Z"
        fill={isRune ? '#3b0764' : isMesa ? '#7c2d12' : '#7f5f40'}
        opacity="0.7"
      />
      {/* Grass / top cap */}
      <ellipse
        cx="55"
        cy="56"
        rx="42"
        ry="12"
        fill={isRune ? '#10b981' : isMesa ? '#f59e0b' : '#76c947'}
        stroke={isRune ? '#065f46' : isMesa ? '#92400e' : '#3f7c20'}
        strokeWidth="2.5"
      />
      {/* Mini building / castle */}
      {isMesa ? (
        <g>
          <path d="M35 54 L42 28 L66 28 L75 54 Z" fill="#c2410c" stroke="#451a03" strokeWidth="2" />
          <path d="M28 54 L28 38 M28 45 L22 45 L22 39 M28 43 L33 43 L33 38" stroke="#65a30d" strokeWidth="4" strokeLinecap="round" />
        </g>
      ) : (
        <g>
          <rect x="34" y="34" width="42" height="22" rx="2" fill={isPink ? '#f3e8ff' : '#fff8e7'} stroke={isRune ? '#4c1d95' : '#8a6236'} strokeWidth="2" />
          <rect x="30" y="24" width="12" height="32" rx="1.5" fill={isPink ? '#e9d5ff' : '#fef3c7'} stroke={isRune ? '#4c1d95' : '#8a6236'} strokeWidth="2" />
          <rect x="68" y="24" width="12" height="32" rx="1.5" fill={isPink ? '#e9d5ff' : '#fef3c7'} stroke={isRune ? '#4c1d95' : '#8a6236'} strokeWidth="2" />
          <path d="M28 26 L36 10 L44 26 Z" fill={isPink ? '#a855f7' : isRune ? '#22d3ee' : '#0ea5e9'} stroke="#1e293b" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M66 26 L74 10 L82 26 Z" fill={isPink ? '#ec4899' : isRune ? '#a855f7' : '#ef4444'} stroke="#1e293b" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M48 56 L48 44 Q55 39 62 44 L62 56 Z" fill="#7c4a1d" />
          <line x1="55" y1="34" x2="55" y2="16" stroke="#7c2d12" strokeWidth="2" />
          <path d="M55 16 L66 20 L55 24 Z" fill="#facc15" />
        </g>
      )}
    </svg>
  );
}

/**
 * Full-viewport vibrant sky/world diorama backdrop behind Main Menu, Lobby & Match Arena.
 */
export function ArcadeWorldBackdrop({ themeId, fxQuality = 'full' }: BoardAtmosphereProps) {
  const isFull = fxQuality === 'full';
  const paused = !isFull ? 'atmosphere-paused' : '';

  const bgGradient =
    themeId === 'fantasy'
      ? 'linear-gradient(180deg, #431987 0%, #6d28d9 42%, #0d9488 86%, #14b8a6 100%)'
      : themeId === 'futuristic'
        ? 'linear-gradient(180deg, #0ea5e9 0%, #4f46e5 44%, #be185d 84%, #f43f5e 100%)'
        : themeId === 'western'
          ? 'linear-gradient(180deg, #ea580c 0%, #f59e0b 48%, #fcd34d 84%, #fef3c7 100%)'
          : 'linear-gradient(180deg, #0f8ad8 0%, #32b4f2 46%, #88defd 82%, #ccf2ff 100%)';

  return (
    <div
      className={`pointer-events-none fixed inset-0 z-0 overflow-hidden ${paused}`}
      style={{ background: bgGradient }}
      aria-hidden="true"
    >
      {/* Radiant sunburst behind center */}
      <div
        className="absolute inset-0 opacity-45"
        style={{
          background:
            themeId === 'futuristic'
              ? 'radial-gradient(circle at 50% 35%, rgba(103,232,249,0.75) 0%, rgba(232,121,249,0.22) 38%, transparent 72%)'
              : themeId === 'western'
                ? 'radial-gradient(circle at 50% 24%, rgba(254,249,195,0.92) 0%, rgba(251,191,36,0.35) 38%, transparent 70%)'
                : 'radial-gradient(circle at 50% 30%, rgba(255,255,255,0.62) 0%, rgba(254,240,138,0.18) 36%, transparent 68%)',
        }}
      />

      {/* World Tour & Western fluffy clouds */}
      {(themeId === 'world_tour' || themeId === 'western' || themeId === 'fantasy') && (
        <>
          <MiniCloud className={`animate-sky-cloud absolute -left-8 top-[6%] w-40 sm:w-56 ${themeId === 'fantasy' ? 'opacity-25' : themeId === 'western' ? 'opacity-40' : 'opacity-90'}`} />
          <MiniCloud
            className={`animate-sky-cloud absolute -right-10 top-[12%] w-44 sm:w-64 ${themeId === 'fantasy' ? 'opacity-20' : themeId === 'western' ? 'opacity-35' : 'opacity-85'}`}
          />
          <MiniCloud className={`absolute bottom-[10%] -left-12 w-56 sm:w-72 ${themeId === 'fantasy' ? 'opacity-18' : 'opacity-70'}`} />
          <MiniCloud className={`absolute bottom-[6%] -right-10 w-60 sm:w-80 ${themeId === 'fantasy' ? 'opacity-18' : 'opacity-75'}`} />
        </>
      )}

      {/* Futuristic vivid cyber skyline silhouette */}
      {themeId === 'futuristic' && (
        <>
          <div
            className="absolute inset-x-0 bottom-0 h-[46%] opacity-35"
            style={{
              backgroundImage:
                'linear-gradient(to right, rgba(165,243,252,0.5) 1px, transparent 1px), linear-gradient(to bottom, rgba(244,114,182,0.45) 1px, transparent 1px)',
              backgroundSize: '36px 28px',
              transform: 'perspective(360px) rotateX(48deg)',
              transformOrigin: 'center bottom',
            }}
          />
          <svg viewBox="0 0 1200 220" className="absolute inset-x-0 bottom-[12%] w-full opacity-45" fill="none">
            <rect x="20" y="60" width="70" height="160" fill="#1e1b4b" stroke="#22d3ee" strokeWidth="2" />
            <rect x="110" y="25" width="90" height="195" fill="#312e81" stroke="#f472b6" strokeWidth="2" />
            <rect x="230" y="80" width="60" height="140" fill="#1e1b4b" stroke="#fde047" strokeWidth="2" />
            <rect x="890" y="70" width="80" height="150" fill="#1e1b4b" stroke="#22d3ee" strokeWidth="2" />
            <rect x="990" y="18" width="96" height="202" fill="#312e81" stroke="#ec4899" strokeWidth="2" />
            <rect x="1105" y="65" width="75" height="155" fill="#1e1b4b" stroke="#67e8f9" strokeWidth="2" />
          </svg>
        </>
      )}

      {/* Western desert canyon silhouette */}
      {themeId === 'western' && (
        <svg viewBox="0 0 1200 260" className="absolute inset-x-0 bottom-0 w-full opacity-45" fill="none">
          <path d="M0 170 L110 110 L240 110 L320 170 L460 155 L580 190 L760 150 L880 100 L1020 100 L1120 165 L1200 150 L1200 260 L0 260 Z" fill="#9a3412" />
          <path d="M135 190 v-42 m0 18 h-12 v-14 m12 16 h12 v-16 M1030 180 v-44 m0 18 h-12 v-14 m12 16 h12 v-16" stroke="#365314" strokeWidth="8" strokeLinecap="round" />
        </svg>
      )}

      {/* Floating side diorama castle islands */}
      <MiniFloatingIsland
        variant={themeId === 'fantasy' ? 'rune' : themeId === 'western' ? 'mesa' : 'castle'}
        className="animate-island-bob hidden sm:block absolute left-[2%] lg:left-[5%] top-[24%] w-24 lg:w-32 drop-shadow-[0_12px_18px_rgba(15,23,42,0.3)]"
      />
      <MiniFloatingIsland
        variant={themeId === 'fantasy' ? 'pink' : themeId === 'western' ? 'mesa' : 'pink'}
        className="animate-island-bob hidden sm:block absolute right-[2%] lg:right-[5%] top-[20%] w-24 lg:w-32 drop-shadow-[0_12px_18px_rgba(15,23,42,0.3)]"
      />

      {/* Festive floating coins */}
      <FloatingCoin className="animate-coin-bob absolute left-[6%] top-[10%] h-8 w-8 sm:h-11 sm:w-11 drop-shadow-[0_4px_6px_rgba(124,45,18,0.4)]" />
      <FloatingCoin
        className="animate-coin-bob absolute right-[8%] top-[8%] h-7 w-7 sm:h-10 sm:w-10 drop-shadow-[0_4px_6px_rgba(124,45,18,0.4)]"
        style={{ animationDelay: '-1.5s' }}
      />
      <FloatingCoin
        className="animate-coin-bob hidden md:block absolute left-[4%] bottom-[22%] h-9 w-9 drop-shadow-[0_4px_6px_rgba(124,45,18,0.4)]"
        style={{ animationDelay: '-2.6s' }}
      />
      <FloatingCoin
        className="animate-coin-bob hidden md:block absolute right-[5%] bottom-[20%] h-9 w-9 drop-shadow-[0_4px_6px_rgba(124,45,18,0.4)]"
        style={{ animationDelay: '-0.9s' }}
      />

      {/* Festive confetti pieces & ribbons */}
      {isFull && (
        <>
          <span className="animate-confetti-flutter absolute left-[18%] top-[14%] h-2.5 w-5 rotate-12 rounded-sm bg-rose-500 shadow-sm" />
          <span className="animate-confetti-flutter absolute right-[20%] top-[16%] h-2.5 w-5 -rotate-12 rounded-sm bg-amber-300 shadow-sm" style={{ animationDelay: '-1.8s' }} />
          <span className="animate-confetti-flutter absolute left-[12%] top-[52%] h-3 w-3 rotate-45 rounded-xs bg-emerald-400 shadow-sm" style={{ animationDelay: '-3.1s' }} />
          <span className="animate-confetti-flutter absolute right-[13%] top-[56%] h-3 w-3 rotate-45 rounded-xs bg-fuchsia-400 shadow-sm" style={{ animationDelay: '-2.3s' }} />
          <span className="animate-confetti-flutter absolute left-[24%] bottom-[16%] h-2 w-4 -rotate-6 rounded-sm bg-sky-300 shadow-sm" style={{ animationDelay: '-0.7s' }} />
          <span className="animate-confetti-flutter absolute right-[26%] bottom-[14%] h-2 w-4 rotate-12 rounded-sm bg-yellow-300 shadow-sm" style={{ animationDelay: '-4.2s' }} />
        </>
      )}

      {/* Fantasy fireflies */}
      {themeId === 'fantasy' && isFull && (
        <>
          <span className="atmosphere-float-up absolute left-[14%] bottom-[18%] h-2.5 w-2.5 rounded-full bg-amber-200 shadow-[0_0_12px_#fde047]" />
          <span className="atmosphere-float-up absolute right-[16%] bottom-[26%] h-2 w-2 rounded-full bg-emerald-200 shadow-[0_0_12px_#34d399]" style={{ animationDelay: '-2.5s' }} />
          <span className="atmosphere-float-up absolute left-[32%] bottom-[12%] h-2 w-2 rounded-full bg-fuchsia-200 shadow-[0_0_12px_#e879f9]" style={{ animationDelay: '-4.1s' }} />
        </>
      )}
    </div>
  );
}

/**
 * Lightweight ambient atmosphere rendered inside the 6x6 board center.
 */
export function BoardAtmosphere({ themeId, fxQuality }: BoardAtmosphereProps) {
  const pausedClass = fxQuality === 'light' ? 'atmosphere-paused' : '';

  if (themeId === 'world_tour') {
    return (
      <div
        className={`pointer-events-none absolute inset-0 overflow-hidden rounded-xl sm:rounded-2xl ${pausedClass}`}
        aria-hidden="true"
      >
        {fxQuality === 'full' && (
          <div className="atmosphere-flight absolute left-0 top-[14%] flex items-center gap-1 opacity-75">
            <span className="h-[2px] w-10 sm:w-14 bg-gradient-to-r from-transparent via-white/80 to-white rounded-full" />
            <span className="text-[11px] sm:text-xs drop-shadow-[0_1px_2px_rgba(15,23,42,0.5)]">✈️</span>
          </div>
        )}
      </div>
    );
  }

  if (themeId === 'fantasy') {
    return (
      <div
        className={`pointer-events-none absolute inset-0 overflow-hidden rounded-xl sm:rounded-2xl ${pausedClass}`}
        aria-hidden="true"
      >
        <div className="atmosphere-spin absolute left-1/2 top-1/2 -ml-32 -mt-32 sm:-ml-48 sm:-mt-48 h-64 w-64 sm:h-96 sm:w-96 opacity-35">
          <svg viewBox="0 0 260 260" className="h-full w-full" fill="none">
            <circle cx="130" cy="130" r="118" stroke="#fef08a" strokeWidth="1.5" strokeDasharray="4 8" />
            <circle cx="130" cy="130" r="94" stroke="#a7f3d0" strokeWidth="1.2" strokeDasharray="10 6" />
          </svg>
        </div>
        {fxQuality === 'full' && (
          <>
            <span className="atmosphere-float-up absolute left-[18%] bottom-6 h-2 w-2 rounded-full bg-yellow-200 shadow-[0_0_10px_#fde047]" />
            <span className="atmosphere-float-up absolute left-[76%] bottom-8 h-2 w-2 rounded-full bg-fuchsia-200 shadow-[0_0_10px_#e879f9]" style={{ animationDelay: '-3.1s' }} />
          </>
        )}
      </div>
    );
  }

  if (themeId === 'futuristic') {
    return (
      <div
        className={`pointer-events-none absolute inset-0 overflow-hidden rounded-xl sm:rounded-2xl ${pausedClass}`}
        aria-hidden="true"
      >
        <div
          className="atmosphere-pulse absolute inset-0 opacity-30"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(255,255,255,0.35) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.28) 1px, transparent 1px)',
            backgroundSize: '26px 26px',
          }}
        />
        {fxQuality === 'full' && (
          <>
            <span className="atmosphere-data-stream absolute top-[22%] left-0 h-[2.5px] w-16 rounded-full bg-gradient-to-r from-transparent via-yellow-200 to-cyan-100" />
            <span className="atmosphere-data-stream absolute top-[72%] left-0 h-[2.5px] w-20 rounded-full bg-gradient-to-r from-transparent via-pink-200 to-white" style={{ animationDelay: '-2.6s' }} />
          </>
        )}
      </div>
    );
  }

  return (
    <div
      className={`pointer-events-none absolute inset-0 overflow-hidden rounded-xl sm:rounded-2xl ${pausedClass}`}
      aria-hidden="true"
    >
      {fxQuality === 'full' && (
        <span className="atmosphere-float-up absolute left-[24%] bottom-6 h-2 w-2 rounded-full bg-amber-100 shadow-[0_0_8px_#fef08a]" />
      )}
    </div>
  );
}
