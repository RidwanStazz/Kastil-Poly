import React from 'react';
import { BuildingLevel } from '../data/boardData';
import type { BoardThemeDef, ThemeId } from '../data/boardThemes';
import { BoardAtmosphere } from './BoardAtmosphere';

/**
 * Crisp colored vector illustrations for all 18 property tiles across 4 themes,
 * 6 special/corner tiles, 3D isometric building levels, and the center board felt & Chaos Deck.
 */

function FantasyLandmarkArt({ tileIndex }: { tileIndex: number }) {
  // 1,2,4: Forest/Water; 5,6,8: Dwarf/Rune; 9,11,13: Oasis/Moon/Sun; 15,16,18: Bastion/Dragon/Frost; 19,20,22: Wizard/Sky/Star; 23,25,27: Golden/Throne/Castle
  if (tileIndex === 1 || tileIndex === 2) {
    return (
      <svg viewBox="0 0 48 36" className="h-full w-full drop-shadow-sm" fill="none" aria-hidden="true">
        <path d="M12 30c2-8 6-14 12-18 6 4 10 10 12 18H12Z" fill="#10b981" stroke="#a7f3d0" strokeWidth="1" />
        <path d="M18 30v-7a6 6 0 0 1 12 0v7H18Z" fill="#7c3aed" stroke="#e9d5ff" strokeWidth="1" />
        <circle cx="24" cy="12" r="2.6" fill="#fde047" />
      </svg>
    );
  }
  if (tileIndex === 4 || tileIndex === 8) {
    return (
      <svg viewBox="0 0 48 36" className="h-full w-full drop-shadow-sm" fill="none" aria-hidden="true">
        <path d="M8 27c4-3 8-3 12 0s8 3 12 0 6-3 8 0" stroke="#38bdf8" strokeWidth="2.2" strokeLinecap="round" />
        <path d="M16 24L21 8l5 16H16Z" fill="#67e8f9" stroke="#ecfeff" strokeWidth="1" strokeLinejoin="round" />
        <path d="M25 24l4-11 4 11h-8Z" fill="#a855f7" stroke="#f3e8ff" strokeWidth="1" strokeLinejoin="round" />
      </svg>
    );
  }
  if (tileIndex === 5 || tileIndex === 6) {
    return (
      <svg viewBox="0 0 48 36" className="h-full w-full drop-shadow-sm" fill="none" aria-hidden="true">
        <path d="M10 30L20 9l7 10 5-7 6 18H10Z" fill="#64748b" stroke="#e2e8f0" strokeWidth="1.1" strokeLinejoin="round" />
        <path d="M17 30v-6l4-3 4 3v6h-8Z" fill="#f59e0b" stroke="#fef3c7" strokeWidth="1" />
        <circle cx="20" cy="14" r="1.8" fill="#38bdf8" />
      </svg>
    );
  }
  if (tileIndex === 9 || tileIndex === 11 || tileIndex === 13) {
    return (
      <svg viewBox="0 0 48 36" className="h-full w-full drop-shadow-sm" fill="none" aria-hidden="true">
        <circle cx="24" cy="12" r="5" fill={tileIndex === 11 ? '#bae6fd' : '#fbbf24'} />
        <path d="M11 29h26l-2-4H13l-2 4Z" fill="#d97706" stroke="#fef3c7" strokeWidth="1" />
        <rect x="16" y="18" width="3" height="7" fill="#fef3c7" />
        <rect x="22.5" y="18" width="3" height="7" fill="#fef3c7" />
        <rect x="29" y="18" width="3" height="7" fill="#fef3c7" />
      </svg>
    );
  }
  if (tileIndex === 15 || tileIndex === 16 || tileIndex === 18) {
    return (
      <svg viewBox="0 0 48 36" className="h-full w-full drop-shadow-sm" fill="none" aria-hidden="true">
        <path d="M12 29V13h5v3h4v-3h6v3h4v-3h5v16H12Z" fill={tileIndex === 18 ? '#38bdf8' : '#be185d'} stroke="#fce7f3" strokeWidth="1" strokeLinejoin="round" />
        <path d="M21 29v-6a3 3 0 0 1 6 0v6h-6Z" fill="#1e1b4b" />
        <circle cx="24" cy="9" r="2.2" fill="#fbbf24" />
      </svg>
    );
  }
  if (tileIndex === 19 || tileIndex === 20 || tileIndex === 22) {
    return (
      <svg viewBox="0 0 48 36" className="h-full w-full drop-shadow-sm" fill="none" aria-hidden="true">
        <path d="M18 30l3-17 3-7 3 7 3 17H18Z" fill="#8b5cf6" stroke="#ede9fe" strokeWidth="1.1" strokeLinejoin="round" />
        <ellipse cx="24" cy="29" rx="12" ry="3" fill="#c084fc" fillOpacity="0.45" />
        <circle cx="24" cy="6" r="2" fill="#fde047" />
        <circle cx="14" cy="13" r="1.5" fill="#67e8f9" />
      </svg>
    );
  }
  // 23, 25, 27: Golden City / Crystal Throne / Grand Castle
  return (
    <svg viewBox="0 0 48 36" className="h-full w-full drop-shadow-sm" fill="none" aria-hidden="true">
      <path d="M10 30V16l4-5 4 5v3h12v-3l4-5 4 5v14H10Z" fill="#f59e0b" stroke="#fef3c7" strokeWidth="1.1" strokeLinejoin="round" />
      <path d="M19 19V11l5-6 5 6v8H19Z" fill="#fbbf24" stroke="#fffbeb" strokeWidth="1.1" strokeLinejoin="round" />
      <rect x="21.5" y="22" width="5" height="8" rx="2.2" fill="#581c87" />
      <circle cx="24" cy="5" r="1.8" fill="#fef08a" />
    </svg>
  );
}

