import React from 'react';

interface KastilPolyLogoProps {
  size?: 'xs' | 'sm' | 'md' | 'lg';
  showByline?: boolean;
  className?: string;
}

export const KastilPolyLogo: React.FC<KastilPolyLogoProps> = ({
  size = 'md',
  showByline = true,
  className = '',
}) => {
  const styles =
    size === 'xs'
      ? {
          crown: 'h-4 w-6 -mb-1',
          text: 'text-[17px] leading-none tracking-tight',
          byline: 'text-[8px] px-2 py-[1px] -mt-0.5',
        }
      : size === 'sm'
        ? {
            crown: 'h-5 w-7 -mb-1',
            text: 'text-[21px] sm:text-[24px] leading-none tracking-tight',
            byline: 'text-[9px] px-2.5 py-[1.5px] -mt-0.5',
          }
        : size === 'lg'
          ? {
              crown: 'h-10 w-14 -mb-2',
              text: 'text-[44px] sm:text-[54px] leading-[0.95] tracking-tight',
              byline: 'text-[11px] sm:text-xs px-4 py-1 mt-0.5',
            }
          : {
              crown: 'h-7 w-10 -mb-1.5',
              text: 'text-[30px] sm:text-[34px] leading-none tracking-tight',
              byline: 'text-[10px] px-3 py-0.5 mt-0.5',
            };

  return (
    <div className={`inline-flex flex-col items-center select-none ${className}`}>
      {/* Golden 3D Crown */}
      <div className="relative flex items-center justify-center">
        <svg
          viewBox="0 0 64 38"
          className={`${styles.crown} drop-shadow-[0_3px_0_rgba(124,45,18,0.85)]`}
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="kpCrownGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#fff7ae" />
              <stop offset="48%" stopColor="#facc15" />
              <stop offset="100%" stopColor="#d97706" />
            </linearGradient>
          </defs>
          <path
            d="M8 31 L4 11 L20 20 L32 4 L44 20 L60 11 L56 31 Z"
            fill="url(#kpCrownGrad)"
            stroke="#7c2d12"
            strokeWidth="3.2"
            strokeLinejoin="round"
          />
          <rect x="8" y="27" width="48" height="7" rx="3.5" fill="#f59e0b" stroke="#7c2d12" strokeWidth="2.8" />
          <circle cx="32" cy="19" r="3.8" fill="#ef4444" stroke="#fef08a" strokeWidth="1.4" />
          <circle cx="17" cy="22" r="2.5" fill="#38bdf8" stroke="#fef08a" strokeWidth="1" />
          <circle cx="47" cy="22" r="2.5" fill="#22c55e" stroke="#fef08a" strokeWidth="1" />
        </svg>
        {size === 'lg' && (
          <>
            <span className="pointer-events-none absolute -left-5 top-2 text-lg text-yellow-200 drop-shadow-[0_1px_2px_rgba(124,45,18,0.8)]">
              ✦
            </span>
            <span className="pointer-events-none absolute -right-5 top-3 text-base text-white drop-shadow-[0_1px_2px_rgba(124,45,18,0.8)]">
              ✦
            </span>
          </>
        )}
      </div>

      {/* 3D Golden Text */}
      <span className={`arcade-title-3d ${styles.text} whitespace-nowrap`}>
        Kastil Poly
      </span>

      {/* Warm cream "by MARK ONE" ribbon */}
      {showByline && (
        <span
          className={`inline-flex items-center justify-center rounded-full border-2 border-[#a86a1f] bg-gradient-to-b from-[#fffef7] to-[#f4dfb6] font-extrabold uppercase tracking-[0.14em] text-[#5c3009] shadow-[0_2px_0_#7c4711,0_4px_8px_rgba(15,23,42,0.25)] ${styles.byline}`}
        >
          by MARK ONE
        </span>
      )}
    </div>
  );
};
