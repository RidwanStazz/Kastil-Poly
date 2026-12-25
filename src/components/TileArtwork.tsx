import React from 'react';
import { BuildingLevel } from '../data/boardData';

/**
 * Crisp colored vector illustrations for all 18 World Tour & Nusantara cities,
 * 6 special/corner tiles, 3D building levels, and the center board felt & Chaos Deck.
 */

export function CityLandmarkArt({ tileIndex }: { tileIndex: number }) {
  switch (tileIndex) {
    // 1: Hanoi — One Pillar Pagoda & Golden Lotus Roof
    case 1:
      return (
        <svg viewBox="0 0 48 36" className="h-full w-full drop-shadow-sm" fill="none" aria-hidden="true">
          <ellipse cx="24" cy="31" rx="15" ry="3.2" fill="#0ea5e9" fillOpacity="0.45" />
          <rect x="21.5" y="21" width="5" height="10" rx="1" fill="#cbd5e1" />
          <rect x="13" y="15" width="22" height="7" rx="1.5" fill="#d97706" stroke="#fef3c7" strokeWidth="1" />
          <path d="M9 16c4-1 7-4 15-4s11 3 15 4l-3-4H12l-3 4Z" fill="#f59e0b" stroke="#fef3c7" strokeWidth="1" strokeLinejoin="round" />
          <path d="M13 11.5c3.5-1.2 6.5-3.5 11-5 4.5 1.5 7.5 3.8 11 5H13Z" fill="#fbbf24" stroke="#fffbeb" strokeWidth="1" strokeLinejoin="round" />
          <circle cx="24" cy="5.5" r="1.8" fill="#fef08a" />
        </svg>
      );

    // 2: Manila — Iconic Colorful Jeepney & Fort Arch
    case 2:
      return (
        <svg viewBox="0 0 48 36" className="h-full w-full drop-shadow-sm" fill="none" aria-hidden="true">
          <rect x="8" y="29" width="32" height="3" rx="1.5" fill="#0f172a" fillOpacity="0.45" />
          <path d="M10 15c0-2.5 2-4 4.5-4H31c3 0 6 2.5 6.8 6l1.2 5.5c.3 1.5-.8 3-2.4 3H10V15Z" fill="#06b6d4" stroke="#ecfeff" strokeWidth="1.2" />
          <rect x="10" y="19" width="28" height="3.5" fill="#f43f5e" />
          <rect x="13" y="13" width="6" height="4.5" rx="1" fill="#bae6fd" />
          <rect x="21" y="13" width="6" height="4.5" rx="1" fill="#bae6fd" />
          <path d="M29 13h5l2 4.5h-7V13Z" fill="#fde68a" />
          <circle cx="15.5" cy="27" r="3.6" fill="#1e293b" stroke="#e2e8f0" strokeWidth="1.2" />
          <circle cx="32.5" cy="27" r="3.6" fill="#1e293b" stroke="#e2e8f0" strokeWidth="1.2" />
          <circle cx="37.5" cy="22" r="1.4" fill="#fef08a" />
        </svg>
      );

    // 4: Bangkok — Golden Wat Arun Chedi Spire
    case 4:
      return (
        <svg viewBox="0 0 48 36" className="h-full w-full drop-shadow-sm" fill="none" aria-hidden="true">
          <path d="M10 31h28l-2-4H12l-2 4Z" fill="#b45309" stroke="#fef3c7" strokeWidth="1" />
          <path d="M14 27h20l-2.5-5h-15L14 27Z" fill="#d97706" stroke="#fef3c7" strokeWidth="1" />
          <path d="M17.5 22h13L28 15h-8l-2.5 7Z" fill="#f59e0b" stroke="#fef3c7" strokeWidth="1" />
          <path d="M20.5 15h7L24 4.5 20.5 15Z" fill="#fde047" stroke="#fffbeb" strokeWidth="1" strokeLinejoin="round" />
          <rect x="22.3" y="23" width="3.4" height="4" rx="1" fill="#78350f" />
          <circle cx="24" cy="3.8" r="1.4" fill="#fef9c3" />
        </svg>
      );

    // 5: KL — Petronas Twin Towers & Skybridge
    case 5:
      return (
        <svg viewBox="0 0 48 36" className="h-full w-full drop-shadow-sm" fill="none" aria-hidden="true">
          <rect x="19" y="18.5" width="10" height="2.4" rx="0.8" fill="#e2e8f0" />
          <path d="M12 31V14l2.5-4 1-5 1 5 2.5 4v17H12Z" fill="#34d399" stroke="#ecfdf5" strokeWidth="1" strokeLinejoin="round" />
          <path d="M29 31V14l2.5-4 1-5 1 5 2.5 4v17H29Z" fill="#34d399" stroke="#ecfdf5" strokeWidth="1" strokeLinejoin="round" />
          <path d="M13.5 16h4M13.5 20h4M13.5 24h4M30.5 16h4M30.5 20h4M30.5 24h4" stroke="#065f46" strokeWidth="1" strokeLinecap="round" />
          <rect x="9" y="30" width="30" height="2.5" rx="1" fill="#047857" />
        </svg>
      );

    // 6: Taipei — Taipei 101 Stacked Bamboo Pagoda
    case 6:
      return (
        <svg viewBox="0 0 48 36" className="h-full w-full drop-shadow-sm" fill="none" aria-hidden="true">
          <path d="M24 3v5" stroke="#fde047" strokeWidth="1.5" strokeLinecap="round" />
          <rect x="20.5" y="7.5" width="7" height="4" rx="0.8" fill="#2dd4bf" stroke="#ccfbf1" strokeWidth="0.9" />
          <path d="M18.5 12h11l-1 4.5h-9l-1-4.5Z" fill="#14b8a6" stroke="#ccfbf1" strokeWidth="0.9" />
          <path d="M17.5 16.5h13l-1 4.5h-11l-1-4.5Z" fill="#10b981" stroke="#ccfbf1" strokeWidth="0.9" />
          <path d="M16.5 21h15l-1 4.5h-13l-1-4.5Z" fill="#0d9488" stroke="#ccfbf1" strokeWidth="0.9" />
          <path d="M15 25.5h18l1.5 6H13.5l1.5-6Z" fill="#0f766e" stroke="#99f6e4" strokeWidth="1" />
          <circle cx="24" cy="19" r="1.4" fill="#fde047" />
        </svg>
      );

    // 8: Seoul — Namsan Tower & Observatory Deck
    case 8:
      return (
        <svg viewBox="0 0 48 36" className="h-full w-full drop-shadow-sm" fill="none" aria-hidden="true">
          <path d="M12 31c3-4 7.5-6 12-6s9 2 12 6H12Z" fill="#059669" />
          <path d="M24 3.5v6.5" stroke="#f8fafc" strokeWidth="1.6" strokeLinecap="round" />
          <rect x="22" y="13.5" width="4" height="14.5" rx="1" fill="#cbd5e1" stroke="#f8fafc" strokeWidth="0.9" />
          <rect x="16.5" y="10" width="15" height="4.8" rx="2" fill="#38bdf8" stroke="#f0f9ff" strokeWidth="1" />
          <rect x="18" y="11.5" width="12" height="1.5" rx="0.75" fill="#fef08a" />
        </svg>
      );

    // 9: Cairo — Golden Pyramids & Desert Sun
    case 9:
      return (
        <svg viewBox="0 0 48 36" className="h-full w-full drop-shadow-sm" fill="none" aria-hidden="true">
          <circle cx="35.5" cy="9.5" r="4" fill="#fde047" fillOpacity="0.9" />
          <path d="M6 29L18.5 9.5 31 29H6Z" fill="#f59e0b" stroke="#fef3c7" strokeWidth="1" strokeLinejoin="round" />
          <path d="M18.5 9.5L31 29h-9.5L18.5 9.5Z" fill="#b45309" fillOpacity="0.55" />
          <path d="M24 29l8-12.5L41 29H24Z" fill="#fbbf24" stroke="#fef3c7" strokeWidth="1" strokeLinejoin="round" />
          <path d="M32 16.5L41 29h-5.5L32 16.5Z" fill="#d97706" fillOpacity="0.6" />
        </svg>
      );

    // 11: Athena — Classical Parthenon Temple
    case 11:
      return (
        <svg viewBox="0 0 48 36" className="h-full w-full drop-shadow-sm" fill="none" aria-hidden="true">
          <path d="M9 13.5L24 6l15 7.5H9Z" fill="#fde68a" stroke="#fffbeb" strokeWidth="1" strokeLinejoin="round" />
          <rect x="11" y="13.5" width="26" height="2.4" fill="#f59e0b" />
          <rect x="13" y="16" width="3" height="11" rx="0.6" fill="#f8fafc" />
          <rect x="19" y="16" width="3" height="11" rx="0.6" fill="#f8fafc" />
          <rect x="26" y="16" width="3" height="11" rx="0.6" fill="#f8fafc" />
          <rect x="32" y="16" width="3" height="11" rx="0.6" fill="#f8fafc" />
          <rect x="9" y="27" width="30" height="3.5" rx="1" fill="#e2e8f0" />
        </svg>
      );

    // 13: Istanbul — Blue Mosque Domes & Minarets
    case 13:
      return (
        <svg viewBox="0 0 48 36" className="h-full w-full drop-shadow-sm" fill="none" aria-hidden="true">
          <rect x="9.5" y="10" width="2.4" height="20" rx="1" fill="#e2e8f0" />
          <path d="M9.5 10l1.2-3.5 1.2 3.5H9.5Z" fill="#fbbf24" />
          <rect x="36.1" y="10" width="2.4" height="20" rx="1" fill="#e2e8f0" />
          <path d="M36.1 10l1.2-3.5 1.2 3.5h-2.4Z" fill="#fbbf24" />
          <path d="M14 21c0-6 4.5-10.5 10-10.5S34 15 34 21H14Z" fill="#38bdf8" stroke="#e0f2fe" strokeWidth="1" />
          <path d="M24 7.5v3" stroke="#fde047" strokeWidth="1.4" strokeLinecap="round" />
          <rect x="12" y="21" width="24" height="9" rx="1.5" fill="#bae6fd" stroke="#f0f9ff" strokeWidth="0.9" />
          <rect x="21.5" y="24" width="5" height="6" rx="2.2" fill="#0369a1" />
        </svg>
      );

    // 15: Roma — Colosseum Arches
    case 15:
      return (
        <svg viewBox="0 0 48 36" className="h-full w-full drop-shadow-sm" fill="none" aria-hidden="true">
          <path d="M8 29V15.5c0-1 .8-1.8 1.8-1.8h17c4 0 8.5 2.4 12.2 6.8V29H8Z" fill="#fb923c" stroke="#ffedd5" strokeWidth="1" strokeLinejoin="round" />
          <path d="M8 21h31" stroke="#c2410c" strokeWidth="1.2" />
          <rect x="11.5" y="16" width="3" height="4" rx="1.4" fill="#431407" />
          <rect x="17" y="16" width="3" height="4" rx="1.4" fill="#431407" />
          <rect x="22.5" y="16" width="3" height="4" rx="1.4" fill="#431407" />
          <rect x="11.5" y="23" width="3" height="4.5" rx="1.4" fill="#431407" />
          <rect x="17" y="23" width="3" height="4.5" rx="1.4" fill="#431407" />
          <rect x="22.5" y="23" width="3" height="4.5" rx="1.4" fill="#431407" />
          <rect x="28" y="23" width="3" height="4.5" rx="1.4" fill="#431407" />
          <rect x="6.5" y="28.5" width="35" height="2.5" rx="1" fill="#fed7aa" />
        </svg>
      );

    // 16: Paris — Glowing Eiffel Tower
    case 16:
      return (
        <svg viewBox="0 0 48 36" className="h-full w-full drop-shadow-sm" fill="none" aria-hidden="true">
          <path d="M24 3.5v4" stroke="#fde047" strokeWidth="1.6" strokeLinecap="round" />
          <path d="M22.2 7.5h3.6L28 19l6.5 11.5h-5l-2.8-5c-1.5-2.2-3.9-2.2-5.4 0l-2.8 5h-5L20 19l2.2-11.5Z" fill="#f59e0b" stroke="#fef3c7" strokeWidth="1" strokeLinejoin="round" />
          <path d="M19.2 19.5h9.6M17.5 24.5h13" stroke="#fffbeb" strokeWidth="1.1" strokeLinecap="round" />
          <circle cx="24" cy="13.5" r="1.3" fill="#fef08a" />
        </svg>
      );

    // 18: London — Big Ben Clock Tower
    case 18:
      return (
        <svg viewBox="0 0 48 36" className="h-full w-full drop-shadow-sm" fill="none" aria-hidden="true">
          <path d="M24 3.5l4.2 8.5h-8.4L24 3.5Z" fill="#fb7185" stroke="#ffe4e6" strokeWidth="0.9" strokeLinejoin="round" />
          <rect x="18.5" y="12" width="11" height="19" rx="1" fill="#eab308" stroke="#fef9c3" strokeWidth="1" />
          <circle cx="24" cy="17.5" r="3.6" fill="#fffbeb" stroke="#78350f" strokeWidth="1" />
          <path d="M24 15.6v2l1.4 1" stroke="#0f172a" strokeWidth="1.1" strokeLinecap="round" />
          <path d="M21 24v5M24 24v5M27 24v5" stroke="#854d0e" strokeWidth="1" strokeLinecap="round" />
        </svg>
      );

    // 19: Dubai — Burj Khalifa Needle
    case 19:
      return (
        <svg viewBox="0 0 48 36" className="h-full w-full drop-shadow-sm" fill="none" aria-hidden="true">
          <path d="M24 2.5v6" stroke="#e0e7ff" strokeWidth="1.5" strokeLinecap="round" />
          <path d="M22.5 8.5h3L27 16l2.5 6.5L33 31H15l3.5-8.5L21 16l1.5-7.5Z" fill="#a78bfa" stroke="#ede9fe" strokeWidth="1" strokeLinejoin="round" />
          <path d="M24 8.5V31" stroke="#f5f3ff" strokeWidth="1" strokeOpacity="0.85" />
          <circle cx="13" cy="11" r="1.2" fill="#fde047" />
          <circle cx="35" cy="9" r="1" fill="#67e8f9" />
        </svg>
      );

    // 20: New York — Statue of Liberty Torch & Crown
    case 20:
      return (
        <svg viewBox="0 0 48 36" className="h-full w-full drop-shadow-sm" fill="none" aria-hidden="true">
          <circle cx="33" cy="7.5" r="2.6" fill="#fbbf24" />
          <path d="M33 4.5l1 2.2-2.2 0 .8-2.2Z" fill="#fef08a" />
          <path d="M31.5 10l1.5 7.5-3.5 3.5" stroke="#34d399" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M18 14l2-4 2 3 2-3.5 2 3.5 2-3 2 4" stroke="#6ee7b7" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="24" cy="15.5" r="4" fill="#34d399" stroke="#ecfdf5" strokeWidth="0.9" />
          <path d="M17 31l2.5-11h9L31 31H17Z" fill="#10b981" stroke="#d1fae5" strokeWidth="1" strokeLinejoin="round" />
        </svg>
      );

    // 22: Tokyo — Red-White Tokyo Tower & Sakura
    case 22:
      return (
        <svg viewBox="0 0 48 36" className="h-full w-full drop-shadow-sm" fill="none" aria-hidden="true">
          <path d="M24 3v5" stroke="#f8fafc" strokeWidth="1.5" strokeLinecap="round" />
          <path d="M22.5 8h3l5.5 22.5h-4.5l-2.5-4.5-2.5 4.5H17L22.5 8Z" fill="#f43f5e" stroke="#ffe4e6" strokeWidth="1" strokeLinejoin="round" />
          <rect x="20.5" y="15.5" width="7" height="2.6" rx="0.8" fill="#f8fafc" />
          <rect x="18.8" y="22.5" width="10.4" height="2.4" rx="0.8" fill="#f8fafc" />
          <circle cx="12" cy="11" r="2.2" fill="#f9a8d4" />
          <circle cx="36" cy="14" r="1.8" fill="#fbcfe8" />
        </svg>
      );

    // 23: Bandung — Gedung Sate Landmark
    case 23:
      return (
        <svg viewBox="0 0 48 36" className="h-full w-full drop-shadow-sm" fill="none" aria-hidden="true">
          <path d="M24 4v7" stroke="#fde047" strokeWidth="1.6" strokeLinecap="round" />
          <circle cx="24" cy="6.2" r="1.2" fill="#fef08a" />
          <path d="M18 14.5L24 10l6 4.5H18Z" fill="#eab308" stroke="#fef9c3" strokeWidth="0.9" strokeLinejoin="round" />
          <rect x="10" y="18.5" width="28" height="11.5" rx="1.2" fill="#f8fafc" stroke="#fef08a" strokeWidth="1" />
          <rect x="19" y="14.5" width="10" height="15.5" fill="#fde68a" stroke="#f59e0b" strokeWidth="0.8" />
          <rect x="21.5" y="21" width="5" height="9" rx="2.5" fill="#92400e" />
          <path d="M13 22h3v5h-3zM32 22h3v5h-3z" fill="#64748b" />
        </svg>
      );

    // 25: Jakarta — Monas Monument with Golden Flame
    case 25:
      return (
        <svg viewBox="0 0 48 36" className="h-full w-full drop-shadow-sm" fill="none" aria-hidden="true">
          <path d="M24 3.5c2 2.4 2.6 4.5 1.2 6.2-.5.6-1.9.6-2.4 0-1.4-1.7-.8-3.8 1.2-6.2Z" fill="#fbbf24" stroke="#fef9c3" strokeWidth="0.9" />
          <path d="M21.8 10h4.4l1.4 13.5h-7.2L21.8 10Z" fill="#f8fafc" stroke="#e2e8f0" strokeWidth="1" />
          <path d="M14.5 23.5h19l-2.5 4H17l-2.5-4Z" fill="#cbd5e1" stroke="#f8fafc" strokeWidth="0.9" />
          <rect x="11" y="27.5" width="26" height="3.5" rx="1" fill="#eab308" />
        </svg>
      );

    // 27: Bali — Candi Bentar Split Gate & Ocean Wave
    case 27:
      return (
        <svg viewBox="0 0 48 36" className="h-full w-full drop-shadow-sm" fill="none" aria-hidden="true">
          <circle cx="24" cy="14" r="5" fill="#fde047" fillOpacity="0.9" />
          <path d="M10 27V13l4-4 3.5 3.5V27H10Z" fill="#f59e0b" stroke="#fef3c7" strokeWidth="1" strokeLinejoin="round" />
          <path d="M38 27V13l-4-4-3.5 3.5V27H38Z" fill="#f59e0b" stroke="#fef3c7" strokeWidth="1" strokeLinejoin="round" />
          <path d="M7 29c4-2.5 8-2.5 12 0s8 2.5 12 0 7-2.5 10 0" stroke="#38bdf8" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );

    default:
      return null;
  }
}

