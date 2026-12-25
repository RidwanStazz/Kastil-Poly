export type ColorGroupId =
  | 'cyan'
  | 'emerald'
  | 'amber'
  | 'rose'
  | 'violet'
  | 'gold';

export type TileType =
  | 'start'
  | 'property'
  | 'chaos'
  | 'jail'
  | 'tax'
  | 'festival'
  | 'flight';

export type BuildingLevel = 0 | 1 | 2 | 3 | 4;

export interface BoardTile {
  index: number;
  type: TileType;
  name: string;
  shortName: string;
  colorGroup?: ColorGroupId;
  price?: number;
  /** Upgrade costs for going from Lv.0->1, 1->2, 2->3, 3->4 */
  upgradeCosts?: [number, number, number, number];
  /** Base rent for Lv.0 (Land), Lv.1 (House), Lv.2 (Villa), Lv.3 (Hotel), Lv.4 (Landmark) */
  rents?: [number, number, number, number, number];
  /** CSS Grid 1-indexed row and column inside 8x8 board */
  row: number;
  col: number;
  /** Which side of the board this tile sits on (for oriented color strip) */
  side: 'corner' | 'bottom' | 'left' | 'top' | 'right';
}

export interface ColorGroupMeta {
  id: ColorGroupId;
  labelId: string;
  labelEn: string;
  hex: string;
  softBg: string;
  borderHex: string;
  tileIndices: number[];
}

export interface PlayerPreset {
  id: number;
  defaultNameId: string;
  defaultNameEn: string;
  color: string;
  lightColor: string;
  ringClass: string;
  badgeText: string;
}

export const GAME_CONSTANTS = {
  BOARD_SIZE: 28,
  STARTING_CASH: 1500,
  MAX_ROUNDS: 15,
  PASS_START_BONUS: 200,
  LAND_START_BONUS: 300,
  JAIL_INDEX: 7,
  FESTIVAL_INDEX: 14,
  FLIGHT_INDEX: 21,
  JAIL_WAIT_TURNS: 2,
  JAIL_FINE: 100,
  FLIGHT_COST: 100,
  TAX_RATE: 0.1,
  MONOPOLY_MULTIPLIER: 1.5,
  FESTIVAL_MULTIPLIER: 2,
  CHAOS_BONUS: 150,
  CHAOS_PENALTY: 100,
  HOP_DURATION_MS: 170,
  MAX_CONSECUTIVE_DOUBLES: 2,
} as const;

export const COLOR_GROUPS: Record<ColorGroupId, ColorGroupMeta> = {
  cyan: {
    id: 'cyan',
    labelId: 'Asia Tenggara',
    labelEn: 'Southeast Asia',
    hex: '#06b6d4',
    softBg: 'rgba(6, 182, 212, 0.2)',
    borderHex: 'rgba(6, 182, 212, 0.55)',
    tileIndices: [1, 2, 4],
  },
  emerald: {
    id: 'emerald',
    labelId: 'Asia Timur',
    labelEn: 'East Asia',
    hex: '#10b981',
    softBg: 'rgba(16, 185, 129, 0.2)',
    borderHex: 'rgba(16, 185, 129, 0.55)',
    tileIndices: [5, 6, 8],
  },
  amber: {
    id: 'amber',
    labelId: 'Mediterania',
    labelEn: 'Mediterranean',
    hex: '#f59e0b',
    softBg: 'rgba(245, 158, 11, 0.2)',
    borderHex: 'rgba(245, 158, 11, 0.55)',
    tileIndices: [9, 11, 13],
  },
  rose: {
    id: 'rose',
    labelId: 'Eropa Barat',
    labelEn: 'Western Europe',
    hex: '#f43f5e',
    softBg: 'rgba(244, 63, 94, 0.2)',
    borderHex: 'rgba(244, 63, 94, 0.55)',
    tileIndices: [15, 16, 18],
  },
  violet: {
    id: 'violet',
    labelId: 'Global Hub',
    labelEn: 'Global Hubs',
    hex: '#8b5cf6',
    softBg: 'rgba(139, 92, 246, 0.2)',
    borderHex: 'rgba(139, 92, 246, 0.55)',
    tileIndices: [19, 20, 22],
  },
  gold: {
    id: 'gold',
    labelId: 'Nusantara',
    labelEn: 'Nusantara',
    hex: '#eab308',
    softBg: 'rgba(234, 179, 8, 0.22)',
    borderHex: 'rgba(234, 179, 8, 0.6)',
    tileIndices: [23, 25, 27],
  },
};

