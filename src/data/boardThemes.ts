import { BOARD_TILES, BuildingLevel, COLOR_GROUPS, ColorGroupId } from './boardData';
import type { Language } from '../context/LanguageContext';

export type ThemeId = 'world_tour' | 'fantasy' | 'futuristic' | 'western';
export type BoardViewMode = '3d' | '2d';

export const THEME_STORAGE_KEY = 'kastil_poly_theme';
export const BOARD_VIEW_STORAGE_KEY = 'kastil_poly_board_view';

export interface ThemedTileCopy {
  nameId: string;
  shortId: string;
  nameEn: string;
  shortEn: string;
}

export interface ThemedBuildingLabel {
  id: string;
  en: string;
  short: string;
}

export interface BoardThemeDef {
  id: ThemeId;
  emoji: string;
  nameId: string;
  nameEn: string;
  descId: string;
  descEn: string;
  previewSwatches: [string, string, string];
  previewGradient: string;
  arenaBgClass: string;
  ambientGlowTop: string;
  ambientGlowBottom: string;
  rimClass: string;
  rimBorderColor: string;
  boardEdgeBg: string;
  boardEdgeHighlight: string;
  feltBackground: string;
  feltBorderColor: string;
  feltEmblemColor: string;
  feltEmblemText: string;
  propertyTileSurface: string;
  specialTileSurfaces: Record<'start' | 'jail' | 'festival' | 'flight' | 'chaos' | 'tax', string>;
  chaosDeckFront: string;
  chaosDeckBack: string;
  colorGroupOverrides: Record<
    ColorGroupId,
    { hex: string; labelId: string; labelEn: string }
  >;
  specialLabels: Record<
    'start' | 'jail' | 'festival' | 'flight' | 'chaos' | 'tax',
    { id: string; en: string }
  >;
  buildingLabels: Record<BuildingLevel, ThemedBuildingLabel>;
  propertyTiles: Record<number, ThemedTileCopy>;
}

export const BOARD_THEME_ORDER: ThemeId[] = [
  'world_tour',
  'fantasy',
  'futuristic',
  'western',
];

