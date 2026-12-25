export type ChatMessageType = 'text' | 'quick' | 'emote' | 'voice';

export type SoundEmoteId = 'laugh' | 'shock' | 'angry' | 'clap' | 'sultan' | 'cry';

export type ThrowableItemType = 'tomato' | 'money' | 'bomb' | 'ice';

export type QuickChatId =
  | 'dont_buy'
  | 'discount'
  | 'watch_trap'
  | 'lets_trade'
  | 'lets_go'
  | 'im_broke'
  | 'revenge'
  | 'gg';

/** Serializable Chat Message (ready for Part 3 online server sync). */
export interface ChatMessage {
  id: string;
  senderId: number;
  senderName: string;
  senderAvatar: string;
  senderColor: string;
  type: ChatMessageType;
  content: string;
  audioData?: string;
  durationMs?: number;
  createdAt: number;
}

/** Serializable Throwable Event (ready for Part 3 online server sync). */
export interface ThrowableEvent {
  id: string;
  fromPlayerId: number;
  toPlayerId: number;
  itemType: ThrowableItemType;
  createdAt: number;
}

/** Serializable Trade Offer (ready for Part 3 online server sync). */
export interface TradeOffer {
  id: string;
  fromPlayerId: number;
  toPlayerId: number;
  offerCash: number;
  offerPropertyIds: number[];
  requestCash: number;
  requestPropertyIds: number[];
  status: 'pending' | 'accepted' | 'rejected';
  expiresAt: number;
}

export interface SoundEmoteDef {
  id: SoundEmoteId;
  emoji: string;
  labelId: string;
  labelEn: string;
}

export interface ThrowableItemDef {
  id: ThrowableItemType;
  emoji: string;
  labelId: string;
  labelEn: string;
  accentHex: string;
}

export interface QuickChatDef {
  id: QuickChatId;
  labelId: string;
  labelEn: string;
}

export const SOCIAL_CONSTANTS = {
  MAX_TEXT_LENGTH: 150,
  SPAM_COOLDOWN_MS: 2000,
  BUBBLE_DURATION_MS: 2800,
  THROW_DURATION_MS: 450,
  BOT_SOCIAL_CHANCE: 0.3,
  BOT_SOCIAL_COOLDOWN_MS: 8000,
} as const;

export const VOICE_CONSTANTS = {
  MAX_DURATION_MS: 10000,
  MIN_DURATION_MS: 350,
  TAIL_BUFFER_MS: 280,
  AUDIO_BITS_PER_SECOND: 20000,
  MAX_DATA_URL_BYTES: 195 * 1024,
  FALLBACK_PILL_MS: 7000,
  MIME_PRIORITY: [
    'audio/mp4;codecs=mp4a.40.2',
    'audio/mp4',
    'audio/webm;codecs=opus',
    'audio/webm',
    '',
  ] as const,
} as const;

export const TRADE_CONSTANTS = {
  OFFER_TIMEOUT_MS: 20000,
  MAX_TRADES_PER_TURN: 2,
  BOT_EVAL_DELAY_MS: 1200,
  BOT_ACCEPT_RATIO: 0.95,
  BOT_SELF_MONOPOLY_MULT: 1.6,
  BOT_ANTI_MONOPOLY_MULT: 2.0,
  QUICK_CASH_STEP: 50,
} as const;

export const QUICK_CHATS: QuickChatDef[] = [
  { id: 'dont_buy', labelId: 'Jangan dibeli!', labelEn: "Don't buy it!" },
  { id: 'discount', labelId: 'Minta diskon dong!', labelEn: 'Give me a discount!' },
  { id: 'watch_trap', labelId: 'Awas jebakan!', labelEn: 'Watch the trap!' },
  { id: 'lets_trade', labelId: 'Ayo Trade!', labelEn: "Let's Trade!" },
  { id: 'lets_go', labelId: 'Gaskeun!', labelEn: "Let's go!" },
  { id: 'im_broke', labelId: 'Waduh bangkrut!', labelEn: "I'm broke!" },
  { id: 'revenge', labelId: 'Balas dendam nanti!', labelEn: 'Revenge is coming!' },
  { id: 'gg', labelId: 'GG!', labelEn: 'GG!' },
];

export const SOUND_EMOTES: SoundEmoteDef[] = [
  { id: 'laugh', emoji: '😂', labelId: 'Ngakak', labelEn: 'Laugh' },
  { id: 'shock', emoji: '😱', labelId: 'Kaget', labelEn: 'Shock' },
  { id: 'angry', emoji: '😡', labelId: 'Kesal', labelEn: 'Angry' },
  { id: 'clap', emoji: '👏', labelId: 'Tepuk', labelEn: 'Clap' },
  { id: 'sultan', emoji: '😎', labelId: 'Sultan', labelEn: 'Sultan' },
  { id: 'cry', emoji: '😭', labelId: 'Nangis', labelEn: 'Cry' },
];

export const THROWABLE_ITEMS: ThrowableItemDef[] = [
  { id: 'tomato', emoji: '🍅', labelId: 'Tomat', labelEn: 'Tomato', accentHex: '#ef4444' },
  { id: 'money', emoji: '💸', labelId: 'Uang', labelEn: 'Cash', accentHex: '#22c55e' },
  { id: 'bomb', emoji: '💣', labelId: 'Bom', labelEn: 'Bomb', accentHex: '#f97316' },
  { id: 'ice', emoji: '🧊', labelId: 'Es', labelEn: 'Ice', accentHex: '#38bdf8' },
];

export const THROWABLE_MAP: Record<ThrowableItemType, ThrowableItemDef> = {
  tomato: THROWABLE_ITEMS[0],
  money: THROWABLE_ITEMS[1],
  bomb: THROWABLE_ITEMS[2],
  ice: THROWABLE_ITEMS[3],
};

const BLOCKED_WORDS = [
  'anjing',
  'bangsat',
  'kontol',
  'memek',
  'babi',
  'goblok',
  'tolol',
  'fuck',
  'shit',
  'bitch',
  'asshole',
];

const BLOCKED_REGEX = new RegExp(`\\b(${BLOCKED_WORDS.join('|')})\\b`, 'gi');

/** Trims, caps at 150 chars, and masks basic profanity cleanly. */
export function sanitizeChatMessage(raw: string): string {
  const trimmed = raw.replace(/\s+/g, ' ').trim().slice(0, SOCIAL_CONSTANTS.MAX_TEXT_LENGTH);
  if (!trimmed) return '';
  return trimmed.replace(BLOCKED_REGEX, (match) => '*'.repeat(Math.max(3, match.length)));
}

/** Light spam cooldown check (2 seconds default). */
export function canPerformSocialAction(
  lastTimestamp: number,
  now: number,
  cooldownMs: number = SOCIAL_CONSTANTS.SPAM_COOLDOWN_MS
): boolean {
  if (lastTimestamp <= 0) return true;
  return now - lastTimestamp >= cooldownMs;
}