export function SpecialTileArt({
  type,
}: {
  type: 'start' | 'jail' | 'festival' | 'flight' | 'chaos' | 'tax';
}) {
  switch (type) {
    case 'start':
      return (
        <svg viewBox="0 0 48 34" className="h-full w-full drop-shadow-sm" fill="none" aria-hidden="true">
          <path d="M8 22h21v-5.5L40 24.5 29 32v-5.5H8V22Z" fill="#fde047" stroke="#fffbeb" strokeWidth="1.2" strokeLinejoin="round" />
          <rect x="13" y="4" width="2.4" height="17" rx="1" fill="#f8fafc" />
          <path d="M15.4 5h14l-3 4 3 4h-14V5Z" fill="#10b981" stroke="#d1fae5" strokeWidth="1" strokeLinejoin="round" />
        </svg>
      );

    case 'jail':
      return (
        <svg viewBox="0 0 48 34" className="h-full w-full drop-shadow-sm" fill="none" aria-hidden="true">
          <rect x="10" y="5" width="28" height="24" rx="4" fill="#1e293b" stroke="#94a3b8" strokeWidth="1.3" />
          <path d="M17 6v22M24 6v22M31 6v22" stroke="#cbd5e1" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M12 22L34 8" stroke="#64748b" strokeWidth="1.6" strokeLinecap="round" strokeOpacity="0.65" />
          <rect x="20" y="14" width="8" height="7" rx="1.5" fill="#f59e0b" stroke="#fef3c7" strokeWidth="1" />
          <path d="M21.8 14v-2a2.2 2.2 0 0 1 4.4 0v2" stroke="#fef3c7" strokeWidth="1.2" />
        </svg>
      );

    case 'festival':
      return (
        <svg viewBox="0 0 48 34" className="h-full w-full drop-shadow-sm" fill="none" aria-hidden="true">
          <path d="M24 4l2.2 5.2 5.5.5-4.2 3.7 1.3 5.4L24 16l-4.8 2.8 1.3-5.4-4.2-3.7 5.5-.5L24 4Z" fill="#fde047" stroke="#fffbeb" strokeWidth="1" strokeLinejoin="round" />
          <circle cx="11" cy="11" r="2.2" fill="#f472b6" />
          <circle cx="37" cy="10" r="2" fill="#38bdf8" />
          <path d="M9 28l5-8h20l5 8H9Z" fill="#a855f7" stroke="#f3e8ff" strokeWidth="1" strokeLinejoin="round" />
          <path d="M16 28v-4h16v4" fill="#fbbf24" fillOpacity="0.85" />
        </svg>
      );

    case 'flight':
      return (
        <svg viewBox="0 0 48 34" className="h-full w-full drop-shadow-sm" fill="none" aria-hidden="true">
          <path d="M8 25c2.5-2.2 5.5-2.2 8 0s5.5 2.2 8 0" stroke="#e0f2fe" strokeWidth="1.8" strokeLinecap="round" strokeOpacity="0.8" />
          <path d="M38 9.5c.8.8.4 2.5-1 3.9l-5.5 5.2 3 9.5-2.6 2-5.3-7-4.8 4.4.8 3.6-2 1.4-2.5-4.3-4.3-2.5 1.4-2 3.6.8 4.4-4.8-7-5.3 2-2.6 9.5 3 5.2-5.5c1.4-1.4 3.1-1.8 3.9-1Z" fill="#f8fafc" stroke="#38bdf8" strokeWidth="1.1" strokeLinejoin="round" />
        </svg>
      );

    case 'chaos':
      return (
        <svg viewBox="0 0 48 34" className="h-full w-full drop-shadow-sm" fill="none" aria-hidden="true">
          <path d="M27.5 3.5L13.5 18.5h9l-3 12L34.5 15.5h-9l2-12Z" fill="#fde047" stroke="#fffbeb" strokeWidth="1.2" strokeLinejoin="round" />
          <circle cx="12" cy="10" r="1.8" fill="#f472b6" />
          <circle cx="36" cy="23" r="1.8" fill="#67e8f9" />
        </svg>
      );

    case 'tax':
      return (
        <svg viewBox="0 0 48 34" className="h-full w-full drop-shadow-sm" fill="none" aria-hidden="true">
          <path d="M18 9h12l-2-3.5h-8L18 9Z" fill="#fbbf24" stroke="#fef3c7" strokeWidth="1" strokeLinejoin="round" />
          <path d="M14 14c0-3 3.5-5 10-5s10 2 10 5c2.2 3.5 3 7.5 2 11-.8 2.5-3.2 4-7.5 4h-9c-4.3 0-6.7-1.5-7.5-4-1-3.5-.2-7.5 2-11Z" fill="#f59e0b" stroke="#fef3c7" strokeWidth="1.1" />
          <circle cx="24" cy="20" r="4.5" fill="#78350f" fillOpacity="0.45" />
          <path d="M24 17v6M22 18.5h3c.8 0 1.2.4 1.2 1s-.4 1-1.2 1h-2c-.8 0-1.2.4-1.2 1s.4 1 1.2 1h3" stroke="#fef08a" strokeWidth="1.2" strokeLinecap="round" />
        </svg>
      );
  }
}