export const BOARD_THEMES: Record<ThemeId, BoardThemeDef> = {
  world_tour: {
    id: 'world_tour',
    emoji: '🌍',
    nameId: 'World Tour',
    nameEn: 'World Tour',
    descId: 'Jelajah kota ikonik Nusantara & dunia bernuansa safir-emas mewah.',
    descEn: 'Iconic Nusantara & global cities in royal sapphire and gold.',
    previewSwatches: ['#0ea5e9', '#10b981', '#f59e0b'],
    previewGradient: 'from-sky-500/35 via-teal-600/30 to-amber-500/30',
    arenaBgClass: 'from-[#1a2234] via-[#111827] to-[#0b101d]',
    ambientGlowTop: 'bg-sky-500/14',
    ambientGlowBottom: 'bg-amber-400/12',
    rimClass: 'from-[#1f2c44] via-[#142034] to-[#0c1424]',
    rimBorderColor: 'rgba(253, 230, 138, 0.3)',
    boardEdgeBg: 'linear-gradient(180deg, #b45309 0%, #78350f 55%, #451a03 100%)',
    boardEdgeHighlight: 'rgba(253, 224, 71, 0.5)',
    feltBackground:
      'radial-gradient(ellipse at 50% 44%, rgba(16, 120, 112, 0.45) 0%, rgba(11, 56, 74, 0.74) 52%, rgba(9, 25, 45, 0.95) 100%)',
    feltBorderColor: 'rgba(252, 211, 77, 0.28)',
    feltEmblemColor: '#fef3c7',
    feltEmblemText: 'WORLD TOUR',
    propertyTileSurface:
      'bg-gradient-to-b from-[#25344f] via-[#1c2840] to-[#152035] hover:from-[#2d3f60] hover:to-[#1a2843] border border-white/20',
    specialTileSurfaces: {
      start: 'bg-gradient-to-br from-emerald-500/80 via-teal-600/75 to-amber-500/55 border-emerald-200/65',
      jail: 'bg-gradient-to-br from-slate-600/85 via-slate-800/90 to-indigo-950/90 border-slate-300/40',
      festival: 'bg-gradient-to-br from-fuchsia-600/70 via-purple-700/75 to-amber-500/65 border-amber-200/60',
      flight: 'bg-gradient-to-br from-sky-400/75 via-blue-600/80 to-indigo-700/85 border-sky-200/65',
      chaos: 'bg-gradient-to-br from-fuchsia-500/65 via-purple-700/75 to-indigo-800/85 border-fuchsia-300/60',
      tax: 'bg-gradient-to-br from-rose-600/70 via-red-700/75 to-amber-600/55 border-rose-300/55',
    },
    chaosDeckFront: 'from-fuchsia-600/95 via-purple-700/95 to-indigo-900/95 border-fuchsia-200/70',
    chaosDeckBack: 'bg-fuchsia-950/90 border-fuchsia-300/35',
    colorGroupOverrides: {
      cyan: { hex: '#06b6d4', labelId: 'Asia Tenggara', labelEn: 'Southeast Asia' },
      emerald: { hex: '#10b981', labelId: 'Asia Timur', labelEn: 'East Asia' },
      amber: { hex: '#f59e0b', labelId: 'Mediterania', labelEn: 'Mediterranean' },
      rose: { hex: '#f43f5e', labelId: 'Eropa Barat', labelEn: 'Western Europe' },
      violet: { hex: '#8b5cf6', labelId: 'Global Hub', labelEn: 'Global Hubs' },
      gold: { hex: '#eab308', labelId: 'Nusantara', labelEn: 'Nusantara' },
    },
    specialLabels: {
      start: { id: 'START', en: 'START' },
      jail: { id: 'KARANTINA', en: 'QUARANTINE' },
      festival: { id: 'FESTIVAL', en: 'FESTIVAL' },
      flight: { id: 'PESAWAT', en: 'FLIGHT' },
      chaos: { id: 'CHAOS', en: 'CHAOS' },
      tax: { id: 'PAJAK', en: 'TAX' },
    },
    buildingLabels: {
      0: { id: 'Tanah', en: 'Land', short: 'Lv.0' },
      1: { id: 'Rumah', en: 'House', short: 'Lv.1' },
      2: { id: 'Villa', en: 'Villa', short: 'Lv.2' },
      3: { id: 'Hotel', en: 'Hotel', short: 'Lv.3' },
      4: { id: 'LANDMARK', en: 'LANDMARK', short: 'LM' },
    },
    propertyTiles: {
      1: { nameId: 'Hanoi', shortId: 'Hanoi', nameEn: 'Hanoi', shortEn: 'Hanoi' },
      2: { nameId: 'Manila', shortId: 'Manila', nameEn: 'Manila', shortEn: 'Manila' },
      4: { nameId: 'Bangkok', shortId: 'Bangkok', nameEn: 'Bangkok', shortEn: 'Bangkok' },
      5: { nameId: 'Kuala Lumpur', shortId: 'KL', nameEn: 'Kuala Lumpur', shortEn: 'KL' },
      6: { nameId: 'Taipei', shortId: 'Taipei', nameEn: 'Taipei', shortEn: 'Taipei' },
      8: { nameId: 'Seoul', shortId: 'Seoul', nameEn: 'Seoul', shortEn: 'Seoul' },
      9: { nameId: 'Cairo', shortId: 'Cairo', nameEn: 'Cairo', shortEn: 'Cairo' },
      11: { nameId: 'Athena', shortId: 'Athena', nameEn: 'Athens', shortEn: 'Athens' },
      13: { nameId: 'Istanbul', shortId: 'Istanbul', nameEn: 'Istanbul', shortEn: 'Istanbul' },
      15: { nameId: 'Roma', shortId: 'Roma', nameEn: 'Rome', shortEn: 'Rome' },
      16: { nameId: 'Paris', shortId: 'Paris', nameEn: 'Paris', shortEn: 'Paris' },
      18: { nameId: 'London', shortId: 'London', nameEn: 'London', shortEn: 'London' },
      19: { nameId: 'Dubai', shortId: 'Dubai', nameEn: 'Dubai', shortEn: 'Dubai' },
      20: { nameId: 'New York', shortId: 'N.York', nameEn: 'New York', shortEn: 'N.York' },
      22: { nameId: 'Tokyo', shortId: 'Tokyo', nameEn: 'Tokyo', shortEn: 'Tokyo' },
      23: { nameId: 'Bandung', shortId: 'Bandung', nameEn: 'Bandung', shortEn: 'Bandung' },
      25: { nameId: 'Jakarta', shortId: 'Jakarta', nameEn: 'Jakarta', shortEn: 'Jakarta' },
      27: { nameId: 'Bali', shortId: 'Bali', nameEn: 'Bali', shortEn: 'Bali' },
    },
  },

  fantasy: {
    id: 'fantasy',
    emoji: '🐉',
    nameId: 'Kerajaan Fantasi',
    nameEn: 'Fantasy Kingdom',
    descId: 'Dunia sihir bertatah rune kuno, hutan peri & citadel kristal bercahaya.',
    descEn: 'Ancient rune-carved realms, enchanted woods & glowing crystal citadels.',
    previewSwatches: ['#9333ea', '#10b981', '#fbbf24'],
    previewGradient: 'from-purple-600/40 via-emerald-600/30 to-amber-400/30',
    arenaBgClass: 'from-[#221438] via-[#121c22] to-[#0a0f18]',
    ambientGlowTop: 'bg-purple-500/18',
    ambientGlowBottom: 'bg-emerald-400/15',
    rimClass: 'from-[#2f234a] via-[#1c2335] to-[#121824]',
    rimBorderColor: 'rgba(192, 132, 252, 0.36)',
    boardEdgeBg: 'linear-gradient(180deg, #581c87 0%, #3b0764 55%, #1e1b4b 100%)',
    boardEdgeHighlight: 'rgba(216, 180, 254, 0.55)',
    feltBackground:
      'radial-gradient(ellipse at 50% 45%, rgba(88, 28, 135, 0.45) 0%, rgba(17, 72, 62, 0.72) 54%, rgba(14, 15, 34, 0.96) 100%)',
    feltBorderColor: 'rgba(167, 243, 208, 0.3)',
    feltEmblemColor: '#d8b4fe',
    feltEmblemText: 'ARCANA REALM',
    propertyTileSurface:
      'bg-gradient-to-b from-[#2c2548] via-[#1e263c] to-[#141a2b] hover:from-[#39305e] hover:to-[#222d46] border border-purple-200/25',
    specialTileSurfaces: {
      start: 'bg-gradient-to-br from-emerald-500/80 via-green-700/80 to-amber-400/60 border-emerald-200/70',
      jail: 'bg-gradient-to-br from-zinc-700/90 via-stone-900/95 to-purple-950/90 border-stone-400/45',
      festival: 'bg-gradient-to-br from-violet-600/80 via-fuchsia-700/80 to-amber-400/65 border-amber-200/65',
      flight: 'bg-gradient-to-br from-teal-500/80 via-indigo-700/85 to-purple-800/85 border-teal-200/65',
      chaos: 'bg-gradient-to-br from-purple-600/75 via-fuchsia-800/80 to-amber-500/50 border-purple-300/65',
      tax: 'bg-gradient-to-br from-amber-700/75 via-rose-800/80 to-stone-900/85 border-amber-300/55',
    },
    chaosDeckFront: 'from-violet-600/95 via-purple-800/95 to-emerald-900/95 border-amber-200/70',
    chaosDeckBack: 'bg-purple-950/95 border-purple-300/40',
    colorGroupOverrides: {
      cyan: { hex: '#34d399', labelId: 'Hutan Peri', labelEn: 'Elven Woods' },
      emerald: { hex: '#38bdf8', labelId: 'Puncak Rune', labelEn: 'Rune Peaks' },
      amber: { hex: '#fbbf24', labelId: 'Kuil Cahaya', labelEn: 'Sun Temples' },
      rose: { hex: '#f472b6', labelId: 'Lembah Naga', labelEn: 'Dragon Vale' },
      violet: { hex: '#a855f7', labelId: 'Menara Arcana', labelEn: 'Arcane Spires' },
      gold: { hex: '#f59e0b', labelId: 'Takhta Raja', labelEn: 'Royal Crown' },
    },
    specialLabels: {
      start: { id: 'GERBANG', en: 'GATE' },
      jail: { id: 'DUNGEON', en: 'DUNGEON' },
      festival: { id: 'FEST.SIHIR', en: 'MAGIC FEST' },
      flight: { id: 'PORTAL', en: 'DRAGON GATE' },
      chaos: { id: 'TAKDIR', en: 'FATE' },
      tax: { id: 'UPETI', en: 'TRIBUTE' },
    },
    buildingLabels: {
      0: { id: 'Tanah Rune', en: 'Rune Plot', short: 'Lv.0' },
      1: { id: 'Pondok Kayu', en: 'Wood Cabin', short: 'Lv.1' },
      2: { id: 'Menara Sihir', en: 'Mage Tower', short: 'Lv.2' },
      3: { id: 'Benteng Batu', en: 'Stone Keep', short: 'Lv.3' },
      4: { id: 'Citadel Kristal', en: 'Crystal Citadel', short: 'LM' },
    },
    propertyTiles: {
      1: { nameId: 'Desa Elf', shortId: 'Desa Elf', nameEn: 'Elven Village', shortEn: 'Elven' },
      2: { nameId: 'Hutan Peri', shortId: 'Hutan Peri', nameEn: 'Fairy Woods', shortEn: 'Woods' },
      4: { nameId: 'Sungai Kristal', shortId: 'S.Kristal', nameEn: 'Crystal River', shortEn: 'Crystal' },
      5: { nameId: 'Lembah Kurcaci', shortId: 'Kurcaci', nameEn: 'Dwarf Valley', shortEn: 'Dwarf' },
      6: { nameId: 'Menara Awan', shortId: 'M.Awan', nameEn: 'Cloud Spire', shortEn: 'Cloud' },
      8: { nameId: 'Jembatan Rune', shortId: 'J.Rune', nameEn: 'Rune Bridge', shortEn: 'Rune' },
      9: { nameId: 'Oasis Kuno', shortId: 'Oasis', nameEn: 'Ancient Oasis', shortEn: 'Oasis' },
      11: { nameId: 'Kuil Bulan', shortId: 'K.Bulan', nameEn: 'Moon Temple', shortEn: 'Moon' },
      13: { nameId: 'Gerbang Surya', shortId: 'G.Surya', nameEn: 'Sun Gate', shortEn: 'Sun' },
      15: { nameId: 'Benteng Besi', shortId: 'B.Besi', nameEn: 'Iron Bastion', shortEn: 'Iron' },
      16: { nameId: 'Danau Naga', shortId: 'D.Naga', nameEn: 'Dragon Lake', shortEn: 'Dragon' },
      18: { nameId: 'Puncak Salju', shortId: 'P.Salju', nameEn: 'Frost Peak', shortEn: 'Frost' },
      19: { nameId: 'Menara Penyihir', shortId: 'Penyihir', nameEn: 'Wizard Tower', shortEn: 'Wizard' },
      20: { nameId: 'Pulau Melayang', shortId: 'P.Layang', nameEn: 'Sky Island', shortEn: 'Sky' },
      22: { nameId: 'Istana Bintang', shortId: 'I.Bintang', nameEn: 'Star Palace', shortEn: 'Star' },
      23: { nameId: 'Kota Emas', shortId: 'Kota Emas', nameEn: 'Golden City', shortEn: 'Gold' },
      25: { nameId: 'Tahta Kristal', shortId: 'T.Kristal', nameEn: 'Crystal Throne', shortEn: 'Throne' },
      27: { nameId: 'Kastil Agung', shortId: 'K.Agung', nameEn: 'Grand Castle', shortEn: 'Castle' },
    },
  },

  futuristic: {
    id: 'futuristic',
    emoji: '🤖',
    nameId: 'Cyber Futuristic',
    nameEn: 'Cyber Futuristic',
    descId: 'Kota sirkuit neon obsidian berenergi cyan elektrik, magenta & acid lime.',
    descEn: 'Neon obsidian circuit grid powered by electric cyan, magenta & lime.',
    previewSwatches: ['#06b6d4', '#ec4899', '#a3e635'],
    previewGradient: 'from-cyan-500/35 via-fuchsia-600/30 to-lime-400/25',
    arenaBgClass: 'from-[#070b14] via-[#0b1020] to-[#05070e]',
    ambientGlowTop: 'bg-cyan-400/18',
    ambientGlowBottom: 'bg-fuchsia-500/16',
    rimClass: 'from-[#0f172a] via-[#0a101d] to-[#060912]',
    rimBorderColor: 'rgba(34, 211, 238, 0.45)',
    boardEdgeBg: 'linear-gradient(180deg, #0891b2 0%, #701a75 55%, #090d16 100%)',
    boardEdgeHighlight: 'rgba(34, 211, 238, 0.75)',
    feltBackground:
      'radial-gradient(ellipse at 50% 45%, rgba(8, 145, 178, 0.28) 0%, rgba(17, 24, 39, 0.86) 54%, rgba(5, 8, 18, 0.98) 100%)',
    feltBorderColor: 'rgba(34, 211, 238, 0.38)',
    feltEmblemColor: '#67e8f9',
    feltEmblemText: 'CYBER GRID 01',
    propertyTileSurface:
      'bg-gradient-to-b from-[#11192e] via-[#0c1324] to-[#080d1a] hover:from-[#172342] hover:to-[#0f1830] border border-cyan-300/25',
    specialTileSurfaces: {
      start: 'bg-gradient-to-br from-lime-500/75 via-emerald-600/80 to-cyan-600/75 border-lime-200/70',
      jail: 'bg-gradient-to-br from-slate-800/95 via-zinc-900/95 to-rose-950/90 border-cyan-400/40',
      festival: 'bg-gradient-to-br from-pink-500/75 via-fuchsia-700/80 to-cyan-500/65 border-pink-200/70',
      flight: 'bg-gradient-to-br from-cyan-400/75 via-sky-600/85 to-indigo-800/85 border-cyan-200/75',
      chaos: 'bg-gradient-to-br from-fuchsia-500/75 via-purple-700/80 to-cyan-500/60 border-fuchsia-300/70',
      tax: 'bg-gradient-to-br from-rose-600/75 via-pink-800/80 to-slate-900/90 border-rose-300/65',
    },
    chaosDeckFront: 'from-cyan-500/90 via-fuchsia-600/90 to-slate-900/95 border-cyan-200/80',
    chaosDeckBack: 'bg-slate-950/95 border-cyan-400/45',
    colorGroupOverrides: {
      cyan: { hex: '#22d3ee', labelId: 'Sektor Holo', labelEn: 'Holo Sector' },
      emerald: { hex: '#a3e635', labelId: 'Zona Plasma', labelEn: 'Plasma Zone' },
      amber: { hex: '#38bdf8', labelId: 'Orbit Surya', labelEn: 'Solar Orbit' },
      rose: { hex: '#ec4899', labelId: 'Metro Neon', labelEn: 'Neon Metro' },
      violet: { hex: '#c084fc', labelId: 'Inti AI', labelEn: 'AI Core' },
      gold: { hex: '#facc15', labelId: 'Apex Nexus', labelEn: 'Apex Nexus' },
    },
    specialLabels: {
      start: { id: 'WARP GATE', en: 'WARP GATE' },
      jail: { id: 'ISOLASI', en: 'LOCKDOWN' },
      festival: { id: 'OVERCLOCK', en: 'OVERCLOCK' },
      flight: { id: 'HYPER JUMP', en: 'HYPER JUMP' },
      chaos: { id: 'GLITCH', en: 'GLITCH' },
      tax: { id: 'PAJAK DATA', en: 'DATA TAX' },
    },
    buildingLabels: {
      0: { id: 'Zona Data', en: 'Data Node', short: 'Lv.0' },
      1: { id: 'Holo-Pod', en: 'Holo-Pod', short: 'Lv.1' },
      2: { id: 'Cyber Lab', en: 'Cyber Lab', short: 'Lv.2' },
      3: { id: 'Neon Skyscraper', en: 'Neon Tower', short: 'Lv.3' },
      4: { id: 'Megastructure', en: 'Megastructure', short: 'LM' },
    },
    propertyTiles: {
      1: { nameId: 'Sektor Neo-01', shortId: 'Neo-01', nameEn: 'Sector Neo-01', shortEn: 'Neo-01' },
      2: { nameId: 'Pasar Holo', shortId: 'Holo', nameEn: 'Holo Market', shortEn: 'Holo' },
      4: { nameId: 'Dermaga Drone', shortId: 'Drone', nameEn: 'Drone Dock', shortEn: 'Drone' },
      5: { nameId: 'Lab Quantum', shortId: 'Quantum', nameEn: 'Quantum Lab', shortEn: 'Quantum' },
      6: { nameId: 'Menara Plasma', shortId: 'Plasma', nameEn: 'Plasma Tower', shortEn: 'Plasma' },
      8: { nameId: 'Koridor Laser', shortId: 'Laser', nameEn: 'Laser Grid', shortEn: 'Laser' },
      9: { nameId: 'Kubah Mars', shortId: 'Mars', nameEn: 'Mars Dome', shortEn: 'Mars' },
      11: { nameId: 'Basis Bulan', shortId: 'Bulan', nameEn: 'Lunar Base', shortEn: 'Lunar' },
      13: { nameId: 'Stasiun Solar', shortId: 'Solar', nameEn: 'Solar Array', shortEn: 'Solar' },
      15: { nameId: 'Neo-Tokyo', shortId: 'Neo-TYO', nameEn: 'Neo-Tokyo', shortEn: 'Neo-TYO' },
      16: { nameId: 'Cyber-Seoul', shortId: 'C-Seoul', nameEn: 'Cyber-Seoul', shortEn: 'C-Seoul' },
      18: { nameId: 'Metro-X', shortId: 'Metro-X', nameEn: 'Metro-X', shortEn: 'Metro-X' },
      19: { nameId: 'Menara AI', shortId: 'AI Hub', nameEn: 'AI Spire', shortEn: 'AI Hub' },
      20: { nameId: 'Inti Reaktor', shortId: 'Reaktor', nameEn: 'Reactor Core', shortEn: 'Reactor' },
      22: { nameId: 'Orbit Ring', shortId: 'Orbit', nameEn: 'Orbital Ring', shortEn: 'Orbit' },
      23: { nameId: 'Nexus Emas', shortId: 'Nexus', nameEn: 'Gold Nexus', shortEn: 'Nexus' },
      25: { nameId: 'Menara Apex', shortId: 'Apex', nameEn: 'Apex Spire', shortEn: 'Apex' },
      27: { nameId: 'Cyber Citadel', shortId: 'Citadel', nameEn: 'Cyber Citadel', shortEn: 'Citadel' },
    },
  },

  western: {
    id: 'western',
    emoji: '🤠',
    nameId: 'Wild Western',
    nameEn: 'Wild Western',
    descId: 'Peta emas tambang koboi di atas meja kayu mahoni senja ngarai.',
    descEn: 'Frontier gold-rush canyon map on warm mahogany saloon timber.',
    previewSwatches: ['#d97706', '#9a3412', '#facc15'],
    previewGradient: 'from-amber-600/40 via-orange-800/35 to-yellow-500/25',
    arenaBgClass: 'from-[#281610] via-[#1c120d] to-[#110b08]',
    ambientGlowTop: 'bg-orange-500/18',
    ambientGlowBottom: 'bg-amber-400/14',
    rimClass: 'from-[#4a2617] via-[#341a0f] to-[#231109]',
    rimBorderColor: 'rgba(251, 191, 36, 0.36)',
    boardEdgeBg: 'linear-gradient(180deg, #92400e 0%, #5c260a 55%, #2d1205 100%)',
    boardEdgeHighlight: 'rgba(251, 191, 36, 0.52)',
    feltBackground:
      'radial-gradient(ellipse at 50% 45%, rgba(180, 83, 9, 0.38) 0%, rgba(101, 47, 23, 0.78) 54%, rgba(36, 17, 10, 0.96) 100%)',
    feltBorderColor: 'rgba(253, 224, 71, 0.32)',
    feltEmblemColor: '#fde68a',
    feltEmblemText: 'FRONTIER GOLD',
    propertyTileSurface:
      'bg-gradient-to-b from-[#3d261a] via-[#2e1c13] to-[#21140d] hover:from-[#4e3121] hover:to-[#2b1a11] border border-amber-200/25',
    specialTileSurfaces: {
      start: 'bg-gradient-to-br from-amber-500/85 via-orange-600/80 to-yellow-700/75 border-amber-200/70',
      jail: 'bg-gradient-to-br from-stone-700/90 via-stone-900/95 to-amber-950/90 border-stone-400/45',
      festival: 'bg-gradient-to-br from-orange-500/80 via-red-700/80 to-amber-500/70 border-amber-200/70',
      flight: 'bg-gradient-to-br from-amber-600/80 via-yellow-800/85 to-stone-800/85 border-amber-200/65',
      chaos: 'bg-gradient-to-br from-rose-600/75 via-orange-700/80 to-amber-700/75 border-amber-300/65',
      tax: 'bg-gradient-to-br from-red-700/80 via-rose-900/85 to-stone-900/90 border-rose-300/55',
    },
    chaosDeckFront: 'from-orange-600/95 via-red-800/95 to-amber-900/95 border-amber-200/75',
    chaosDeckBack: 'bg-stone-950/95 border-amber-400/40',
    colorGroupOverrides: {
      cyan: { hex: '#38bdf8', labelId: 'Sungai Barat', labelEn: 'Creek Trail' },
      emerald: { hex: '#84cc16', labelId: 'Bukit Saloon', labelEn: 'Saloon Ridge' },
      amber: { hex: '#f97316', labelId: 'Ngarai Elang', labelEn: 'Eagle Canyon' },
      rose: { hex: '#ef4444', labelId: 'Jalur Besi', labelEn: 'Iron Rails' },
      violet: { hex: '#d97706', labelId: 'Kota Frontier', labelEn: 'Frontier Town' },
      gold: { hex: '#facc15', labelId: 'El Dorado', labelEn: 'El Dorado' },
    },
    specialLabels: {
      start: { id: 'STASIUN', en: 'DEPOT' },
      jail: { id: 'SHERIFF', en: 'JAILHOUSE' },
      festival: { id: 'RODEO', en: 'RODEO' },
      flight: { id: 'KERETA', en: 'COACH' },
      chaos: { id: 'DUEL', en: 'DUEL' },
      tax: { id: 'UPETI', en: 'GOLD TAX' },
    },
    buildingLabels: {
      0: { id: 'Lahan Koboi', en: 'Claim Plot', short: 'Lv.0' },
      1: { id: 'Tenda Koboi', en: 'Cowboy Tent', short: 'Lv.1' },
      2: { id: 'Saloon Kayu', en: 'Wood Saloon', short: 'Lv.2' },
      3: { id: 'Grand Hotel', en: 'Grand Hotel', short: 'Lv.3' },
      4: { id: 'Benteng Emas', en: 'Golden Fort', short: 'LM' },
    },
    propertyTiles: {
      1: { nameId: 'Dusty Creek', shortId: 'D.Creek', nameEn: 'Dusty Creek', shortEn: 'D.Creek' },
      2: { nameId: 'Pos Kuda', shortId: 'Pos Kuda', nameEn: 'Pony Post', shortEn: 'Pony' },
      4: { nameId: 'Padang Kaktus', shortId: 'Kaktus', nameEn: 'Cactus Flat', shortEn: 'Cactus' },
      5: { nameId: 'Saloon Tua', shortId: 'Saloon', nameEn: 'Old Saloon', shortEn: 'Saloon' },
      6: { nameId: 'Jembatan Kayu', shortId: 'J.Kayu', nameEn: 'Timber Bridge', shortEn: 'Timber' },
      8: { nameId: 'Bukit Merah', shortId: 'B.Merah', nameEn: 'Red Mesa', shortEn: 'Mesa' },
      9: { nameId: 'Stasiun Uap', shortId: 'S.Uap', nameEn: 'Steam Depot', shortEn: 'Steam' },
      11: { nameId: 'Lembah Sungai', shortId: 'L.Sungai', nameEn: 'River Gulch', shortEn: 'Gulch' },
      13: { nameId: 'Ngarai Elang', shortId: 'N.Elang', nameEn: 'Eagle Canyon', shortEn: 'Canyon' },
      15: { nameId: 'Tambang Tembaga', shortId: 'Tembaga', nameEn: 'Copper Mine', shortEn: 'Copper' },
      16: { nameId: 'Kota Tambang', shortId: 'Tambang', nameEn: 'Boom Town', shortEn: 'Boom' },
      18: { nameId: 'Jalur Kereta', shortId: 'Rel Besi', nameEn: 'Railroad', shortEn: 'Rail' },
      19: { nameId: 'Tambang Perak', shortId: 'Perak', nameEn: 'Silver Mine', shortEn: 'Silver' },
      20: { nameId: 'Bank Frontier', shortId: 'Frontier', nameEn: 'Frontier Bank', shortEn: 'Bank' },
      22: { nameId: 'Fort Apache', shortId: 'Apache', nameEn: 'Fort Apache', shortEn: 'Apache' },
      23: { nameId: 'Ngarai Emas', shortId: 'N.Emas', nameEn: 'Gold Canyon', shortEn: 'Gold' },
      25: { nameId: 'Kota Sheriff', shortId: 'Sheriff', nameEn: 'Sheriff Town', shortEn: 'Sheriff' },
      27: { nameId: 'El Dorado', shortId: 'ElDorado', nameEn: 'El Dorado', shortEn: 'ElDorado' },
    },
  },
};