export const COLOR_GROUP_ORDER: ColorGroupId[] = [
  'cyan',
  'emerald',
  'amber',
  'rose',
  'violet',
  'gold',
];

export interface PlayerAvatarDef {
  id: string;
  emoji: string;
  labelId: string;
  labelEn: string;
}

export const PLAYER_AVATARS: PlayerAvatarDef[] = [
  { id: 'sultan', emoji: '👑', labelId: 'Sultan', labelEn: 'Sultan' },
  { id: 'fox', emoji: '🦊', labelId: 'Rubah', labelEn: 'Fox' },
  { id: 'cyborg', emoji: '🤖', labelId: 'Cyborg', labelEn: 'Cyborg' },
  { id: 'lion', emoji: '🦁', labelId: 'Singa', labelEn: 'Lion' },
  { id: 'wizard', emoji: '🧙‍♂️', labelId: 'Penyihir', labelEn: 'Wizard' },
  { id: 'dragon', emoji: '🐉', labelId: 'Naga', labelEn: 'Dragon' },
];

export const PLAYER_PRESETS: PlayerPreset[] = [
  {
    id: 0,
    defaultNameId: 'Raka',
    defaultNameEn: 'Alex',
    color: '#eab308',
    lightColor: '#fef08a',
    ringClass: 'ring-yellow-400',
    badgeText: 'P1',
  },
  {
    id: 1,
    defaultNameId: 'Sinta',
    defaultNameEn: 'Maya',
    color: '#06b6d4',
    lightColor: '#a5f3fc',
    ringClass: 'ring-cyan-400',
    badgeText: 'P2',
  },
  {
    id: 2,
    defaultNameId: 'Bima',
    defaultNameEn: 'Liam',
    color: '#fb7185',
    lightColor: '#fecdd3',
    ringClass: 'ring-rose-400',
    badgeText: 'P3',
  },
  {
    id: 3,
    defaultNameId: 'Dira',
    defaultNameEn: 'Nora',
    color: '#10b981',
    lightColor: '#a7f3d0',
    ringClass: 'ring-emerald-400',
    badgeText: 'P4',
  },
  {
    id: 4,
    defaultNameId: 'Arga',
    defaultNameEn: 'Leo',
    color: '#8b5cf6',
    lightColor: '#ddd6fe',
    ringClass: 'ring-violet-400',
    badgeText: 'P5',
  },
  {
    id: 5,
    defaultNameId: 'Nadia',
    defaultNameEn: 'Zoe',
    color: '#f59e0b',
    lightColor: '#fde68a',
    ringClass: 'ring-amber-400',
    badgeText: 'P6',
  },
];

function makeProperty(
  index: number,
  name: string,
  shortName: string,
  colorGroup: ColorGroupId,
  price: number,
  row: number,
  col: number,
  side: BoardTile['side']
): BoardTile {
  const unit = Math.max(20, Math.round((price * 0.45) / 10) * 10);
  const landRent = Math.max(20, Math.round((price * 0.2) / 5) * 5);
  const rents: [number, number, number, number, number] = [
    landRent,
    Math.round((price * 0.42) / 10) * 10,
    Math.round((price * 0.72) / 10) * 10,
    Math.round((price * 1.1) / 10) * 10,
    Math.round((price * 1.6) / 10) * 10,
  ];
  return {
    index,
    type: 'property',
    name,
    shortName,
    colorGroup,
    price,
    upgradeCosts: [unit, Math.round((unit * 1.2) / 10) * 10, Math.round((unit * 1.45) / 10) * 10, Math.round((unit * 1.75) / 10) * 10],
    rents,
    row,
    col,
    side,
  };
}

/**
 * 28 tiles arranged clockwise around an 8x8 CSS Grid perimeter:
 * 0 START (8,8) -> bottom row left -> 7 KARANTINA (8,1) -> left col up ->
 * 14 FESTIVAL (1,1) -> top row right -> 21 PESAWAT (1,8) -> right col down -> back to 0.
 */
