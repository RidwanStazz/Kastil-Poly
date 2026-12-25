import React, { useEffect, useState } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { useTheme } from '../context/ThemeContext';
import { ArcadeWorldBackdrop } from './BoardAtmosphere';
import { KastilPolyLogo } from './KastilPolyLogo';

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
  const { themeId } = useTheme();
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
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center transition-opacity duration-300 cursor-pointer overflow-hidden ${
        fadingOut ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      <ArcadeWorldBackdrop themeId={themeId} fxQuality="full" />

      <div className="animate-splash-in relative z-10 overflow-hidden rounded-[34px] arcade-modal px-10 py-9 sm:px-14 sm:py-11">
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="animate-gold-shimmer h-full w-1/3 bg-gradient-to-r from-transparent via-amber-200/40 to-transparent" />
        </div>

        <div className="relative flex flex-col items-center gap-3">
          <KastilPolyLogo size="lg" showByline={false} />

          <div className="mt-1 flex items-center gap-2 rounded-full border-2 border-[#a86a1f] bg-gradient-to-b from-[#fffef7] to-[#f4dfb6] px-4 py-1 shadow-[0_3px_0_#7c4711]">
            <span className="text-sm font-black tracking-[0.2em] text-[#5c3009]">
              MARK ONE
            </span>
          </div>
          <div className="text-[10.5px] font-extrabold tracking-[0.24em] text-[#8a4f13] uppercase">
            {t.splashSub}
          </div>
        </div>
      </div>
    </button>
  );
}