/** 3D-style miniature buildings rendered on owned property tiles */
export function BuildingModel3D({
  level,
  ownerColor,
}: {
  level: BuildingLevel;
  ownerColor: string;
}) {
  if (level === 0) {
    return (
      <span
        className="inline-flex h-3 w-3 items-center justify-center rounded-full border border-white/80 shadow-sm"
        style={{ backgroundColor: ownerColor }}
        aria-label="Lv.0"
      >
        <span className="h-1 w-1 rounded-full bg-white" />
      </span>
    );
  }

  if (level === 1) {
    return (
      <svg viewBox="0 0 24 20" className="h-3.5 w-4 sm:h-4 sm:w-4.5 drop-shadow-[0_2px_3px_rgba(0,0,0,0.65)]" fill="none" aria-label="Lv.1">
        <path d="M3 10L12 3l9 7H3Z" fill="#22c55e" stroke="#dcfce7" strokeWidth="1.2" strokeLinejoin="round" />
        <rect x="5.5" y="10" width="13" height="8" rx="1" fill="#f8fafc" stroke="#bbf7d0" strokeWidth="1" />
        <rect x="10.2" y="12.5" width="3.6" height="5.5" rx="0.8" fill="#15803d" />
      </svg>
    );
  }

  if (level === 2) {
    return (
      <svg viewBox="0 0 32 20" className="h-3.5 w-5.5 sm:h-4 sm:w-6.5 drop-shadow-[0_2px_3px_rgba(0,0,0,0.65)]" fill="none" aria-label="Lv.2">
        <path d="M2 10L8.5 4.5 15 10H2Z" fill="#38bdf8" stroke="#e0f2fe" strokeWidth="1.1" strokeLinejoin="round" />
        <rect x="4" y="10" width="9" height="8" rx="0.8" fill="#f8fafc" />
        <rect x="7" y="13" width="3" height="5" fill="#0284c7" />
        <path d="M17 10L23.5 4.5 30 10H17Z" fill="#0ea5e9" stroke="#e0f2fe" strokeWidth="1.1" strokeLinejoin="round" />
        <rect x="19" y="10" width="9" height="8" rx="0.8" fill="#f8fafc" />
        <rect x="22" y="13" width="3" height="5" fill="#0369a1" />
      </svg>
    );
  }

  if (level === 3) {
    return (
      <svg viewBox="0 0 28 22" className="h-4 w-5 sm:h-4.5 sm:w-6 drop-shadow-[0_2px_4px_rgba(0,0,0,0.7)]" fill="none" aria-label="Lv.3">
        <rect x="5" y="4" width="18" height="16" rx="2" fill="#f43f5e" stroke="#ffe4e6" strokeWidth="1.2" />
        <rect x="8.5" y="2" width="11" height="3" rx="1" fill="#fbbf24" />
        <rect x="8" y="7.5" width="3" height="3" rx="0.5" fill="#fef08a" />
        <rect x="12.5" y="7.5" width="3" height="3" rx="0.5" fill="#fef08a" />
        <rect x="17" y="7.5" width="3" height="3" rx="0.5" fill="#fef08a" />
        <rect x="8" y="12.5" width="3" height="3" rx="0.5" fill="#fef08a" />
        <rect x="17" y="12.5" width="3" height="3" rx="0.5" fill="#fef08a" />
        <rect x="12" y="14" width="4" height="6" rx="0.8" fill="#881337" />
      </svg>
    );
  }

  // Lv.4 LANDMARK: Golden Tower + Royal Crown
  return (
    <svg viewBox="0 0 30 24" className="h-4.5 w-5.5 sm:h-5 sm:w-6.5 drop-shadow-[0_0_8px_rgba(251,191,36,0.9)]" fill="none" aria-label="LANDMARK">
      <path d="M9 7l2.5-4 3.5 2.5L18.5 3 21 7H9Z" fill="#fef08a" stroke="#f59e0b" strokeWidth="0.9" strokeLinejoin="round" />
      <path d="M6 21V11l4-3.5h10L24 11v10H6Z" fill="#fbbf24" stroke="#fffbeb" strokeWidth="1.2" strokeLinejoin="round" />
      <rect x="12.2" y="13.5" width="5.6" height="7.5" rx="2.5" fill="#78350f" />
      <circle cx="15" cy="10.8" r="1.4" fill="#fef9c3" />
    </svg>
  );
}