export const BOARD_TILES: BoardTile[] = [
  // Bottom Row (Right to Left: 0..7)
  { index: 0, type: 'start', name: 'START', shortName: 'START', row: 8, col: 8, side: 'corner' },
  makeProperty(1, 'Hanoi', 'Hanoi', 'cyan', 100, 8, 7, 'bottom'),
  makeProperty(2, 'Manila', 'Manila', 'cyan', 120, 8, 6, 'bottom'),
  { index: 3, type: 'chaos', name: 'CHAOS', shortName: 'CHAOS', row: 8, col: 5, side: 'bottom' },
  makeProperty(4, 'Bangkok', 'Bangkok', 'cyan', 140, 8, 4, 'bottom'),
  makeProperty(5, 'KL', 'KL', 'emerald', 160, 8, 3, 'bottom'),
  makeProperty(6, 'Taipei', 'Taipei', 'emerald', 180, 8, 2, 'bottom'),
  { index: 7, type: 'jail', name: 'KARANTINA', shortName: 'JAIL', row: 8, col: 1, side: 'corner' },

  // Left Column (Bottom to Top: 8..13)
  makeProperty(8, 'Seoul', 'Seoul', 'emerald', 200, 7, 1, 'left'),
  makeProperty(9, 'Cairo', 'Cairo', 'amber', 220, 6, 1, 'left'),
  { index: 10, type: 'chaos', name: 'CHAOS', shortName: 'CHAOS', row: 5, col: 1, side: 'left' },
  makeProperty(11, 'Athena', 'Athena', 'amber', 240, 4, 1, 'left'),
  { index: 12, type: 'tax', name: 'PAJAK', shortName: 'PAJAK', row: 3, col: 1, side: 'left' },
  makeProperty(13, 'Istanbul', 'Istanbul', 'amber', 260, 2, 1, 'left'),

  // Top Row (Left to Right: 14..21)
  { index: 14, type: 'festival', name: 'FESTIVAL', shortName: 'FEST', row: 1, col: 1, side: 'corner' },
  makeProperty(15, 'Roma', 'Roma', 'rose', 280, 1, 2, 'top'),
  makeProperty(16, 'Paris', 'Paris', 'rose', 300, 1, 3, 'top'),
  { index: 17, type: 'chaos', name: 'CHAOS', shortName: 'CHAOS', row: 1, col: 4, side: 'top' },
  makeProperty(18, 'London', 'London', 'rose', 320, 1, 5, 'top'),
  makeProperty(19, 'Dubai', 'Dubai', 'violet', 350, 1, 6, 'top'),
  makeProperty(20, 'New York', 'N.York', 'violet', 380, 1, 7, 'top'),
  { index: 21, type: 'flight', name: 'PESAWAT', shortName: 'FLIGHT', row: 1, col: 8, side: 'corner' },

  // Right Column (Top to Bottom: 22..27)
  makeProperty(22, 'Tokyo', 'Tokyo', 'violet', 400, 2, 8, 'right'),
  makeProperty(23, 'Bandung', 'Bandung', 'gold', 440, 3, 8, 'right'),
  { index: 24, type: 'chaos', name: 'CHAOS', shortName: 'CHAOS', row: 4, col: 8, side: 'right' },
  makeProperty(25, 'Jakarta', 'Jakarta', 'gold', 480, 5, 8, 'right'),
  { index: 26, type: 'tax', name: 'PAJAK', shortName: 'PAJAK', row: 6, col: 8, side: 'right' },
  makeProperty(27, 'Bali', 'Bali', 'gold', 550, 7, 8, 'right'),
];

export function formatMoney(amount: number): string {
  const abs = Math.abs(Math.round(amount));
  const formatted = abs.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${amount < 0 ? '-' : ''}${formatted}K`;
}

export function formatSignedMoney(amount: number): string {
  const rounded = Math.round(amount);
  const abs = Math.abs(rounded).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  if (rounded > 0) return `+${abs}K`;
  if (rounded < 0) return `-${abs}K`;
  return '0K';
}

export const BUILDING_LEVEL_LABELS: Record<BuildingLevel, { id: string; en: string; short: string }> = {
  0: { id: 'Tanah', en: 'Land', short: 'Lv.0' },
  1: { id: 'Rumah', en: 'House', short: 'Lv.1' },
  2: { id: 'Villa', en: 'Villa', short: 'Lv.2' },
  3: { id: 'Hotel', en: 'Hotel', short: 'Lv.3' },
  4: { id: 'LANDMARK', en: 'LANDMARK', short: 'LM' },
};