function FuturisticLandmarkArt({ tileIndex }: { tileIndex: number }) {
  if (tileIndex <= 5) {
    return (
      <svg viewBox="0 0 48 36" className="h-full w-full drop-shadow-sm" fill="none" aria-hidden="true">
        <polygon points="24,5 37,13 37,26 24,32 11,26 11,13" fill="#0891b2" fillOpacity="0.7" stroke="#67e8f9" strokeWidth="1.2" />
        <polygon points="24,10 31,14 31,23 24,27 17,23 17,14" fill="#22d3ee" fillOpacity="0.65" stroke="#ecfeff" strokeWidth="0.9" />
        <circle cx="24" cy="18.5" r="2.2" fill="#a3e635" />
      </svg>
    );
  }
  if (tileIndex <= 13) {
    return (
      <svg viewBox="0 0 48 36" className="h-full w-full drop-shadow-sm" fill="none" aria-hidden="true">
        <path d="M10 28c0-9 6-15 14-15s14 6 14 15H10Z" fill="#0f172a" stroke="#a3e635" strokeWidth="1.2" />
        <path d="M14 28c1.5-6 5-9 10-9s8.5 3 10 9" stroke="#22d3ee" strokeWidth="1.1" />
        <ellipse cx="24" cy="11" rx="14" ry="3" stroke="#ec4899" strokeWidth="1.1" strokeDasharray="3 3" />
      </svg>
    );
  }
  if (tileIndex <= 20) {
    return (
      <svg viewBox="0 0 48 36" className="h-full w-full drop-shadow-sm" fill="none" aria-hidden="true">
        <rect x="12" y="12" width="8" height="19" rx="1.2" fill="#1e293b" stroke="#ec4899" strokeWidth="1.1" />
        <rect x="20" y="6" width="8" height="25" rx="1.2" fill="#0f172a" stroke="#22d3ee" strokeWidth="1.2" />
        <rect x="28" y="14" width="8" height="17" rx="1.2" fill="#1e293b" stroke="#a855f7" strokeWidth="1.1" />
        <path d="M22 10h4M22 14h4M22 18h4M22 22h4" stroke="#67e8f9" strokeWidth="1.3" strokeLinecap="round" />
      </svg>
    );
  }
  // 22,23,25,27: Orbit Ring / Gold Nexus / Cyber Citadel
  return (
    <svg viewBox="0 0 48 36" className="h-full w-full drop-shadow-sm" fill="none" aria-hidden="true">
      <path d="M24 3l4 10 5 18H15l5-18 4-10Z" fill="#0891b2" stroke="#67e8f9" strokeWidth="1.1" strokeLinejoin="round" />
      <ellipse cx="24" cy="19" rx="15" ry="4.5" stroke="#facc15" strokeWidth="1.4" />
      <circle cx="24" cy="12" r="2.4" fill="#ec4899" stroke="#fdf2f8" strokeWidth="0.9" />
    </svg>
  );
}

function WesternLandmarkArt({ tileIndex }: { tileIndex: number }) {
  if (tileIndex <= 5) {
    return (
      <svg viewBox="0 0 48 36" className="h-full w-full drop-shadow-sm" fill="none" aria-hidden="true">
        <rect x="12" y="13" width="24" height="17" rx="1.5" fill="#92400e" stroke="#fde68a" strokeWidth="1.1" />
        <path d="M9 13l4-6h22l4 6H9Z" fill="#b45309" stroke="#fef3c7" strokeWidth="1" strokeLinejoin="round" />
        <rect x="20" y="21" width="8" height="9" rx="1" fill="#451a03" />
        <rect x="15" y="16" width="4" height="3.5" fill="#fde047" />
        <rect x="29" y="16" width="4" height="3.5" fill="#fde047" />
      </svg>
    );
  }
  if (tileIndex <= 13) {
    return (
      <svg viewBox="0 0 48 36" className="h-full w-full drop-shadow-sm" fill="none" aria-hidden="true">
        <circle cx="35" cy="9" r="3.6" fill="#fb923c" />
        <path d="M7 29l8-15h10l7 15H7Z" fill="#b45309" stroke="#fed7aa" strokeWidth="1" strokeLinejoin="round" />
        <path d="M23 29l6-11h7l5 11H23Z" fill="#c2410c" stroke="#fed7aa" strokeWidth="1" strokeLinejoin="round" />
        <path d="M12 29v-7m0 3h-3v-3m3 3h3v-3" stroke="#84cc16" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
    );
  }
  if (tileIndex <= 20) {
    return (
      <svg viewBox="0 0 48 36" className="h-full w-full drop-shadow-sm" fill="none" aria-hidden="true">
        <rect x="10" y="15" width="22" height="10" rx="2" fill="#dc2626" stroke="#fecaca" strokeWidth="1" />
        <rect x="26" y="11" width="10" height="14" rx="1.5" fill="#f59e0b" stroke="#fef3c7" strokeWidth="1" />
        <path d="M13 15v-4h5v4" fill="#44403c" />
        <circle cx="15" cy="27.5" r="2.8" fill="#1c1917" stroke="#fde68a" strokeWidth="1" />
        <circle cx="24" cy="27.5" r="2.8" fill="#1c1917" stroke="#fde68a" strokeWidth="1" />
        <circle cx="33" cy="27.5" r="2.8" fill="#1c1917" stroke="#fde68a" strokeWidth="1" />
      </svg>
    );
  }
  // 22,23,25,27: Fort Apache / Gold Canyon / Sheriff Town / El Dorado
  return (
    <svg viewBox="0 0 48 36" className="h-full w-full drop-shadow-sm" fill="none" aria-hidden="true">
      <path d="M9 30V14l5-5 5 5v4h10v-4l5-5 5 5v16H9Z" fill="#d97706" stroke="#fef3c7" strokeWidth="1.1" strokeLinejoin="round" />
      <polygon points="24,13 26.2,17.8 31.4,18.4 27.6,21.8 28.6,27 24,24.4 19.4,27 20.4,21.8 16.6,18.4 21.8,17.8" fill="#fde047" stroke="#fffbeb" strokeWidth="0.9" />
    </svg>
  );
}

