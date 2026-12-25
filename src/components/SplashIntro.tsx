import React, { useEffect, useState } from 'react';
import { useLanguage } from '../context/LanguageContext';

interface SplashIntroProps {
  onDone: () => void;
}

const SPLASH_KEY = 'kp_markone_splash_seen';

export function shouldShowSplash(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') return false;
    if (window.sessionStorage.getItem(SPLASH_KEY) === '1') return false;
    return true;
  } catch {
    return false;
  }
}

export function markSplashSeen(): void {
  try {
    window.sessionStorage.setItem(SPLASH_KEY, '1');
  } catch {
    // ignore storage errors
  }
}

export function SplashIntro({ onDone }: SplashIntroProps) {
  const { t } = useLanguage();
  const [fadingOut, setFadingOut] = useState(false);

  const triggerDismiss = () => {
    setFadingOut(true);
    markSplashSeen();
    window.setTimeout(onDone, 280);
  };

  useEffect(() => {
    const fadeTimer = window.setTimeout(() => {
      setFadingOut(true);
      markSplashSeen();
    }, 1050);
    const doneTimer = window.setTimeout(() => {
      onDone();
    }, 1350);
    return () => {
      window.clearTimeout(fadeTimer);
      window.clearTimeout(doneTimer);
    };
  }, [onDone]);

  return (
    <button
      type="button"
      onClick={triggerDismiss}
      aria-label="MARK ONE"
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center bg-gradient-to-br from-[#1a2234] via-[#0f1626] to-[#070b14] transition-opacity duration-300 cursor-pointer ${
        fadingOut ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      {/* Ambient gold & slate glow */}
      <div className="pointer-events-none absolute h-72 w-72 rounded-full bg-amber-400/18 blur-3xl" />
      <div className="pointer-events-none absolute translate-x-24 -translate-y-16 h-60 w-60 rounded-full bg-sky-400/12 blur-3xl" />

      <div className="animate-splash-in relative overflow-hidden rounded-[32px] border border-amber-300/45 bg-white/[0.08] backdrop-blur-2xl px-12 py-10 shadow-[0_30px_90px_rgba(0,0,0,0.75),0_0_50px_rgba(245,196,81,0.18)]">
        {/* Diagonal gold shimmer sweep */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="animate-gold-shimmer h-full w-1/3 bg-gradient-to-r from-transparent via-amber-200/20 to-transparent" />
        </div>

        <div className="relative flex flex-col items-center">
          {/* Elegant M1 SVG Monogram */}
          <div className="mb-4 flex h-20 w-20 items-center justify-center rounded-2xl border border-amber-300/50 bg-gradient-to-br from-amber-300/20 via-amber-500/10 to-slate-900/60 shadow-[0_8px_28px_rgba(245,196,81,0.3)]">
            <svg viewBox="0 0 64 64" className="h-12 w-12" fill="none" aria-hidden="true">
              <defs>
                <linearGradient id="m1Gold" x1="8" y1="12" x2="56" y2="52" gradientUnits="userSpaceOnUse">
                  <stop stopColor="#fef3c7" />
                  <stop offset="0.5" stopColor="#f59e0b" />
                  <stop offset="1" stopColor="#b45309" />
                </linearGradient>
              </defs>
              {/* M */}
              <path
                d="M10 47V17h7l9 15 9-15h7v30h-6.5V28.5L26 43.5l-9.5-15V47H10Z"
                fill="url(#m1Gold)"
              />
              {/* 1 */}
              <path
                d="M46.5 22.5 42 25.5v-5.3l6.2-3.7H54V47h-7.5V22.5Z"
                fill="url(#m1Gold)"
              />
            </svg>
          </div>

          <div className="text-2xl font-extrabold tracking-[0.26em] text-white">
            MARK ONE
          </div>
          <div className="mt-1.5 text-[10px] font-bold tracking-[0.3em] text-amber-300/90 uppercase">
            {t.splashSub}
          </div>
        </div>
      </div>
    </button>
  );
}