export function isValidThemeId(val: unknown): val is ThemeId {
  return val === 'world_tour' || val === 'fantasy' || val === 'futuristic' || val === 'western';
}

export function getThemedTileCopy(
  themeId: ThemeId,
  tileIndex: number,
  language: Language
): { name: string; shortName: string } {
  const theme = BOARD_THEMES[themeId] ?? BOARD_THEMES.world_tour;
  const baseTile = BOARD_TILES[tileIndex];
  if (!baseTile) {
    return { name: `#${tileIndex}`, shortName: `#${tileIndex}` };
  }

  if (baseTile.type !== 'property') {
    const sp = theme.specialLabels[baseTile.type];
    const label = language === 'id' ? sp.id : sp.en;
    return { name: label, shortName: label };
  }

  const themed = theme.propertyTiles[tileIndex];
  if (!themed) {
    return { name: baseTile.name, shortName: baseTile.shortName };
  }
  return language === 'id'
    ? { name: themed.nameId, shortName: themed.shortId }
    : { name: themed.nameEn, shortName: themed.shortEn };
}

export function getThemedColorGroup(
  themeId: ThemeId,
  groupId: ColorGroupId,
  language: Language
): { hex: string; label: string } {
  const theme = BOARD_THEMES[themeId] ?? BOARD_THEMES.world_tour;
  const over = theme.colorGroupOverrides[groupId];
  const base = COLOR_GROUPS[groupId];
  return {
    hex: over?.hex ?? base.hex,
    label: language === 'id' ? over?.labelId ?? base.labelId : over?.labelEn ?? base.labelEn,
  };
}

export function getThemedBuildingLabel(
  themeId: ThemeId,
  level: BuildingLevel,
  language: Language
): { label: string; short: string } {
  const theme = BOARD_THEMES[themeId] ?? BOARD_THEMES.world_tour;
  const entry = theme.buildingLabels[level];
  return {
    label: language === 'id' ? entry.id : entry.en,
    short: entry.short,
  };
}