/** Luxury Royal Emerald-Teal / Deep Sapphire center board felt with world map, gold compass corners & 3D Chaos Deck */
export function BoardCenterBackdrop({
  chaosDeckActive,
}: {
  chaosDeckActive?: boolean;
}) {
  return (
    <>
      {/* Royal Emerald-Teal -> Deep Sapphire felt table gradient */}
      <div
        className="pointer-events-none absolute inset-0 rounded-xl sm:rounded-2xl"
        style={{
          background:
            'radial-gradient(ellipse at 50% 44%, rgba(16, 120, 112, 0.42) 0%, rgba(11, 56, 74, 0.72) 52%, rgba(9, 25, 45, 0.94) 100%)',
        }}
      />

      {/* Fine geometric felt weave texture + subtle golden inner frame */}
      <div
        className="pointer-events-none absolute inset-0 rounded-xl sm:rounded-2xl opacity-25"
        style={{
          backgroundImage:
            'radial-gradient(rgba(255,255,255,0.16) 1px, transparent 1px)',
          backgroundSize: '14px 14px',
        }}
      />
      <div className="pointer-events-none absolute inset-2.5 sm:inset-3.5 rounded-lg sm:rounded-xl border border-amber-300/25 shadow-[inset_0_0_24px_rgba(0,0,0,0.45)]" />

      {/* Faint World Map Silhouette & Compass Corners + Subtle KASTIL POLY Crest */}
      <svg
        viewBox="0 0 400 400"
        className="pointer-events-none absolute inset-0 h-full w-full rounded-xl sm:rounded-2xl"
        fill="none"
        aria-hidden="true"
      >
        {/* Subtle stylized continents silhouette */}
        <g fill="#5eead4" fillOpacity="0.08">
          <path d="M52 132c14-14 38-18 54-8 14 8 18 26 8 38-8 10-20 12-22 24-2 10 8 18 18 22 10 4 14 18 6 28-8 10-24 12-30 2-6-10-2-22-12-32-12-12-30-16-32-34-2-16 0-30 10-40Z" />
          <path d="M166 106c22-10 52-6 66 8 14 12 28 6 48 10 22 4 44 18 44 38 0 18-16 32-32 32-12 0-18-8-28-6-10 2-12 16-6 26 6 10 4 24-8 30-12 6-26-2-32-16-6-14-4-28-14-36-12-10-30-8-40-20-12-14-16-54 2-66Z" />
          <path d="M298 226c16-6 34 2 40 16 6 14-4 30-18 34-14 4-32-4-34-18-2-14 0-26 12-32Z" />
        </g>

        {/* Gold Compass Corner Filigree */}
        <g stroke="#fcd34d" strokeOpacity="0.32" strokeWidth="1.4">
          <path d="M22 44V22h22M22 22l12 12" />
          <path d="M378 44V22h-22M378 22l-12 12" />
          <path d="M22 356v22h22M22 378l12-12" />
          <path d="M378 356v22h-22M378 378l-12-12" />
          <circle cx="200" cy="200" r="142" strokeDasharray="4 6" strokeOpacity="0.16" />
        </g>

        {/* Subtle Board Center Emblem */}
        <text
          x="200"
          y="354"
          textAnchor="middle"
          fill="#fef3c7"
          fillOpacity="0.17"
          fontSize="16"
          fontWeight="800"
          letterSpacing="6"
        >
          KASTIL POLY
        </text>
      </svg>

      {/* Tilted 3D Chaos Deck Stack in upper-right corner of the center felt */}
      <div
        className={`pointer-events-none absolute top-2.5 right-2.5 sm:top-4 sm:right-4 z-10 transition-transform duration-300 ${
          chaosDeckActive ? 'scale-110 -rotate-3' : 'rotate-[-8deg]'
        }`}
        aria-hidden="true"
      >
        <div className="relative h-10 w-8 sm:h-14 sm:w-11">
          {/* Bottom stacked cards */}
          <div className="absolute inset-0 translate-x-[3px] translate-y-[3px] rounded-md sm:rounded-lg bg-fuchsia-950/90 border border-fuchsia-300/35 shadow-md" />
          <div className="absolute inset-0 translate-x-[1.5px] translate-y-[1.5px] rounded-md sm:rounded-lg bg-purple-900/95 border border-fuchsia-300/45 shadow-md" />
          {/* Top card */}
          <div
            className={`relative flex h-full w-full flex-col items-center justify-center rounded-md sm:rounded-lg border px-1 shadow-[0_8px_18px_rgba(168,85,247,0.45)] transition-all ${
              chaosDeckActive
                ? 'border-amber-200 bg-gradient-to-br from-fuchsia-500 via-purple-600 to-indigo-700 shadow-[0_0_24px_rgba(244,114,182,0.85)]'
                : 'border-fuchsia-200/70 bg-gradient-to-br from-fuchsia-600/95 via-purple-700/95 to-indigo-900/95'
            }`}
          >
            <span className="text-[11px] sm:text-base leading-none drop-shadow">⚡</span>
            <span className="mt-0.5 text-[4.5px] sm:text-[6.5px] font-black tracking-wider text-amber-200 uppercase leading-none">
              CHAOS
            </span>
          </div>
        </div>
      </div>
    </>
  );
}