export function CityLandmarkArt({
  tileIndex,
  themeId = 'world_tour',
}: {
  tileIndex: number;
  themeId?: ThemeId;
}) {
  if (themeId === 'fantasy') {
    return <FantasyLandmarkArt tileIndex={tileIndex} />;
  }
  if (themeId === 'futuristic') {
    return <FuturisticLandmarkArt tileIndex={tileIndex} />;
  }
  if (themeId === 'western') {
    return <WesternLandmarkArt tileIndex={tileIndex} />;
  }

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
  themeId = 'world_tour',
}: {
  type: 'start' | 'jail' | 'festival' | 'flight' | 'chaos' | 'tax';
  themeId?: ThemeId;
}) {
  if (themeId === 'fantasy') {
    switch (type) {
      case 'start':
        return (
          <svg viewBox="0 0 48 34" className="h-full w-full drop-shadow-sm" fill="none" aria-hidden="true">
            <path d="M12 30V16a12 12 0 0 1 24 0v14H12Z" fill="#10b981" stroke="#a7f3d0" strokeWidth="1.2" />
            <path d="M18 30V18a6 6 0 0 1 12 0v12H18Z" fill="#fde047" fillOpacity="0.8" />
            <circle cx="24" cy="6" r="2.2" fill="#fde047" />
          </svg>
        );
      case 'jail':
        return (
          <svg viewBox="0 0 48 34" className="h-full w-full drop-shadow-sm" fill="none" aria-hidden="true">
            <path d="M11 29V13a13 13 0 0 1 26 0v16H11Z" fill="#27272a" stroke="#a855f7" strokeWidth="1.2" />
            <path d="M18 9v20M24 7v22M30 9v20" stroke="#d4d4d8" strokeWidth="2" strokeLinecap="round" />
            <circle cx="24" cy="18" r="3" fill="#c084fc" />
          </svg>
        );
      case 'festival':
        return (
          <svg viewBox="0 0 48 34" className="h-full w-full drop-shadow-sm" fill="none" aria-hidden="true">
            <circle cx="24" cy="19" r="9" fill="#9333ea" stroke="#fde047" strokeWidth="1.2" />
            <path d="M24 4l1.8 4.2 4.5.4-3.4 3 1 4.4-3.9-2.2-3.9 2.2 1-4.4-3.4-3 4.5-.4L24 4Z" fill="#fde047" />
            <circle cx="11" cy="11" r="2" fill="#34d399" />
            <circle cx="37" cy="12" r="2" fill="#f472b6" />
          </svg>
        );
      case 'flight':
        return (
          <svg viewBox="0 0 48 34" className="h-full w-full drop-shadow-sm" fill="none" aria-hidden="true">
            <circle cx="24" cy="17" r="11" stroke="#34d399" strokeWidth="2" strokeDasharray="5 3" />
            <circle cx="24" cy="17" r="6.5" fill="#7c3aed" stroke="#67e8f9" strokeWidth="1.4" />
            <circle cx="24" cy="17" r="2.2" fill="#fef08a" />
          </svg>
        );
      case 'chaos':
        return (
          <svg viewBox="0 0 48 34" className="h-full w-full drop-shadow-sm" fill="none" aria-hidden="true">
            <circle cx="24" cy="15" r="9.5" fill="#a855f7" stroke="#f3e8ff" strokeWidth="1.2" />
            <path d="M18 26h12l-2 4h-8l-2-4Z" fill="#fbbf24" />
            <path d="M24 9l1.5 3.5 3.5 1.5-3.5 1.5L24 19l-1.5-3.5L19 14l3.5-1.5L24 9Z" fill="#fef08a" />
          </svg>
        );
      case 'tax':
        return (
          <svg viewBox="0 0 48 34" className="h-full w-full drop-shadow-sm" fill="none" aria-hidden="true">
            <rect x="11" y="13" width="26" height="16" rx="2.5" fill="#b45309" stroke="#fde68a" strokeWidth="1.2" />
            <path d="M11 13l3-5h20l3 5H11Z" fill="#f59e0b" stroke="#fef3c7" strokeWidth="1.1" />
            <rect x="21" y="15" width="6" height="6" rx="1.2" fill="#fef08a" />
          </svg>
        );
    }
  }

  if (themeId === 'futuristic') {
    switch (type) {
      case 'start':
        return (
          <svg viewBox="0 0 48 34" className="h-full w-full drop-shadow-sm" fill="none" aria-hidden="true">
            <polygon points="10,17 20,7 20,13 38,13 38,21 20,21 20,27" fill="#a3e635" stroke="#ecfccb" strokeWidth="1.2" strokeLinejoin="round" />
            <circle cx="34" cy="17" r="2.5" fill="#22d3ee" />
          </svg>
        );
      case 'jail':
        return (
          <svg viewBox="0 0 48 34" className="h-full w-full drop-shadow-sm" fill="none" aria-hidden="true">
            <polygon points="24,4 38,11 38,23 24,30 10,23 10,11" fill="#0f172a" stroke="#22d3ee" strokeWidth="1.3" />
            <path d="M17 12l14 10M31 12L17 22" stroke="#f43f5e" strokeWidth="2.2" strokeLinecap="round" />
          </svg>
        );
      case 'festival':
        return (
          <svg viewBox="0 0 48 34" className="h-full w-full drop-shadow-sm" fill="none" aria-hidden="true">
            <rect x="14" y="8" width="20" height="18" rx="3" fill="#0f172a" stroke="#ec4899" strokeWidth="1.3" />
            <path d="M25 11l-4 7h4l-2 5 6-7h-4l2-5Z" fill="#22d3ee" />
            <path d="M10 13h4M10 21h4M34 13h4M34 21h4" stroke="#a3e635" strokeWidth="1.6" strokeLinecap="round" />
          </svg>
        );
      case 'flight':
        return (
          <svg viewBox="0 0 48 34" className="h-full w-full drop-shadow-sm" fill="none" aria-hidden="true">
            <path d="M10 24l12-6 14-11-5 15-8 8-3-4-10-2Z" fill="#22d3ee" stroke="#ecfeff" strokeWidth="1.1" strokeLinejoin="round" />
            <path d="M8 29l9-5" stroke="#a3e635" strokeWidth="2" strokeLinecap="round" />
          </svg>
        );
      case 'chaos':
        return (
          <svg viewBox="0 0 48 34" className="h-full w-full drop-shadow-sm" fill="none" aria-hidden="true">
            <path d="M27 4L14 18h8l-3 12 15-15h-8l1-11Z" fill="#ec4899" stroke="#67e8f9" strokeWidth="1.2" strokeLinejoin="round" />
          </svg>
        );
      case 'tax':
        return (
          <svg viewBox="0 0 48 34" className="h-full w-full drop-shadow-sm" fill="none" aria-hidden="true">
            <polygon points="24,4 37,17 24,30 11,17" fill="#be123c" stroke="#fda4af" strokeWidth="1.2" />
            <path d="M24 11v12M20.5 14h6l-5 6h6" stroke="#fde047" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        );
    }
  }

  if (themeId === 'western') {
    switch (type) {
      case 'start':
        return (
          <svg viewBox="0 0 48 34" className="h-full w-full drop-shadow-sm" fill="none" aria-hidden="true">
            <rect x="9" y="13" width="30" height="15" rx="2" fill="#b45309" stroke="#fde68a" strokeWidth="1.2" />
            <path d="M7 13l5-7h24l5 7H7Z" fill="#f59e0b" stroke="#fffbeb" strokeWidth="1.1" strokeLinejoin="round" />
            <rect x="20" y="19" width="8" height="9" fill="#451a03" />
          </svg>
        );
      case 'jail':
        return (
          <svg viewBox="0 0 48 34" className="h-full w-full drop-shadow-sm" fill="none" aria-hidden="true">
            <polygon points="24,4 28,13 38,14 30,20 33,30 24,24 15,30 18,20 10,14 20,13" fill="#fbbf24" stroke="#fffbeb" strokeWidth="1.1" />
            <circle cx="24" cy="18" r="3" fill="#78350f" />
          </svg>
        );
      case 'festival':
        return (
          <svg viewBox="0 0 48 34" className="h-full w-full drop-shadow-sm" fill="none" aria-hidden="true">
            <path d="M12 10c2 5 6 8 12 8s10-3 12-8" stroke="#fde68a" strokeWidth="2.5" strokeLinecap="round" />
            <path d="M15 26l4-10h10l4 10H15Z" fill="#dc2626" stroke="#fecaca" strokeWidth="1.1" strokeLinejoin="round" />
            <circle cx="24" cy="21" r="2.2" fill="#fde047" />
          </svg>
        );
      case 'flight':
        return (
          <svg viewBox="0 0 48 34" className="h-full w-full drop-shadow-sm" fill="none" aria-hidden="true">
            <circle cx="24" cy="17" r="11" stroke="#fde68a" strokeWidth="2" />
            <circle cx="24" cy="17" r="3" fill="#f59e0b" />
            <path d="M24 6v22M13 17h22M16 9l16 16M32 9L16 25" stroke="#fde68a" strokeWidth="1.3" />
          </svg>
        );
      case 'chaos':
        return (
          <svg viewBox="0 0 48 34" className="h-full w-full drop-shadow-sm" fill="none" aria-hidden="true">
            <path d="M13 26L33 8M35 26L15 8" stroke="#fef3c7" strokeWidth="2.4" strokeLinecap="round" />
            <circle cx="24" cy="17" r="4.5" fill="#f97316" stroke="#fde047" strokeWidth="1.2" />
          </svg>
        );
      case 'tax':
        return (
          <svg viewBox="0 0 48 34" className="h-full w-full drop-shadow-sm" fill="none" aria-hidden="true">
            <path d="M15 12h18l-2-5h-14l-2 5Z" fill="#fbbf24" stroke="#fef3c7" strokeWidth="1" />
            <path d="M12 16c0-2.5 3.5-4.5 12-4.5s12 2 12 4.5c2 3.5 2 8-.5 11-1.5 2-4 3-11.5 3s-10-1-11.5-3C10 24 10 19.5 12 16Z" fill="#d97706" stroke="#fde68a" strokeWidth="1.1" />
            <circle cx="20" cy="21" r="2.2" fill="#fde047" />
            <circle cx="27" cy="22" r="2.2" fill="#fef08a" />
          </svg>
        );
    }
  }

  // world_tour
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

/** 3D isometric miniature buildings rendered per theme with bouncy pop-in & Landmark aura */
export function BuildingModel3D({
  level,
  ownerColor,
  themeId = 'world_tour',
}: {
  level: BuildingLevel;
  ownerColor: string;
  themeId?: ThemeId;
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

  // Fantasy buildings: Wood Cabin -> Mage Tower -> Stone Keep -> Crystal Citadel
  if (themeId === 'fantasy') {
    if (level === 1) {
      return (
        <svg key="f1" viewBox="0 0 26 22" className="animate-building-pop h-4 w-4.5 sm:h-4.5 sm:w-5 drop-shadow-[0_2px_3px_rgba(0,0,0,0.7)]" fill="none" aria-label="Lv.1">
          <path d="M3 11L13 3l10 8H3Z" fill="#10b981" stroke="#a7f3d0" strokeWidth="1.1" strokeLinejoin="round" />
          <polygon points="5,11 14,11 14,20 5,19" fill="#92400e" />
          <polygon points="14,11 21,10 21,19 14,20" fill="#78350f" />
          <rect x="8" y="13.5" width="3.5" height="3.5" rx="0.6" fill="#fde047" />
        </svg>
      );
    }
    if (level === 2) {
      return (
        <svg key="f2" viewBox="0 0 28 24" className="animate-building-pop h-4 w-5 sm:h-4.5 sm:w-6 drop-shadow-[0_2px_4px_rgba(0,0,0,0.7)]" fill="none" aria-label="Lv.2">
          <path d="M8 10L14 2l6 8H8Z" fill="#9333ea" stroke="#e9d5ff" strokeWidth="1" strokeLinejoin="round" />
          <rect x="9.5" y="10" width="9" height="11" rx="1" fill="#6b21a8" stroke="#d8b4fe" strokeWidth="0.9" />
          <circle cx="14" cy="14" r="1.8" fill="#67e8f9" />
          <circle cx="14" cy="2" r="1.4" fill="#fde047" />
        </svg>
      );
    }
    if (level === 3) {
      return (
        <svg key="f3" viewBox="0 0 30 24" className="animate-building-pop h-4.5 w-5.5 sm:h-5 sm:w-6.5 drop-shadow-[0_2px_4px_rgba(0,0,0,0.75)]" fill="none" aria-label="Lv.3">
          <path d="M5 21V9h4v2h4V8h4v3h4V9h4v12H5Z" fill="#475569" stroke="#e2e8f0" strokeWidth="1.1" strokeLinejoin="round" />
          <rect x="12" y="15" width="6" height="6" rx="2.5" fill="#1e1b4b" />
          <rect x="8" y="13" width="2.2" height="2.2" fill="#fbbf24" />
          <rect x="19.8" y="13" width="2.2" height="2.2" fill="#fbbf24" />
        </svg>
      );
    }
    return (
      <div key="f4" className="relative flex items-center justify-center animate-building-pop">
        <span className="absolute -inset-1 rounded-full bg-purple-400/35 blur-[5px] animate-pulse" />
        <svg viewBox="0 0 32 26" className="relative h-5 w-6 sm:h-5.5 sm:w-7 drop-shadow-[0_0_8px_rgba(192,132,252,0.95)]" fill="none" aria-label="LANDMARK">
          <path className="animate-landmark-crown" d="M10 7l2.5-3.5L16 6l3.5-2.5L22 7H10Z" fill="#fde047" stroke="#f59e0b" strokeWidth="0.9" />
          <path d="M7 23V12l4.5-4h9L25 12v11H7Z" fill="#a855f7" stroke="#f3e8ff" strokeWidth="1.1" strokeLinejoin="round" />
          <path d="M16 8v15" stroke="#e9d5ff" strokeWidth="0.9" strokeOpacity="0.6" />
          <circle cx="16" cy="15" r="2.2" fill="#34d399" />
        </svg>
      </div>
    );
  }

  // Futuristic buildings: Holo-Pod -> Cyber Lab -> Neon Skyscraper -> Megastructure
  if (themeId === 'futuristic') {
    if (level === 1) {
      return (
        <svg key="c1" viewBox="0 0 26 22" className="animate-building-pop h-4 w-4.5 sm:h-4.5 sm:w-5 drop-shadow-[0_2px_4px_rgba(34,211,238,0.5)]" fill="none" aria-label="Lv.1">
          <polygon points="13,4 22,10 22,18 13,21 4,18 4,10" fill="#0f172a" stroke="#22d3ee" strokeWidth="1.2" />
          <rect x="9" y="11" width="8" height="4" rx="1" fill="#67e8f9" />
        </svg>
      );
    }
    if (level === 2) {
      return (
        <svg key="c2" viewBox="0 0 30 22" className="animate-building-pop h-4 w-5.5 sm:h-4.5 sm:w-6.5 drop-shadow-[0_2px_5px_rgba(163,230,53,0.5)]" fill="none" aria-label="Lv.2">
          <rect x="4" y="8" width="10" height="12" rx="1.5" fill="#0f172a" stroke="#a3e635" strokeWidth="1.1" />
          <rect x="16" y="6" width="10" height="14" rx="1.5" fill="#1e293b" stroke="#22d3ee" strokeWidth="1.1" />
          <rect x="6.5" y="11" width="5" height="2" fill="#a3e635" />
          <rect x="18.5" y="9.5" width="5" height="2" fill="#22d3ee" />
        </svg>
      );
    }
    if (level === 3) {
      return (
        <svg key="c3" viewBox="0 0 28 24" className="animate-building-pop h-4.5 w-5 sm:h-5 sm:w-6 drop-shadow-[0_2px_6px_rgba(236,72,153,0.6)]" fill="none" aria-label="Lv.3">
          <rect x="6" y="4" width="16" height="18" rx="2" fill="#0f172a" stroke="#ec4899" strokeWidth="1.2" />
          <path d="M9 8h10M9 12h10M9 16h10" stroke="#22d3ee" strokeWidth="1.6" strokeLinecap="round" />
          <rect x="11" y="2" width="6" height="2" fill="#a3e635" />
        </svg>
      );
    }
    return (
      <div key="c4" className="relative flex items-center justify-center animate-building-pop">
        <span className="absolute -inset-1 rounded-full bg-cyan-400/35 blur-[5px] animate-pulse" />
        <svg viewBox="0 0 32 26" className="relative h-5 w-6 sm:h-5.5 sm:w-7 drop-shadow-[0_0_9px_rgba(34,211,238,0.95)]" fill="none" aria-label="LANDMARK">
          <path className="animate-landmark-crown" d="M10 7l3-3.5L16 6l3-2.5L22 7H10Z" fill="#a3e635" stroke="#ecfccb" strokeWidth="0.9" />
          <path d="M7 23l3-13 6-3 6 3 3 13H7Z" fill="#0891b2" stroke="#67e8f9" strokeWidth="1.2" strokeLinejoin="round" />
          <ellipse cx="16" cy="16" rx="11" ry="3" stroke="#ec4899" strokeWidth="1.2" />
          <circle cx="16" cy="13" r="1.8" fill="#fef08a" />
        </svg>
      </div>
    );
  }

  // Western buildings: Cowboy Tent -> Wood Saloon -> Grand Hotel -> Golden Fort
  if (themeId === 'western') {
    if (level === 1) {
      return (
        <svg key="w1" viewBox="0 0 26 22" className="animate-building-pop h-4 w-4.5 sm:h-4.5 sm:w-5 drop-shadow-[0_2px_3px_rgba(0,0,0,0.7)]" fill="none" aria-label="Lv.1">
          <path d="M3 19L13 4l10 15H3Z" fill="#fef3c7" stroke="#f59e0b" strokeWidth="1.1" strokeLinejoin="round" />
          <path d="M10 19l3-7 3 7h-6Z" fill="#78350f" />
        </svg>
      );
    }
    if (level === 2) {
      return (
        <svg key="w2" viewBox="0 0 30 22" className="animate-building-pop h-4 w-5.5 sm:h-4.5 sm:w-6.5 drop-shadow-[0_2px_4px_rgba(0,0,0,0.7)]" fill="none" aria-label="Lv.2">
          <rect x="4" y="8" width="22" height="12" rx="1" fill="#b45309" stroke="#fde68a" strokeWidth="1" />
          <rect x="7" y="4" width="16" height="4" rx="0.8" fill="#92400e" stroke="#fef3c7" strokeWidth="0.9" />
          <rect x="12" y="14" width="6" height="6" fill="#451a03" />
          <rect x="7" y="11" width="3" height="3" fill="#fde047" />
          <rect x="20" y="11" width="3" height="3" fill="#fde047" />
        </svg>
      );
    }
    if (level === 3) {
      return (
        <svg key="w3" viewBox="0 0 28 24" className="animate-building-pop h-4.5 w-5 sm:h-5 sm:w-6 drop-shadow-[0_2px_4px_rgba(0,0,0,0.75)]" fill="none" aria-label="Lv.3">
          <rect x="5" y="5" width="18" height="17" rx="1.5" fill="#dc2626" stroke="#fed7aa" strokeWidth="1.1" />
          <rect x="8" y="3" width="12" height="3" fill="#fbbf24" />
          <rect x="8" y="9" width="3" height="3" fill="#fef08a" />
          <rect x="12.5" y="9" width="3" height="3" fill="#fef08a" />
          <rect x="17" y="9" width="3" height="3" fill="#fef08a" />
          <rect x="12" y="16" width="4" height="6" fill="#451a03" />
        </svg>
      );
    }
    return (
      <div key="w4" className="relative flex items-center justify-center animate-building-pop">
        <span className="absolute -inset-1 rounded-full bg-amber-400/35 blur-[5px] animate-pulse" />
        <svg viewBox="0 0 32 26" className="relative h-5 w-6 sm:h-5.5 sm:w-7 drop-shadow-[0_0_8px_rgba(251,191,36,0.95)]" fill="none" aria-label="LANDMARK">
          <path className="animate-landmark-crown" d="M10 7l2.5-3.5L16 6l3.5-2.5L22 7H10Z" fill="#fef08a" stroke="#d97706" strokeWidth="0.9" />
          <path d="M6 23V10h4v2h12v-2h4v13H6Z" fill="#f59e0b" stroke="#fffbeb" strokeWidth="1.2" strokeLinejoin="round" />
          <rect x="13" y="15" width="6" height="8" rx="2.5" fill="#78350f" />
        </svg>
      </div>
    );
  }

  // world_tour buildings: 3D multi-face House -> Villa -> Hotel -> Golden Landmark
  if (level === 1) {
    return (
      <svg key="wt1" viewBox="0 0 26 22" className="animate-building-pop h-4 w-4.5 sm:h-4.5 sm:w-5 drop-shadow-[0_2px_3px_rgba(0,0,0,0.68)]" fill="none" aria-label="Lv.1">
        <path d="M3 10.5L13 3l10 7.5H3Z" fill="#22c55e" stroke="#dcfce7" strokeWidth="1.1" strokeLinejoin="round" />
        <polygon points="5.5,10.5 14.5,10.5 14.5,19.5 5.5,18.5" fill="#f8fafc" />
        <polygon points="14.5,10.5 20.5,9.5 20.5,18.5 14.5,19.5" fill="#cbd5e1" />
        <rect x="8.5" y="13.5" width="3.5" height="5" rx="0.7" fill="#15803d" />
        <rect x="16" y="12.5" width="2.5" height="2.5" rx="0.4" fill="#fde047" />
      </svg>
    );
  }

  if (level === 2) {
    return (
      <svg key="wt2" viewBox="0 0 32 22" className="animate-building-pop h-4 w-5.5 sm:h-4.5 sm:w-6.5 drop-shadow-[0_2px_3px_rgba(0,0,0,0.68)]" fill="none" aria-label="Lv.2">
        <path d="M2 10.5L8.5 4.5 15 10.5H2Z" fill="#38bdf8" stroke="#e0f2fe" strokeWidth="1.1" strokeLinejoin="round" />
        <rect x="4" y="10.5" width="9" height="8.5" rx="0.8" fill="#f8fafc" />
        <rect x="7" y="13.5" width="3" height="5.5" fill="#0284c7" />
        <path d="M17 10.5L23.5 4.5 30 10.5H17Z" fill="#0ea5e9" stroke="#e0f2fe" strokeWidth="1.1" strokeLinejoin="round" />
        <rect x="19" y="10.5" width="9" height="8.5" rx="0.8" fill="#e2e8f0" />
        <rect x="22" y="13.5" width="3" height="5.5" fill="#0369a1" />
      </svg>
    );
  }

  if (level === 3) {
    return (
      <svg key="wt3" viewBox="0 0 28 24" className="animate-building-pop h-4.5 w-5 sm:h-5 sm:w-6 drop-shadow-[0_2px_4px_rgba(0,0,0,0.72)]" fill="none" aria-label="Lv.3">
        <polygon points="5,5 17,5 17,21 5,20" fill="#f43f5e" stroke="#ffe4e6" strokeWidth="1" />
        <polygon points="17,5 23,6.5 23,20 17,21" fill="#be123c" stroke="#fecdd3" strokeWidth="0.9" />
        <rect x="8.5" y="2.5" width="11" height="2.8" rx="1" fill="#fbbf24" />
        <rect x="7.5" y="8" width="2.8" height="2.8" rx="0.5" fill="#fef08a" />
        <rect x="12" y="8" width="2.8" height="2.8" rx="0.5" fill="#fef08a" />
        <rect x="7.5" y="12.5" width="2.8" height="2.8" rx="0.5" fill="#fef08a" />
        <rect x="18.5" y="9.5" width="2.4" height="2.8" rx="0.4" fill="#fde047" />
        <rect x="10" y="15.5" width="4" height="5" rx="0.8" fill="#881337" />
      </svg>
    );
  }

  // Lv.4 LANDMARK: Golden Tower + Floating Royal Crown + Glow Aura
  return (
    <div key="wt4" className="relative flex items-center justify-center animate-building-pop">
      <span className="absolute -inset-1 rounded-full bg-amber-400/35 blur-[5px] animate-pulse" />
      <svg viewBox="0 0 32 26" className="relative h-5 w-6 sm:h-5.5 sm:w-7 drop-shadow-[0_0_8px_rgba(251,191,36,0.95)]" fill="none" aria-label="LANDMARK">
        <path className="animate-landmark-crown" d="M10 7.5l2.5-4 3.5 2.5 3.5-2.5 2.5 4H10Z" fill="#fef08a" stroke="#f59e0b" strokeWidth="0.9" strokeLinejoin="round" />
        <path d="M6.5 23V12l4.5-3.5h10L25.5 12v11h-19Z" fill="#fbbf24" stroke="#fffbeb" strokeWidth="1.2" strokeLinejoin="round" />
        <path d="M16 8.5V23" stroke="#d97706" strokeWidth="1" strokeOpacity="0.45" />
        <rect x="13" y="15" width="6" height="8" rx="2.5" fill="#78350f" />
        <circle cx="16" cy="11.8" r="1.4" fill="#fef9c3" />
      </svg>
    </div>
  );
}

/** Living festive 6x6 center board diorama with mini 3D castle, path, trees & tilted CHAOS deck */
export function BoardCenterBackdrop({
  theme,
  chaosDeckActive,
  fxQuality = 'full',
  chaosLabel = 'CHAOS',
}: {
  theme: BoardThemeDef;
  chaosDeckActive?: boolean;
  fxQuality?: 'full' | 'light';
  chaosLabel?: string;
}) {
  return (
    <>
      {/* Theme diorama ground */}
      <div
        className="pointer-events-none absolute inset-0 rounded-xl sm:rounded-2xl transition-all duration-500"
        style={{ background: theme.feltBackground }}
      />

      {/* Crisp inner wooden/stone border bevel */}
      <div
        className="pointer-events-none absolute inset-1.5 sm:inset-2.5 rounded-lg sm:rounded-xl border-2 shadow-[inset_0_3px_10px_rgba(15,23,42,0.22)]"
        style={{ borderColor: theme.feltBorderColor }}
      />

      {/* Theme-specific ground details: winding path, meadow bushes, mini 3D castle */}
      <svg
        viewBox="0 0 400 400"
        className="pointer-events-none absolute inset-0 h-full w-full rounded-xl sm:rounded-2xl"
        fill="none"
        aria-hidden="true"
      >
        {theme.id === 'world_tour' && (
          <g>
            {/* Sunny grass highlights */}
            <ellipse cx="200" cy="205" rx="160" ry="135" fill="#bef264" fillOpacity="0.32" />
            <circle cx="95" cy="115" r="28" fill="#4ade80" fillOpacity="0.4" />
            <circle cx="315" cy="295" r="34" fill="#4ade80" fillOpacity="0.36" />
            {/* Winding cream cobblestone path */}
            <path
              d="M200 112 C180 155, 225 182, 202 225 C178 270, 145 315, 162 396"
              stroke="#fef3c7"
              strokeWidth="44"
              strokeLinecap="round"
            />
            <path
              d="M200 112 C180 155, 225 182, 202 225 C178 270, 145 315, 162 396"
              stroke="#e6cfa3"
              strokeWidth="36"
              strokeLinecap="round"
              strokeDasharray="16 14"
              strokeOpacity="0.65"
            />
            {/* Secondary garden footpath */}
            <path
              d="M110 218 C150 222, 175 232, 202 225"
              stroke="#fef3c7"
              strokeWidth="18"
              strokeLinecap="round"
            />
            {/* Mini decorative trees around edges */}
            {[
              { x: 58, y: 120, r: 17 },
              { x: 84, y: 92, r: 13 },
              { x: 325, y: 132, r: 18 },
              { x: 348, y: 168, r: 13 },
              { x: 54, y: 292, r: 16 },
              { x: 82, y: 318, r: 12 },
              { x: 332, y: 288, r: 17 },
              { x: 300, y: 324, r: 14 },
            ].map((tree, idx) => (
              <g key={idx}>
                <ellipse cx={tree.x + 2} cy={tree.y + tree.r - 1} rx={tree.r * 0.8} ry={tree.r * 0.32} fill="#14532d" fillOpacity="0.32" />
                <rect x={tree.x - 3} y={tree.y + 4} width="6" height={tree.r * 0.65} rx="2" fill="#854d0e" />
                <circle cx={tree.x} cy={tree.y} r={tree.r} fill="#16a34a" stroke="#14532d" strokeWidth="2" />
                <circle cx={tree.x - tree.r * 0.28} cy={tree.y - tree.r * 0.28} r={tree.r * 0.45} fill="#4ade80" />
              </g>
            ))}
          </g>
        )}

        {theme.id === 'fantasy' && (
          <g>
            <ellipse cx="200" cy="205" rx="158" ry="135" fill="#5eead4" fillOpacity="0.22" />
            <path d="M200 112 C182 175, 224 225, 200 396" stroke="#e9d5ff" strokeWidth="36" strokeLinecap="round" strokeOpacity="0.55" />
            <circle cx="70" cy="112" r="14" fill="#a855f7" stroke="#f3e8ff" strokeWidth="2" />
            <circle cx="330" cy="138" r="15" fill="#2dd4bf" stroke="#ccfbf1" strokeWidth="2" />
            <circle cx="64" cy="296" r="14" fill="#10b981" stroke="#a7f3d0" strokeWidth="2" />
            <circle cx="332" cy="296" r="16" fill="#ec4899" stroke="#fce7f3" strokeWidth="2" />
          </g>
        )}

        {theme.id === 'futuristic' && (
          <g>
            <circle cx="200" cy="200" r="132" stroke="#fef08a" strokeWidth="3" strokeDasharray="16 10" strokeOpacity="0.55" />
            <circle cx="200" cy="200" r="98" stroke="#67e8f9" strokeWidth="2.5" strokeOpacity="0.6" />
            <path d="M200 20 V380 M20 200 H380" stroke="#e0f2fe" strokeWidth="2" strokeOpacity="0.25" />
          </g>
        )}

        {theme.id === 'western' && (
          <g>
            <ellipse cx="200" cy="205" rx="158" ry="135" fill="#fde68a" fillOpacity="0.34" />
            <path d="M200 115 C175 180, 232 230, 198 396" stroke="#fef3c7" strokeWidth="36" strokeLinecap="round" strokeOpacity="0.68" />
            {/* Mini cacti */}
            <path d="M58 135 v-28 m0 12 h-8 v-10 m8 12 h8 v-11 M336 155 v-28 m0 12 h-8 v-10 m8 12 h8 v-11 M62 308 v-26 m0 12 h-8 v-10 m8 12 h8 v-10" stroke="#4d7c0f" strokeWidth="6" strokeLinecap="round" />
            <circle cx="328" cy="306" r="14" fill="#b45309" stroke="#78350f" strokeWidth="2" />
          </g>
        )}

        {/* Mini 3D Castle / Citadel / Fort Centerpiece in upper-middle of center diorama */}
        <g transform="translate(132, 22) scale(0.92)">
          {/* Castle ground shadow */}
          <ellipse cx="74" cy="96" rx="58" ry="14" fill="#0f172a" fillOpacity="0.22" />
          {/* Main walls */}
          <rect
            x="30"
            y="48"
            width="88"
            height="48"
            rx="4"
            fill={theme.id === 'futuristic' ? '#e0f2fe' : theme.id === 'western' ? '#f5d0a1' : '#fffdf4'}
            stroke={theme.id === 'futuristic' ? '#0284c7' : '#78350f'}
            strokeWidth="2.6"
          />
          {/* Left & Right towers */}
          <rect
            x="18"
            y="34"
            width="24"
            height="62"
            rx="3"
            fill={theme.id === 'futuristic' ? '#bae6fd' : theme.id === 'western' ? '#eab676' : '#fef3c7'}
            stroke={theme.id === 'futuristic' ? '#0284c7' : '#78350f'}
            strokeWidth="2.6"
          />
          <rect
            x="106"
            y="34"
            width="24"
            height="62"
            rx="3"
            fill={theme.id === 'futuristic' ? '#bae6fd' : theme.id === 'western' ? '#eab676' : '#fef3c7'}
            stroke={theme.id === 'futuristic' ? '#0284c7' : '#78350f'}
            strokeWidth="2.6"
          />
          {/* Center tall keep */}
          <rect
            x="56"
            y="24"
            width="36"
            height="72"
            rx="3"
            fill={theme.id === 'futuristic' ? '#f0f9ff' : '#fffef8'}
            stroke={theme.id === 'futuristic' ? '#0369a1' : '#78350f'}
            strokeWidth="2.6"
          />
          {/* Tower roofs */}
          <path
            d="M14 36 L30 12 L46 36 Z"
            fill={theme.id === 'fantasy' ? '#9333ea' : theme.id === 'futuristic' ? '#06b6d4' : theme.id === 'western' ? '#dc2626' : '#0ea5e9'}
            stroke="#1e293b"
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <path
            d="M102 36 L118 12 L134 36 Z"
            fill={theme.id === 'fantasy' ? '#ec4899' : theme.id === 'futuristic' ? '#ec4899' : theme.id === 'western' ? '#d97706' : '#f43f5e'}
            stroke="#1e293b"
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <path
            d="M50 26 L74 -4 L98 26 Z"
            fill={theme.id === 'fantasy' ? '#7c3aed' : theme.id === 'futuristic' ? '#2563eb' : theme.id === 'western' ? '#b45309' : '#2563eb'}
            stroke="#1e293b"
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          {/* Windows & arched gate */}
          <path d="M62 96 V72 Q74 61 86 72 V96 Z" fill="#7c2d12" stroke="#451a03" strokeWidth="2" />
          <circle cx="74" cy="40" r="6" fill="#fde047" stroke="#b45309" strokeWidth="2" />
          <rect x="27" y="48" width="6" height="10" rx="3" fill="#0ea5e9" />
          <rect x="115" y="48" width="6" height="10" rx="3" fill="#0ea5e9" />
          {/* Golden top flag */}
          <line x1="74" y1="-4" x2="74" y2="-16" stroke="#78350f" strokeWidth="2.4" />
          <path d="M74 -16 L90 -11 L74 -6 Z" fill="#facc15" stroke="#92400e" strokeWidth="1.2" />
        </g>

        {/* Bottom emblem badge */}
        <g>
          <rect
            x="110"
            y="357"
            width="180"
            height="26"
            rx="13"
            fill="rgba(15, 23, 42, 0.42)"
            stroke="rgba(255, 255, 255, 0.35)"
            strokeWidth="1.5"
          />
          <text
            x="200"
            y="375"
            textAnchor="middle"
            fill="#fffef5"
            fillOpacity="0.96"
            fontSize="12.5"
            fontWeight="800"
            letterSpacing="3.5"
            fontFamily="Fredoka, Nunito, sans-serif"
          >
            {theme.feltEmblemText}
          </text>
        </g>
      </svg>

      {/* Lightweight GPU animated ambient atmosphere */}
      <BoardAtmosphere themeId={theme.id} fxQuality={fxQuality} />

      {/* Tilted glowing 3D Chaos Deck Stack */}
      <div
        className={`pointer-events-none absolute left-2.5 top-[34%] sm:left-4 sm:top-[32%] z-10 transition-transform duration-300 ${
          chaosDeckActive ? 'scale-110 -rotate-3' : 'rotate-[-11deg]'
        }`}
        aria-hidden="true"
      >
        <div className="relative h-10 w-9 sm:h-16 sm:w-14">
          <div className={`absolute inset-0 translate-x-[4px] translate-y-[4px] rounded-md sm:rounded-lg border-2 shadow-md ${theme.chaosDeckBack}`} />
          <div className={`absolute inset-0 translate-x-[2px] translate-y-[2px] rounded-md sm:rounded-lg border-2 shadow-md ${theme.chaosDeckBack}`} />
          <div
            className={`relative flex h-full w-full flex-col items-center justify-center rounded-md sm:rounded-lg border-2 bg-gradient-to-br px-0.5 shadow-[0_8px_18px_rgba(88,28,135,0.5)] transition-all ${
              chaosDeckActive
                ? 'border-yellow-200 from-amber-400 via-fuchsia-500 to-purple-700 shadow-[0_0_24px_rgba(244,114,182,0.95)]'
                : theme.chaosDeckFront
            }`}
          >
            <span className="text-[12px] sm:text-lg leading-none drop-shadow">⚡</span>
            <span className="mt-0.5 text-[5px] sm:text-[7.5px] font-black tracking-tight text-white uppercase leading-none whitespace-nowrap drop-shadow">
              {chaosLabel}
            </span>
          </div>
        </div>
      </div>
    </>
  );
}


