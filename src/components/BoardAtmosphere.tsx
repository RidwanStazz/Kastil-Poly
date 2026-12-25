import React from 'react';
import type { ThemeId } from '../data/boardThemes';

interface BoardAtmosphereProps {
  themeId: ThemeId;
  fxQuality: 'full' | 'light';
}

/**
 * Lightweight GPU-accelerated ambient atmosphere rendered inside the 6x6 board center.
 * Uses only transform/opacity CSS keyframes and pauses cleanly when fxQuality === 'light'.
 */
export function BoardAtmosphere({ themeId, fxQuality }: BoardAtmosphereProps) {
  const pausedClass = fxQuality === 'light' ? 'atmosphere-paused' : '';

  if (themeId === 'world_tour') {
    return (
      <div
        className={`pointer-events-none absolute inset-0 overflow-hidden rounded-xl sm:rounded-2xl ${pausedClass}`}
        aria-hidden="true"
      >
        {/* Rotating subtle golden globe latitude rings */}
        <div className="atmosphere-spin absolute left-1/2 top-1/2 -ml-28 -mt-28 sm:-ml-44 sm:-mt-44 h-56 w-56 sm:h-88 sm:w-88 opacity-20">
          <svg viewBox="0 0 240 240" className="h-full w-full" fill="none">
            <circle cx="120" cy="120" r="106" stroke="#fde68a" strokeWidth="1.2" strokeDasharray="6 8" />
            <ellipse cx="120" cy="120" rx="106" ry="44" stroke="#5eead4" strokeWidth="1" strokeDasharray="4 6" />
            <ellipse cx="120" cy="120" rx="44" ry="106" stroke="#38bdf8" strokeWidth="1" strokeDasharray="4 6" />
          </svg>
        </div>

        {/* Soft drifting high-altitude clouds */}
        <div className="atmosphere-drift absolute top-[12%] -left-12 h-8 w-28 sm:h-11 sm:w-40 rounded-full bg-white/[0.06] blur-md" />
        <div
          className="atmosphere-drift absolute bottom-[18%] -left-16 h-7 w-24 sm:h-10 sm:w-36 rounded-full bg-sky-200/[0.07] blur-md"
          style={{ animationDelay: '-7s', animationDuration: '20s' }}
        />

        {/* Tiny golden airplane light trail sweeping diagonally */}
        {fxQuality === 'full' && (
          <div className="atmosphere-flight absolute left-0 top-[24%] flex items-center gap-1 opacity-55">
            <span className="h-[1.5px] w-10 sm:w-14 bg-gradient-to-r from-transparent via-amber-200/60 to-amber-100 rounded-full" />
            <span className="text-[10px] sm:text-xs drop-shadow-[0_0_6px_rgba(253,224,71,0.9)]">✈️</span>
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
        {/* Slowly rotating arcane rune circle */}
        <div className="atmosphere-spin absolute left-1/2 top-1/2 -ml-32 -mt-32 sm:-ml-48 sm:-mt-48 h-64 w-64 sm:h-96 sm:w-96 opacity-30">
          <svg viewBox="0 0 260 260" className="h-full w-full" fill="none">
            <circle cx="130" cy="130" r="118" stroke="#c084fc" strokeWidth="1.2" strokeDasharray="3 7" />
            <circle cx="130" cy="130" r="94" stroke="#34d399" strokeWidth="1" strokeDasharray="10 6" />
            <polygon points="130,22 224,184 36,184" stroke="#fbbf24" strokeOpacity="0.4" strokeWidth="1" />
            <polygon points="130,238 224,76 36,76" stroke="#c084fc" strokeOpacity="0.35" strokeWidth="1" />
          </svg>
        </div>

        {/* Enchanted forest mist bands */}
        <div className="atmosphere-drift absolute bottom-[10%] -left-14 h-12 w-40 sm:h-16 sm:w-56 rounded-full bg-emerald-400/10 blur-xl" />
        <div
          className="atmosphere-drift absolute top-[14%] -left-12 h-10 w-32 sm:h-14 sm:w-48 rounded-full bg-purple-400/12 blur-xl"
          style={{ animationDelay: '-5s', animationDuration: '19s' }}
        />

        {/* Floating mana wisps */}
        {fxQuality === 'full' && (
          <>
            <span
              className="atmosphere-float-up absolute left-[18%] bottom-6 h-2 w-2 rounded-full bg-emerald-300 shadow-[0_0_10px_#34d399]"
              style={{ animationDelay: '0s' }}
            />
            <span
              className="atmosphere-float-up absolute left-[46%] bottom-4 h-1.5 w-1.5 rounded-full bg-amber-300 shadow-[0_0_10px_#fbbf24]"
              style={{ animationDelay: '-2.2s', animationDuration: '6.5s' }}
            />
            <span
              className="atmosphere-float-up absolute left-[76%] bottom-8 h-2 w-2 rounded-full bg-purple-300 shadow-[0_0_10px_#c084fc]"
              style={{ animationDelay: '-4.1s', animationDuration: '7.5s' }}
            />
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
        {/* Perspective neon cyber grid */}
        <div
          className="atmosphere-pulse absolute inset-0 opacity-25"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(34,211,238,0.22) 1px, transparent 1px), linear-gradient(to bottom, rgba(236,72,153,0.18) 1px, transparent 1px)',
            backgroundSize: '26px 26px',
          }}
        />

        {/* Rotating holographic scanner reticle */}
        <div className="atmosphere-spin absolute left-1/2 top-1/2 -ml-28 -mt-28 sm:-ml-44 sm:-mt-44 h-56 w-56 sm:h-88 sm:w-88 opacity-30">
          <svg viewBox="0 0 240 240" className="h-full w-full" fill="none">
            <circle cx="120" cy="120" r="102" stroke="#22d3ee" strokeWidth="1.2" strokeDasharray="18 8 4 8" />
            <circle cx="120" cy="120" r="78" stroke="#ec4899" strokeWidth="1" strokeDasharray="6 10" />
            <path d="M120 10v16M120 214v16M10 120h16M214 120h16" stroke="#a3e635" strokeWidth="1.6" />
          </svg>
        </div>

        {/* Flying horizontal data packets */}
        {fxQuality === 'full' && (
          <>
            <span
              className="atmosphere-data-stream absolute top-[22%] left-0 h-[2px] w-14 sm:w-20 rounded-full bg-gradient-to-r from-transparent via-cyan-300 to-lime-300"
              style={{ animationDelay: '0s' }}
            />
            <span
              className="atmosphere-data-stream absolute top-[72%] left-0 h-[2px] w-16 sm:w-24 rounded-full bg-gradient-to-r from-transparent via-fuchsia-400 to-cyan-300"
              style={{ animationDelay: '-2.8s', animationDuration: '5.5s' }}
            />
          </>
        )}
      </div>
    );
  }

  // western
  return (
    <div
      className={`pointer-events-none absolute inset-0 overflow-hidden rounded-xl sm:rounded-2xl ${pausedClass}`}
      aria-hidden="true"
    >
      {/* Warm desert sunset glow */}
      <div
        className="atmosphere-pulse absolute left-1/2 top-[28%] -translate-x-1/2 -translate-y-1/2 h-40 w-40 sm:h-60 sm:w-60 rounded-full opacity-35 blur-2xl"
        style={{ background: 'radial-gradient(circle, rgba(251,146,60,0.65) 0%, transparent 70%)' }}
      />

      {/* Subtle cactus & canyon horizon + frontier compass */}
      <svg
        viewBox="0 0 400 400"
        className="absolute inset-0 h-full w-full opacity-20"
        fill="none"
      >
        <path
          d="M0 330l58-28 52 18 74-36 70 28 66-22 80 34v76H0v-70Z"
          fill="#fbbf24"
          fillOpacity="0.16"
        />
        {/* Minimal saguaro cactus silhouettes */}
        <path
          d="M48 314v-32m0 14h-8v-10m8 14h8v-12M348 312v-36m0 16h-9v-11m9 15h9v-10"
          stroke="#fde68a"
          strokeWidth="3.2"
          strokeLinecap="round"
          strokeOpacity="0.55"
        />
      </svg>

      {/* Slowly spinning sheriff compass star */}
      <div className="atmosphere-spin absolute left-1/2 top-1/2 -ml-28 -mt-28 sm:-ml-44 sm:-mt-44 h-56 w-56 sm:h-88 sm:w-88 opacity-18">
        <svg viewBox="0 0 240 240" className="h-full w-full" fill="none">
          <circle cx="120" cy="120" r="102" stroke="#fbbf24" strokeWidth="1.2" strokeDasharray="5 7" />
          <path d="M120 12l8 22h-16l8-22ZM120 228l8-22h-16l8 22Z" fill="#fde68a" fillOpacity="0.5" />
        </svg>
      </div>

      {/* Golden canyon dust particles drifting across */}
      {fxQuality === 'full' && (
        <>
          <div className="atmosphere-drift absolute top-[28%] -left-14 h-7 w-28 sm:h-10 sm:w-44 rounded-full bg-amber-300/[0.08] blur-md" />
          <span
            className="atmosphere-float-up absolute left-[24%] bottom-6 h-1.5 w-1.5 rounded-full bg-amber-200/80 shadow-[0_0_6px_#fde68a]"
            style={{ animationDelay: '-1s' }}
          />
          <span
            className="atmosphere-float-up absolute left-[72%] bottom-5 h-1.5 w-1.5 rounded-full bg-orange-300/80 shadow-[0_0_6px_#fdba74]"
            style={{ animationDelay: '-3.5s', animationDuration: '7s' }}
          />
        </>
      )}
    </div>
  );
}
