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
    descId: 'Jelajah kota ikonik Nusantara & dunia di pulau taman cerah & kastil emas.',
    descEn: 'Iconic Nusantara & global cities on a sunny floating castle island.',
    previewSwatches: ['#0ea5e9', '#22c55e', '#f59e0b'],
    previewGradient: 'from-sky-400 via-emerald-300 to-amber-300',
    arenaBgClass: 'from-[#1890dc] via-[#4cc2f5] to-[#b8edff]',
    ambientGlowTop: 'bg-sky-200/45',
    ambientGlowBottom: 'bg-amber-200/45',
    rimClass: 'from-[#85c657] via-[#67ad42] to-[#b68952]',
    rimBorderColor: 'rgba(120, 72, 24, 0.72)',
    boardEdgeBg: 'linear-gradient(180deg, #b8a382 0%, #8c704c 52%, #5c4529 100%)',
    boardEdgeHighlight: 'rgba(255, 248, 220, 0.85)',
    feltBackground:
      'radial-gradient(ellipse at 50% 44%, #a8e063 0%, #73c84c 56%, #4da338 100%)',
    feltBorderColor: 'rgba(180, 128, 62, 0.72)',
    feltEmblemColor: '#fffbeb',
    feltEmblemText: 'WORLD TOUR',
    propertyTileSurface:
      'bg-gradient-to-b from-[#fffef8] via-[#fcf4e3] to-[#f2e2c0] hover:from-[#ffffff] hover:to-[#fae9c8] border border-[#c7a069]/80 text-[#3c2410]',
    specialTileSurfaces: {
      start: 'bg-gradient-to-br from-[#fef08a] via-[#facc15] to-[#f59e0b] border-[#b45309]/85 text-[#5a2607]',
      jail: 'bg-gradient-to-br from-[#cbd5e1] via-[#94a3b8] to-[#64748b] border-[#334155]/85 text-white',
      festival: 'bg-gradient-to-br from-[#fb7185] via-[#ec4899] to-[#f59e0b] border-[#9f1239]/80 text-white',
      flight: 'bg-gradient-to-br from-[#7dd3fc] via-[#0ea5e9] to-[#2563eb] border-[#0c4a6e]/80 text-white',
      chaos: 'bg-gradient-to-br from-[#d8b4fe] via-[#a855f7] to-[#6d28d9] border-[#581c87]/85 text-white',
      tax: 'bg-gradient-to-br from-[#fde68a] via-[#fbbf24] to-[#ea580c] border-[#9a3412]/80 text-[#4c1c05]',
    },
    chaosDeckFront: 'from-[#d8b4fe] via-[#9333ea] to-[#5b21b6] border-[#fef08a]',
    chaosDeckBack: 'bg-[#6d28d9] border-[#e9d5ff]/80',
    colorGroupOverrides: {
      cyan: { hex: '#0ea5e9', labelId: 'Asia Tenggara', labelEn: 'Southeast Asia' },
      emerald: { hex: '#22c55e', labelId: 'Asia Timur', labelEn: 'East Asia' },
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
    descId: 'Pulau melayang magis penuh rune bercahaya, hutan peri & kastil kristal.',
    descEn: 'Enchanted sky realm of glowing runes, fairy woods & crystal castles.',
    previewSwatches: ['#a855f7', '#14b8a6', '#fbbf24'],
    previewGradient: 'from-violet-400 via-teal-400 to-amber-300',
    arenaBgClass: 'from-[#4c1d95] via-[#2e1065] to-[#0f766e]',
    ambientGlowTop: 'bg-fuchsia-300/35',
    ambientGlowBottom: 'bg-emerald-300/30',
    rimClass: 'from-[#6d28d9] via-[#5b21b6] to-[#1e1b4b]',
    rimBorderColor: 'rgba(216, 180, 254, 0.72)',
    boardEdgeBg: 'linear-gradient(180deg, #8b5cf6 0%, #5b21b6 52%, #2e1065 100%)',
    boardEdgeHighlight: 'rgba(233, 213, 255, 0.85)',
    feltBackground:
      'radial-gradient(ellipse at 50% 44%, #34d399 0%, #0d9488 52%, #312e81 100%)',
    feltBorderColor: 'rgba(216, 180, 254, 0.65)',
    feltEmblemColor: '#fef3c7',
    feltEmblemText: 'ARCANA REALM',
    propertyTileSurface:
      'bg-gradient-to-b from-[#fffbff] via-[#f5ecff] to-[#e9d5ff] hover:from-[#ffffff] hover:to-[#e0c2ff] border border-[#a855f7]/60 text-[#3b0764]',
    specialTileSurfaces: {
      start: 'bg-gradient-to-br from-[#6ee7b7] via-[#10b981] to-[#facc15] border-[#065f46]/85 text-[#064e3b]',
      jail: 'bg-gradient-to-br from-[#94a3b8] via-[#475569] to-[#312e81] border-[#1e1b4b]/85 text-white',
      festival: 'bg-gradient-to-br from-[#f472b6] via-[#a855f7] to-[#facc15] border-[#581c87]/80 text-white',
      flight: 'bg-gradient-to-br from-[#5eead4] via-[#0ea5e9] to-[#6366f1] border-[#1e3a8a]/80 text-white',
      chaos: 'bg-gradient-to-br from-[#e879f9] via-[#9333ea] to-[#4c1d95] border-[#3b0764]/85 text-white',
      tax: 'bg-gradient-to-br from-[#fde047] via-[#f59e0b] to-[#be123c] border-[#881337]/80 text-white',
    },
    chaosDeckFront: 'from-[#e879f9] via-[#7e22ce] to-[#312e81] border-[#fde047]',
    chaosDeckBack: 'bg-[#4c1d95] border-[#f0abfc]/80',
    colorGroupOverrides: {
      cyan: { hex: '#10b981', labelId: 'Hutan Peri', labelEn: 'Elven Woods' },
      emerald: { hex: '#0ea5e9', labelId: 'Puncak Rune', labelEn: 'Rune Peaks' },
      amber: { hex: '#f59e0b', labelId: 'Kuil Cahaya', labelEn: 'Sun Temples' },
      rose: { hex: '#ec4899', labelId: 'Lembah Naga', labelEn: 'Dragon Vale' },
      violet: { hex: '#8b5cf6', labelId: 'Menara Arcana', labelEn: 'Arcane Spires' },
      gold: { hex: '#eab308', labelId: 'Takhta Raja', labelEn: 'Royal Crown' },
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
    descId: 'Arena futuristik neon cerah berenergi cyan elektrik, magenta & kuning hologram.',
    descEn: 'Vibrant high-contrast cyber skyline bursting with cyan, magenta & solar yellow.',
    previewSwatches: ['#06b6d4', '#ec4899', '#facc15'],
    previewGradient: 'from-cyan-400 via-fuchsia-500 to-yellow-300',
    arenaBgClass: 'from-[#0891b2] via-[#4f46e5] to-[#be185d]',
    ambientGlowTop: 'bg-cyan-300/40',
    ambientGlowBottom: 'bg-fuchsia-400/38',
    rimClass: 'from-[#22d3ee] via-[#0ea5e9] to-[#a21caf]',
    rimBorderColor: 'rgba(103, 232, 249, 0.85)',
    boardEdgeBg: 'linear-gradient(180deg, #06b6d4 0%, #6366f1 52%, #a21caf 100%)',
    boardEdgeHighlight: 'rgba(165, 243, 252, 0.92)',
    feltBackground:
      'radial-gradient(ellipse at 50% 44%, #22d3ee 0%, #0284c7 48%, #312e81 100%)',
    feltBorderColor: 'rgba(103, 232, 249, 0.78)',
    feltEmblemColor: '#fef08a',
    feltEmblemText: 'CYBER GRID 01',
    propertyTileSurface:
      'bg-gradient-to-b from-[#f0fdfa] via-[#e0f2fe] to-[#cffafe] hover:from-[#ffffff] hover:to-[#bae6fd] border border-[#0284c7]/65 text-[#0f172a]',
    specialTileSurfaces: {
      start: 'bg-gradient-to-br from-[#bef264] via-[#22c55e] to-[#06b6d4] border-[#14532d]/85 text-[#052e16]',
      jail: 'bg-gradient-to-br from-[#64748b] via-[#334155] to-[#be123c] border-[#0f172a]/85 text-white',
      festival: 'bg-gradient-to-br from-[#f472b6] via-[#ec4899] to-[#22d3ee] border-[#831843]/80 text-white',
      flight: 'bg-gradient-to-br from-[#67e8f9] via-[#0ea5e9] to-[#6366f1] border-[#0c4a6e]/80 text-white',
      chaos: 'bg-gradient-to-br from-[#f0abfc] via-[#c026d3] to-[#2563eb] border-[#701a75]/85 text-white',
      tax: 'bg-gradient-to-br from-[#fef08a] via-[#facc15] to-[#ec4899] border-[#854d0e]/80 text-[#3b0764]',
    },
    chaosDeckFront: 'from-[#22d3ee] via-[#d946ef] to-[#312e81] border-[#fef08a]',
    chaosDeckBack: 'bg-[#1e1b4b] border-[#67e8f9]/85',
    colorGroupOverrides: {
      cyan: { hex: '#06b6d4', labelId: 'Sektor Holo', labelEn: 'Holo Sector' },
      emerald: { hex: '#84cc16', labelId: 'Zona Plasma', labelEn: 'Plasma Zone' },
      amber: { hex: '#0284c7', labelId: 'Orbit Surya', labelEn: 'Solar Orbit' },
      rose: { hex: '#ec4899', labelId: 'Metro Neon', labelEn: 'Neon Metro' },
      violet: { hex: '#8b5cf6', labelId: 'Inti AI', labelEn: 'AI Core' },
      gold: { hex: '#eab308', labelId: 'Apex Nexus', labelEn: 'Apex Nexus' },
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
    descId: 'Ngarai emas senja hangat berbingkai kayu saloon & tambang koboi.',
    descEn: 'Warm golden-hour canyon framed in carved saloon wood & frontier gold.',
    previewSwatches: ['#f97316', '#facc15', '#92400e'],
    previewGradient: 'from-amber-300 via-orange-400 to-amber-700',
    arenaBgClass: 'from-[#ea580c] via-[#f59e0b] to-[#fde68a]',
    ambientGlowTop: 'bg-amber-200/45',
    ambientGlowBottom: 'bg-orange-400/35',
    rimClass: 'from-[#9a3412] via-[#7c2d12] to-[#451a03]',
    rimBorderColor: 'rgba(253, 224, 71, 0.72)',
    boardEdgeBg: 'linear-gradient(180deg, #b45309 0%, #78350f 52%, #451a03 100%)',
    boardEdgeHighlight: 'rgba(254, 240, 138, 0.85)',
    feltBackground:
      'radial-gradient(ellipse at 50% 44%, #f5c06b 0%, #d9822b 58%, #9a4414 100%)',
    feltBorderColor: 'rgba(253, 224, 71, 0.7)',
    feltEmblemColor: '#fffbeb',
    feltEmblemText: 'FRONTIER GOLD',
    propertyTileSurface:
      'bg-gradient-to-b from-[#fffaf0] via-[#faeacc] to-[#efd39f] hover:from-[#ffffff] hover:to-[#f5dcaf] border border-[#9a5c1d]/75 text-[#3e1e08]',
    specialTileSurfaces: {
      start: 'bg-gradient-to-br from-[#fef08a] via-[#f59e0b] to-[#d97706] border-[#78350f]/85 text-[#451a03]',
      jail: 'bg-gradient-to-br from-[#a8a29e] via-[#57534e] to-[#44403c] border-[#292524]/85 text-white',
      festival: 'bg-gradient-to-br from-[#fb923c] via-[#dc2626] to-[#facc15] border-[#7f1d1d]/80 text-white',
      flight: 'bg-gradient-to-br from-[#fcd34d] via-[#b45309] to-[#78350f] border-[#451a03]/80 text-white',
      chaos: 'bg-gradient-to-br from-[#fda4af] via-[#ea580c] to-[#9a3412] border-[#7c2d12]/85 text-white',
      tax: 'bg-gradient-to-br from-[#fde047] via-[#eab308] to-[#b91c1c] border-[#7f1d1d]/80 text-[#451a03]',
    },
    chaosDeckFront: 'from-[#fb923c] via-[#b91c1c] to-[#78350f] border-[#fef08a]',
    chaosDeckBack: 'bg-[#7c2d12] border-[#fde047]/80',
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
