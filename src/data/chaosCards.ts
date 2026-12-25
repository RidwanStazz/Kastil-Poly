export type ChaosCardId =
  | 'robin_hood'
  | 'swap_position'
  | 'fake_deed'
  | 'shield'
  | 'time_bomb'
  | 'tax_sabotage'
  | 'sultan_bonus'
  | 'fast_forward'
  | 'emergency_retreat'
  | 'express_start'
  | 'sudden_raid'
  | 'free_upgrade'
  | 'minor_quake'
  | 'share_wealth';

export type ChaosCardCategory = 'positive' | 'chaos' | 'tactical' | 'danger';

export interface ChaosCardDef {
  id: ChaosCardId;
  category: ChaosCardCategory;
  accentHex: string;
  requiresInteraction: boolean;
}

export const CHAOS_CARDS: ChaosCardDef[] = [
  { id: 'robin_hood', category: 'chaos', accentHex: '#22c55e', requiresInteraction: false },
  { id: 'swap_position', category: 'tactical', accentHex: '#38bdf8', requiresInteraction: true },
  { id: 'fake_deed', category: 'tactical', accentHex: '#a855f7', requiresInteraction: true },
  { id: 'shield', category: 'positive', accentHex: '#2dd4bf', requiresInteraction: false },
  { id: 'time_bomb', category: 'danger', accentHex: '#f97316', requiresInteraction: true },
  { id: 'tax_sabotage', category: 'danger', accentHex: '#fb7185', requiresInteraction: false },
  { id: 'sultan_bonus', category: 'positive', accentHex: '#facc15', requiresInteraction: false },
  { id: 'fast_forward', category: 'tactical', accentHex: '#34d399', requiresInteraction: false },
  { id: 'emergency_retreat', category: 'danger', accentHex: '#f43f5e', requiresInteraction: false },
  { id: 'express_start', category: 'positive', accentHex: '#10b981', requiresInteraction: false },
  { id: 'sudden_raid', category: 'danger', accentHex: '#ef4444', requiresInteraction: false },
  { id: 'free_upgrade', category: 'positive', accentHex: '#eab308', requiresInteraction: true },
  { id: 'minor_quake', category: 'chaos', accentHex: '#d97706', requiresInteraction: false },
  { id: 'share_wealth', category: 'positive', accentHex: '#ec4899', requiresInteraction: false },
];

export const CHAOS_CARD_MAP: Record<ChaosCardId, ChaosCardDef> = CHAOS_CARDS.reduce(
  (acc, card) => {
    acc[card.id] = card;
    return acc;
  },
  {} as Record<ChaosCardId, ChaosCardDef>
);

export type ChaosDeckMode = 'full' | 'chill';

/** Cards allowed in Santai / Chill mode (bonus & light movement only, no Time Bomb / Fake Deed). */
export const CHILL_CHAOS_IDS: ChaosCardId[] = [
  'shield',
  'sultan_bonus',
  'fast_forward',
  'express_start',
  'free_upgrade',
  'share_wealth',
  'robin_hood',
];

export function createShuffledDeck(
  randomFn: () => number = Math.random,
  mode: ChaosDeckMode = 'full'
): ChaosCardId[] {
  const pool = mode === 'chill' ? [...CHILL_CHAOS_IDS] : CHAOS_CARDS.map((c) => c.id);
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(randomFn() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool;
}

export function drawChaosCard(
  deck: ChaosCardId[],
  randomFn: () => number = Math.random,
  mode: ChaosDeckMode = 'full'
): { card: ChaosCardDef; remainingDeck: ChaosCardId[] } {
  const working = deck.length > 0 ? deck : createShuffledDeck(randomFn, mode);
  const [nextId, ...rest] = working;
  return {
    card: CHAOS_CARD_MAP[nextId] ?? CHAOS_CARDS[0],
    remainingDeck: rest,
  };
}
