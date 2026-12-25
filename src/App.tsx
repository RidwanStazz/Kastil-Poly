import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  Clock,
  Dices,
  Handshake,
  MessageCircle,
  Palette,
  Pause,
  Play,
  ScrollText,
  Smile,
  Sparkles,
  Volume2,
  VolumeX,
  X,
  Zap,
} from 'lucide-react';
import {
  BOARD_TILES,
  formatMoney,
  GAME_CONSTANTS,
  PLAYER_AVATARS,
  PLAYER_PRESETS,
} from './data/boardData';
import {
  ChaosCardDef,
  ChaosCardId,
  ChaosDeckMode,
  createShuffledDeck,
  drawChaosCard,
} from './data/chaosCards';
import { GlobalEventId, LanguageProvider, useLanguage } from './context/LanguageContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import { BackHandlerProvider, useBackCloser, useBackHandler } from './context/BackHandlerContext';
import { BOARD_THEMES, ThemeProvider, useTheme } from './context/ThemeContext';
import { calculateMatchPointDelta } from './utils/rankTier';
import { soundEngine } from './utils/sound';
import {
  attachCapacitorBackListener,
  exitCapacitorApp,
  isCapacitorNative,
  resolveBackAction,
} from './utils/systemBack';
import {
  BOT_THINK_DELAY_MS,
  chooseBotBombTile,
  chooseBotEmergencySellTile,
  chooseBotFestivalTile,
  chooseBotFlightTile,
  decideBotBuy,
  decideBotJailAction,
  decideBotTakeover,
  decideBotUpgrade,
  decideBotUseShield,
  planBotChaosResolution,
} from './engine/botAI';
import {
  calculateMove,
  calculateRent,
  calculateRobinHoodTransfer,
  calculateTax,
  checkInstantWin,
  computeRankings,
  createInitialPlayers,
  createInitialProperties,
  findNextActivePlayerIndex,
  findQuakeTargetTile,
  getActivePlayerCount,
  getEffectivePurchasePrice,
  getOwnedPropertyIndices,
  getSellValue,
  getStartBonus,
  getTakeoverCost,
  getUpgradeCost,
  PART1B_CONSTANTS,
  pickNextGlobalEvent,
  PlayerMatchStats,
  PlayerState,
  PropertyState,
  releasePlayerProperties,
  shouldTriggerGlobalEvent,
  tickBombs,
  TimeBombState,
  WinReason,
} from './game/rules';
import { Board, FloatingMoneyEvent } from './components/Board';
import { ArcadeWorldBackdrop } from './components/BoardAtmosphere';
import { KastilPolyLogo } from './components/KastilPolyLogo';
import { ParticleBurstEvent, ParticleEffectKind } from './components/ParticleOverlay';
import { Dice3D } from './components/Dice3D';
import { StartScreen } from './components/StartScreen';
import { shouldShowSplash, SplashIntro } from './components/SplashIntro';
import { TileDetailPopover } from './components/TileDetailPopover';
import { ThemePickerModal } from './components/ThemePickerModal';
import {
  canPerformSocialAction,
  ChatMessage,
  QUICK_CHATS,
  sanitizeChatMessage,
  SOCIAL_CONSTANTS,
  SOUND_EMOTES,
  SoundEmoteId,
  THROWABLE_MAP,
  ThrowableEvent,
  ThrowableItemType,
  TRADE_CONSTANTS,
  TradeOffer,
  VOICE_CONSTANTS,
} from './data/socialData';
import { evaluateBotTradeOffer } from './game/trade';
import { PlayerPanel, PlayerSpeechBubble } from './components/PlayerPanel';
import { ActivityLog, LogEntry } from './components/ActivityLog';
import { ThrowableLayer } from './components/ThrowableLayer';
import {
  EmoteTrayPopover,
  MobileChatDrawer,
  PlayerSocialPopover,
  SocialHubDesktop,
} from './components/SocialHub';
import { VoicePTTButton } from './components/VoicePTTButton';
import { voicePlayer, VoicePlaybackItem, VoicePlayerSnapshot } from './utils/voicePlayer';
import { IncomingTradeModal, TradeBuilderModal } from './components/TradeModal';
import {
  CenterActionOverlay,
  EmergencySellModal,
  GameOverModal,
  PendingDecision,
} from './components/CenterActionOverlay';
import { OnlineLobbyScreen } from './components/OnlineLobbyScreen';
import {
  buildInitialOnlineState,
  canControlCurrentTurn,
  canHostDriveBot,
  computeTurnRemainingSec,
  extractRoomCodeFromSearch,
  getLocalPlayerSlotId,
  LastActionMeta,
  OnlineActionType,
  OnlineGameState,
  OnlineRoom,
  OnlineSocialItem,
  ROOM_CONSTANTS,
  RoomSummary,
  RoomVisibility,
  shouldReplayAction,
  shouldReplayDiceRoll,
} from './game/onlineRoom';
import { roomService, subscribeLocalRoomUpdates } from './services/roomService';
import {
  computeBoardSize,
  useElementSize,
  useViewportLayout,
} from './hooks/useViewportLayout';

type ScreenState = 'title' | 'lobby' | 'waiting' | 'playing' | 'gameover';
type SelectBoardMode = 'none' | 'flight' | 'festival' | 'bomb';
type TurnPhase = 'WAIT_ROLL' | 'ROLLING' | 'MOVING' | 'RESOLVING_TILE' | 'NEXT_TURN';

interface PendingDebt {
  debtorId: number;
  amount: number;
  creditorId?: number;
  tileIndex?: number;
  reason: 'rent' | 'tax' | 'bomb' | 'sabotage' | 'share';
  offerTakeoverTile?: number;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

function GameShell() {
  const { language, setLanguage, t } = useLanguage();
  const {
    theme,
    boardViewMode,
    toggleBoardViewMode,
    getTileName,
    getGroupMeta,
    getBuildingLabel,
  } = useTheme();
  const {
    user: authUser,
    playAsGuest,
    recordMatchResult,
    refreshProfile,
    toastMessage: authToast,
  } = useAuth();
  const { closeTopOverlay, hasOpenOverlay, overlayCount } = useBackHandler();
  const layout = useViewportLayout();
  const boardBox = useElementSize<HTMLDivElement>();
  const recordedMatchRef = useRef<boolean>(false);
  const lastExitBackAtRef = useRef<number | null>(null);
  const handleSystemBackRef = useRef<() => void>(() => {});

  // Splash & Setup / Title screen state
  const [showSplash, setShowSplash] = useState<boolean>(() => shouldShowSplash());
  const [screen, setScreen] = useState<ScreenState>('title');
  const [playerCount, setPlayerCount] = useState<number>(2);
  const [playerNames, setPlayerNames] = useState<string[]>(() =>
    PLAYER_PRESETS.map((p) => p.defaultNameId)
  );
  const [playerAvatars, setPlayerAvatars] = useState<string[]>(() =>
    PLAYER_AVATARS.map((a) => a.emoji)
  );
  const [isBotFlags, setIsBotFlags] = useState<boolean[]>([
    false,
    true,
    true,
    true,
    true,
    true,
  ]);
  const [maxRounds, setMaxRounds] = useState<number>(GAME_CONSTANTS.MAX_ROUNDS);
  const [chaosMode, setChaosMode] = useState<ChaosDeckMode>('full');
  const [lastMatchMode, setLastMatchMode] = useState<'bot' | 'local' | 'online'>('bot');
  const [muted, setMuted] = useState<boolean>(false);
  const [fxQuality, setFxQuality] = useState<'full' | 'light'>('full');
  const [themeOpen, setThemeOpen] = useState<boolean>(false);

  // Part 3B Online Multiplayer Room state
  const [activeRoom, setActiveRoom] = useState<OnlineRoom | null>(null);
  const [roomSocialItems, setRoomSocialItems] = useState<OnlineSocialItem[]>([]);
  const [openRooms, setOpenRooms] = useState<RoomSummary[]>([]);
  const [loadingOpenRooms, setLoadingOpenRooms] = useState<boolean>(false);
  const [roomBusy, setRoomBusy] = useState<boolean>(false);
  const [roomError, setRoomError] = useState<string | null>(null);
  const [onlineOpening, setOnlineOpening] = useState<boolean>(false);
  const [turnStartedAt, setTurnStartedAt] = useState<number>(() => Date.now());
  const [turnRemainingSec, setTurnRemainingSec] = useState<number>(ROOM_CONSTANTS.TURN_TIMEOUT_SEC);

  // Core game state
  const [players, setPlayers] = useState<PlayerState[]>(() =>
    createInitialPlayers(2, [PLAYER_PRESETS[0].defaultNameId, PLAYER_PRESETS[1].defaultNameId])
  );
  const [properties, setProperties] = useState<Record<number, PropertyState>>(() =>
    createInitialProperties()
  );
  const [currentPlayerIndex, setCurrentPlayerIndex] = useState<number>(0);
  const [round, setRound] = useState<number>(1);
  const [festivalTileIndex, setFestivalTileIndex] = useState<number | null>(null);
  const [bombs, setBombs] = useState<Record<number, TimeBombState>>({});
  const [globalEvent, setGlobalEvent] = useState<GlobalEventId>('normal');
  const [eventBanner, setEventBanner] = useState<GlobalEventId | null>(null);
  const [eventPopoverOpen, setEventPopoverOpen] = useState<boolean>(false);
  const [winReason, setWinReason] = useState<WinReason>('round_limit');

  // Dice & Visual FX state
  const [diceValues, setDiceValues] = useState<[number, number]>([1, 6]);
  const [rollId, setRollId] = useState<number>(0);
  const [turnPhase, setTurnPhase] = useState<TurnPhase>('WAIT_ROLL');
  const [isRolling, setIsRolling] = useState<boolean>(false);
  const [isMoving, setIsMoving] = useState<boolean>(false);
  const [doubleBanner, setDoubleBanner] = useState<'none' | 'turn' | 'escape'>('none');
  const [highlightTileIndex, setHighlightTileIndex] = useState<number | null>(null);
  const [floatingEvents, setFloatingEvents] = useState<FloatingMoneyEvent[]>([]);
  const [particleBursts, setParticleBursts] = useState<ParticleBurstEvent[]>([]);
  const [shakeMode, setShakeMode] = useState<'none' | 'micro' | 'heavy'>('none');

  // Turn / UI overlays
  const [pendingDecision, setPendingDecision] = useState<PendingDecision | null>(null);
  const [activeDebt, setActiveDebt] = useState<PendingDebt | null>(null);
  const [selectBoardMode, setSelectBoardMode] = useState<SelectBoardMode>('none');
  const [inspectedTileIndex, setInspectedTileIndex] = useState<number | null>(null);
  const [confirmExitOpen, setConfirmExitOpen] = useState<boolean>(false);
  const [logs, setLogs] = useState<LogEntry[]>([]);

  // Part 2A Social Hub state
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [throwEvents, setThrowEvents] = useState<ThrowableEvent[]>([]);
  const [unreadCount, setUnreadCount] = useState<number>(0);
  const [desktopSocialTab, setDesktopSocialTab] = useState<'chat' | 'log'>('chat');
  const [mobileChatOpen, setMobileChatOpen] = useState<boolean>(false);
  const [emoteTrayOpen, setEmoteTrayOpen] = useState<boolean>(false);
  const [chatMuted, setChatMuted] = useState<boolean>(false);
  const [mutedPlayerIds, setMutedPlayerIds] = useState<Set<number>>(() => new Set());
  const [socialPopoverPlayerId, setSocialPopoverPlayerId] = useState<number | null>(null);
  const [speechBubbles, setSpeechBubbles] = useState<Record<number, PlayerSpeechBubble>>({});
  const [hitPlayerId, setHitPlayerId] = useState<number | null>(null);
  const [cooldownNotice, setCooldownNotice] = useState<boolean>(false);

  // Part 2B Walkie-Talkie PTT & Live Trade state
  const [autoPlayVoice, setAutoPlayVoice] = useState<boolean>(true);
  const [voiceSnap, setVoiceSnap] = useState<VoicePlayerSnapshot>(() => voicePlayer.getSnapshot());
  const [manualVoicePill, setManualVoicePill] = useState<VoicePlaybackItem | null>(null);
  const playingVoiceId = voiceSnap.playingId;
  const voiceProgress = voiceSnap.progress;
  const speakingPlayerId = voiceSnap.speakingPlayerId;
  const playingWaitingVoiceId = voiceSnap.playingId;
  const [tradeBuilderTargetId, setTradeBuilderTargetId] = useState<number | null>(null);
  const [incomingTrade, setIncomingTrade] = useState<TradeOffer | null>(null);
  const [tradesUsedThisTurn, setTradesUsedThisTurn] = useState<number>(0);
  const [socialToast, setSocialToast] = useState<string | null>(null);

  // Refs for async safety & fresh reads
  const runIdRef = useRef<number>(0);
  const logIdRef = useRef<number>(1);
  const floatIdRef = useRef<number>(1);
  const burstIdRef = useRef<number>(1);
  const cardFlipKeyRef = useRef<number>(1);
  const chaosDeckRef = useRef<ChaosCardId[]>(createShuffledDeck());
  const debtQueueRef = useRef<PendingDebt[]>([]);
  const consecutiveDoublesRef = useRef<number>(0);
  const extraTurnGrantedRef = useRef<boolean>(false);
  const playersRef = useRef<PlayerState[]>(players);
  const propertiesRef = useRef<Record<number, PropertyState>>(properties);
  const festivalRef = useRef<number | null>(festivalTileIndex);
  const bombsRef = useRef<Record<number, TimeBombState>>(bombs);
  const globalEventRef = useRef<GlobalEventId>(globalEvent);
  const roundRef = useRef<number>(round);
  const currentIdxRef = useRef<number>(currentPlayerIndex);

  const botTimerRef = useRef<number | null>(null);
  const maxRoundsRef = useRef<number>(maxRounds);
  const chaosModeRef = useRef<ChaosDeckMode>(chaosMode);
  const lastMatchModeRef = useRef<'bot' | 'local' | 'online'>(lastMatchMode);

  // Online sync refs
  const activeRoomRef = useRef<OnlineRoom | null>(activeRoom);
  const pendingDecisionRef = useRef<PendingDecision | null>(pendingDecision);
  const winReasonRef = useRef<WinReason>(winReason);
  const winnerIdRef = useRef<number | null>(null);
  const turnStartedAtRef = useRef<number>(turnStartedAt);
  const diceValuesRef = useRef<[number, number]>(diceValues);
  const turnPhaseRef = useRef<TurnPhase>(turnPhase);
  const lastSyncedVersionRef = useRef<number>(0);
  const seenActionIdsRef = useRef<Set<string>>(new Set());
  const lastRollActionIdRef = useRef<string | null>(null);
  const remoteRollTimerRef = useRef<number | null>(null);
  const seenSocialIdsRef = useRef<Set<string>>(new Set());
  const pendingSyncMetaRef = useRef<{
    type: OnlineActionType;
    actorId: number;
    extra?: Partial<LastActionMeta>;
  } | null>(null);
  const syncScheduledRef = useRef<boolean>(false);
  const rollContextRef = useRef<{
    dice: [number, number];
    fromTile: number;
  } | null>(null);
  const autoTurnKeyRef = useRef<string>('');
  const screenRef = useRef<ScreenState>(screen);
  const authUserRef = useRef(authUser);

  // Social refs
  const socialMsgIdRef = useRef<number>(1);
  const throwIdRef = useRef<number>(1);
  const lastHumanSocialAtRef = useRef<number>(0);
  const lastBotSocialAtRef = useRef<number>(0);
  const bubbleTimersRef = useRef<Record<number, number>>({});
  const hitTimerRef = useRef<number | null>(null);
  const cooldownTimerRef = useRef<number | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const voicePillTimerRef = useRef<number | null>(null);
  const tradeExpiryTimerRef = useRef<number | null>(null);
  const botTradeTimerRef = useRef<number | null>(null);
  const tradeIdRef = useRef<number>(1);
  const autoPlayVoiceRef = useRef<boolean>(autoPlayVoice);
  const chatMutedRef = useRef<boolean>(chatMuted);
  const mobileChatOpenRef = useRef<boolean>(mobileChatOpen);
  const desktopSocialTabRef = useRef<'chat' | 'log'>(desktopSocialTab);
  const mutedPlayersRef = useRef<Set<number>>(mutedPlayerIds);
  const languageRef = useRef<'id' | 'en'>(language);
  const applyCashDeltaRef = useRef<(playerId: number, delta: number, tileIndex?: number) => void>(
    () => {}
  );
  const verifyVictoryNowRef = useRef<() => boolean>(() => false);

  useEffect(() => {
    autoPlayVoiceRef.current = autoPlayVoice;
  }, [autoPlayVoice]);
  useEffect(() => {
    chatMutedRef.current = chatMuted;
  }, [chatMuted]);
  useEffect(() => {
    mobileChatOpenRef.current = mobileChatOpen;
  }, [mobileChatOpen]);
  useEffect(() => {
    desktopSocialTabRef.current = desktopSocialTab;
  }, [desktopSocialTab]);
  useEffect(() => {
    mutedPlayersRef.current = mutedPlayerIds;
  }, [mutedPlayerIds]);
  useEffect(() => {
    languageRef.current = language;
  }, [language]);

  // Gently sync signed-in profile display name & avatar into Player 0 slot
  useEffect(() => {
    if (!authUser) return;
    const emoji = PLAYER_AVATARS.find((a) => a.id === authUser.avatar_id)?.emoji;
    setPlayerNames((prev) => {
      const next = [...prev];
      next[0] = authUser.display_name.slice(0, 14);
      return next;
    });
    if (emoji) {
      setPlayerAvatars((prev) => {
        const next = [...prev];
        next[0] = emoji;
        return next;
      });
    }
  }, [authUser?.id, authUser?.display_name, authUser?.avatar_id]);

  const setSyncedTurnPhase = useCallback((phase: TurnPhase) => {
    turnPhaseRef.current = phase;
    setTurnPhase(phase);
  }, []);

  const clearRemoteRollTimer = useCallback(() => {
    if (remoteRollTimerRef.current !== null) {
      window.clearTimeout(remoteRollTimerRef.current);
      remoteRollTimerRef.current = null;
    }
  }, []);

  const clearBotTimer = useCallback(() => {
    if (botTimerRef.current !== null) {
      window.clearTimeout(botTimerRef.current);
      botTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    voicePlayer.installGlobalUnlock();
    return voicePlayer.subscribe((snap) => {
      setVoiceSnap(snap);
    });
  }, []);

  const stopVoicePlayback = useCallback(() => {
    voicePlayer.stopAll();
    setManualVoicePill(null);
  }, []);

  const clearSocialTimers = useCallback(() => {
    Object.values(bubbleTimersRef.current).forEach((id) => window.clearTimeout(id));
    bubbleTimersRef.current = {};
    if (hitTimerRef.current !== null) {
      window.clearTimeout(hitTimerRef.current);
      hitTimerRef.current = null;
    }
    if (cooldownTimerRef.current !== null) {
      window.clearTimeout(cooldownTimerRef.current);
      cooldownTimerRef.current = null;
    }
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }
    if (voicePillTimerRef.current !== null) {
      window.clearTimeout(voicePillTimerRef.current);
      voicePillTimerRef.current = null;
    }
    if (tradeExpiryTimerRef.current !== null) {
      window.clearTimeout(tradeExpiryTimerRef.current);
      tradeExpiryTimerRef.current = null;
    }
    if (botTradeTimerRef.current !== null) {
      window.clearTimeout(botTradeTimerRef.current);
      botTradeTimerRef.current = null;
    }
    stopVoicePlayback();
  }, [stopVoicePlayback]);

  useEffect(() => {
    return () => {
      clearBotTimer();
      clearSocialTimers();
    };
  }, [clearBotTimer, clearSocialTimers]);

  useEffect(() => {
    activeRoomRef.current = activeRoom;
  }, [activeRoom]);
  useEffect(() => {
    pendingDecisionRef.current = pendingDecision;
  }, [pendingDecision]);
  useEffect(() => {
    winReasonRef.current = winReason;
  }, [winReason]);
  useEffect(() => {
    turnStartedAtRef.current = turnStartedAt;
  }, [turnStartedAt]);
  useEffect(() => {
    diceValuesRef.current = diceValues;
  }, [diceValues]);
  useEffect(() => {
    screenRef.current = screen;
  }, [screen]);
  useEffect(() => {
    authUserRef.current = authUser;
  }, [authUser]);

  useEffect(() => {
    playersRef.current = players;
  }, [players]);
  useEffect(() => {
    propertiesRef.current = properties;
  }, [properties]);
  useEffect(() => {
    festivalRef.current = festivalTileIndex;
  }, [festivalTileIndex]);
  useEffect(() => {
    bombsRef.current = bombs;
  }, [bombs]);
  useEffect(() => {
    globalEventRef.current = globalEvent;
  }, [globalEvent]);
  useEffect(() => {
    roundRef.current = round;
  }, [round]);
  useEffect(() => {
    currentIdxRef.current = currentPlayerIndex;
  }, [currentPlayerIndex]);
  useEffect(() => {
    maxRoundsRef.current = maxRounds;
  }, [maxRounds]);
  useEffect(() => {
    chaosModeRef.current = chaosMode;
  }, [chaosMode]);
  useEffect(() => {
    lastMatchModeRef.current = lastMatchMode;
  }, [lastMatchMode]);

  useEffect(() => {
    document.body.dataset.state = screen;
  }, [screen]);

  const addLog = useCallback(
    (message: string, tone: LogEntry['tone'] = 'neutral', playerColor?: string) => {
      const id = logIdRef.current++;
      setLogs((prev) => [{ id, message, tone, playerColor }, ...prev].slice(0, 80));
    },
    []
  );

  const emitParticle = useCallback(
    (kind: ParticleEffectKind, tileIndex?: number, color?: string) => {
      const id = burstIdRef.current++;
      setParticleBursts((prev) => [...prev.slice(-14), { id, kind, tileIndex, color }]);
    },
    []
  );

  const triggerShake = useCallback(
    (mode: 'micro' | 'heavy') => {
      if (fxQuality === 'light') return;
      setShakeMode('none');
      window.requestAnimationFrame(() => {
        setShakeMode(mode);
        window.setTimeout(() => setShakeMode('none'), mode === 'heavy' ? 500 : 340);
      });
    },
    [fxQuality]
  );

  const pushFloatingMoney = useCallback(
    (playerId: number, amount: number, tileIndex?: number) => {
      if (amount === 0) return;
      const id = floatIdRef.current++;
      setFloatingEvents((prev) => [...prev, { id, playerId, amount, tileIndex }]);
      window.setTimeout(() => {
        setFloatingEvents((prev) => prev.filter((item) => item.id !== id));
      }, 1500);
    },
    []
  );

  const flashTile = useCallback((tileIndex: number) => {
    setHighlightTileIndex(tileIndex);
    window.setTimeout(() => {
      setHighlightTileIndex((cur) => (cur === tileIndex ? null : cur));
    }, 420);
  }, []);

  const handleToggleMute = useCallback(() => {
    const nextMuted = soundEngine.toggleMute();
    setMuted(nextMuted);
    if (!nextMuted) soundEngine.playTap();
  }, []);

  const handleToggleFx = useCallback(() => {
    setFxQuality((prev) => (prev === 'full' ? 'light' : 'full'));
    soundEngine.playTap();
  }, []);

  // Part 2A Social Hub helpers & handlers
  const getHumanSender = useCallback((): PlayerState | null => {
    const list = playersRef.current;
    if (lastMatchModeRef.current === 'online' && authUserRef.current) {
      const slot = list.find((p) => p.userId === authUserRef.current?.id);
      if (slot) return slot;
    }
    const active = list[currentIdxRef.current];
    if (active && !active.isBot && !active.bankrupt) return active;
    return list.find((p) => !p.isBot && !p.bankrupt) ?? list[0] ?? null;
  }, []);

  const isChatVisible = useCallback(() => {
    if (typeof window === 'undefined') return true;
    const isDesktop = window.innerWidth >= 1024;
    return isDesktop ? desktopSocialTabRef.current === 'chat' : mobileChatOpenRef.current;
  }, []);

  const showSpeechBubble = useCallback(
    (playerId: number, content: string, type: 'text' | 'quick' | 'emote') => {
      if (mutedPlayersRef.current.has(playerId)) return;
      const prevTimer = bubbleTimersRef.current[playerId];
      if (prevTimer !== undefined) window.clearTimeout(prevTimer);

      const id = `bub_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      setSpeechBubbles((prev) => ({
        ...prev,
        [playerId]: { id, content, type },
      }));

      bubbleTimersRef.current[playerId] = window.setTimeout(() => {
        setSpeechBubbles((prev) => {
          if (prev[playerId]?.id !== id) return prev;
          const next = { ...prev };
          delete next[playerId];
          return next;
        });
        delete bubbleTimersRef.current[playerId];
      }, SOCIAL_CONSTANTS.BUBBLE_DURATION_MS);
    },
    []
  );

  const addSocialMessage = useCallback(
    (
      sender: PlayerState,
      type: 'text' | 'quick' | 'emote',
      content: string,
      forceBubble = false
    ) => {
      const msg: ChatMessage = {
        id: `msg_${socialMsgIdRef.current++}`,
        senderId: sender.id,
        senderName: sender.name,
        senderAvatar: sender.avatar || String(sender.id + 1),
        senderColor: sender.color,
        type,
        content,
        createdAt: Date.now(),
      };
      setMessages((prev) => [...prev.slice(-79), msg]);

      if (!mutedPlayersRef.current.has(sender.id)) {
        const visible = isChatVisible();
        if (!visible) {
          setUnreadCount((c) => Math.min(99, c + 1));
          soundEngine.playChatNotify();
        }
        if (forceBubble || !visible) {
          showSpeechBubble(sender.id, content, type);
        }
      }
    },
    [isChatVisible, showSpeechBubble]
  );

  const triggerCooldownNotice = useCallback(() => {
    setCooldownNotice(true);
    if (cooldownTimerRef.current !== null) window.clearTimeout(cooldownTimerRef.current);
    cooldownTimerRef.current = window.setTimeout(() => {
      setCooldownNotice(false);
      cooldownTimerRef.current = null;
    }, 1300);
  }, []);

  const syncSocialToRoom = useCallback(
    (
      sender: PlayerState,
      kind: OnlineSocialItem['kind'],
      content: string,
      opts?: { targetSlotId?: number; audioData?: string; durationMs?: number }
    ) => {
      const room = activeRoomRef.current;
      if (!room || lastMatchModeRef.current !== 'online') return;
      void roomService
        .sendSocial(room.roomCode, {
          senderUserId: authUserRef.current?.id ?? sender.userId ?? 'local',
          senderSlotId: sender.id,
          senderName: sender.name,
          senderAvatar: sender.avatar || String(sender.id + 1),
          senderColor: sender.color,
          kind,
          content,
          targetSlotId: opts?.targetSlotId,
          audioData: opts?.audioData,
          durationMs: opts?.durationMs,
        })
        .then((res) => {
          if (res.ok && res.data?.id) {
            seenSocialIdsRef.current.add(res.data.id);
          }
        });
    },
    []
  );

  const handleSendChatText = useCallback(
    (raw: string) => {
      const sender = getHumanSender();
      if (!sender) return;
      const clean = sanitizeChatMessage(raw);
      if (!clean) return;
      addSocialMessage(sender, 'text', clean, !isChatVisible());
      syncSocialToRoom(sender, 'text', clean);
      soundEngine.playTap();
    },
    [addSocialMessage, getHumanSender, isChatVisible, syncSocialToRoom]
  );

  const handleSendQuickChat = useCallback(
    (_quickId: string, label: string) => {
      const sender = getHumanSender();
      if (!sender) return;
      addSocialMessage(sender, 'quick', label, true);
      syncSocialToRoom(sender, 'quick', label);
      soundEngine.playTap();
    },
    [addSocialMessage, getHumanSender, syncSocialToRoom]
  );

  const handleSendSoundEmote = useCallback(
    (emoteId: SoundEmoteId) => {
      const sender = getHumanSender();
      if (!sender) return;
      const now = Date.now();
      if (!canPerformSocialAction(lastHumanSocialAtRef.current, now)) {
        triggerCooldownNotice();
        return;
      }
      lastHumanSocialAtRef.current = now;
      const em = SOUND_EMOTES.find((e) => e.id === emoteId);
      if (!em) return;
      soundEngine.playEmoteSound(emoteId);
      addSocialMessage(sender, 'emote', em.emoji, true);
      syncSocialToRoom(sender, 'emote', emoteId);
    },
    [addSocialMessage, getHumanSender, syncSocialToRoom, triggerCooldownNotice]
  );

  const handleThrowItem = useCallback(
    (fromId: number, toId: number, itemType: ThrowableItemType, bypassCooldown = false) => {
      const sender = playersRef.current[fromId];
      const target = playersRef.current[toId];
      if (!sender || !target || sender.id === target.id) return;

      const now = Date.now();
      if (!bypassCooldown) {
        if (!canPerformSocialAction(lastHumanSocialAtRef.current, now)) {
          triggerCooldownNotice();
          return;
        }
        lastHumanSocialAtRef.current = now;
      }

      const ev: ThrowableEvent = {
        id: `thr_${throwIdRef.current++}`,
        fromPlayerId: sender.id,
        toPlayerId: target.id,
        itemType,
        createdAt: now,
      };
      setThrowEvents((prev) => [...prev.slice(-11), ev]);

      const itemDef = THROWABLE_MAP[itemType];
      const itemLabel = languageRef.current === 'id' ? itemDef.labelId : itemDef.labelEn;
      addLog(
        `${itemDef.emoji} ${t.threwItemLog(sender.name, itemLabel, target.name)}`,
        'info',
        sender.color
      );
      if (!bypassCooldown) {
        syncSocialToRoom(sender, 'throw', itemType, { targetSlotId: target.id });
      }
    },
    [addLog, syncSocialToRoom, t, triggerCooldownNotice]
  );

  const handleThrowableImpact = useCallback(
    (ev: ThrowableEvent) => {
      setThrowEvents((prev) => prev.filter((item) => item.id !== ev.id));
      soundEngine.playThrowHit(ev.itemType);
      setHitPlayerId(ev.toPlayerId);
      if (hitTimerRef.current !== null) window.clearTimeout(hitTimerRef.current);
      hitTimerRef.current = window.setTimeout(() => {
        setHitPlayerId((cur) => (cur === ev.toPlayerId ? null : cur));
        hitTimerRef.current = null;
      }, 400);
      if (ev.itemType === 'bomb') {
        triggerShake('micro');
      }
    },
    [triggerShake]
  );

  const handleToggleChatMute = useCallback(() => {
    setChatMuted((prev) => {
      const next = !prev;
      soundEngine.setChatMuted(next);
      return next;
    });
  }, []);

  const handleToggleMutePlayer = useCallback((playerId: number) => {
    setMutedPlayerIds((prev) => {
      const next = new Set(prev);
      if (next.has(playerId)) next.delete(playerId);
      else next.add(playerId);
      return next;
    });
    soundEngine.playTap();
  }, []);

  const handleOpenMobileChat = useCallback(() => {
    setEmoteTrayOpen(false);
    setMobileChatOpen(true);
    setUnreadCount(0);
    soundEngine.playTap();
  }, []);

  const handleDesktopTabChange = useCallback((tab: 'chat' | 'log') => {
    setDesktopSocialTab(tab);
    if (tab === 'chat') setUnreadCount(0);
  }, []);

  const showSocialToast = useCallback((message: string, durationMs = 2600) => {
    setSocialToast(message);
    if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => {
      setSocialToast(null);
      toastTimerRef.current = null;
    }, durationMs);
  }, []);

  const handleToggleAutoPlayVoice = useCallback(() => {
    setAutoPlayVoice((prev) => !prev);
    soundEngine.playTap();
  }, []);

  const toVoiceItem = useCallback((msg: ChatMessage): VoicePlaybackItem | null => {
    if (!msg.audioData) return null;
    return {
      id: msg.id,
      senderId: msg.senderId,
      senderName: msg.senderName,
      senderAvatar: msg.senderAvatar,
      senderColor: msg.senderColor,
      audioData: msg.audioData,
      durationMs: msg.durationMs,
    };
  }, []);

  const playVoiceMessage = useCallback(
    (msg: ChatMessage, triggeredByAuto = false) => {
      const item = toVoiceItem(msg);
      if (!item) return;
      if (voicePillTimerRef.current !== null) {
        window.clearTimeout(voicePillTimerRef.current);
        voicePillTimerRef.current = null;
      }
      setManualVoicePill(null);

      if (triggeredByAuto) {
        voicePlayer.enqueueAutoPlay(item);
      } else {
        voicePlayer.toggleManualPlay(item);
      }
    },
    [toVoiceItem]
  );

  const handleVoiceReady = useCallback(
    (payload: { audioData: string; durationMs: number }) => {
      const sender = getHumanSender();
      if (!sender) return;

      const msg: ChatMessage = {
        id: `msg_${socialMsgIdRef.current++}`,
        senderId: sender.id,
        senderName: sender.name,
        senderAvatar: sender.avatar || String(sender.id + 1),
        senderColor: sender.color,
        type: 'voice',
        content: t.voiceMessageLabel,
        audioData: payload.audioData,
        durationMs: payload.durationMs,
        createdAt: Date.now(),
      };
      setMessages((prev) => [...prev.slice(-79), msg]);
      syncSocialToRoom(sender, 'voice', t.voiceMessageLabel, {
        audioData: payload.audioData,
        durationMs: payload.durationMs,
      });
      soundEngine.playVoiceBeep();

      if (!isChatVisible()) {
        setUnreadCount((c) => Math.min(99, c + 1));
      }

      const item = toVoiceItem(msg);
      if (!item) return;

      // Show floating Walkie-Talkie Pill and enqueue auto-play when allowed
      const canAuto =
        autoPlayVoiceRef.current &&
        !chatMutedRef.current &&
        !mutedPlayersRef.current.has(sender.id);

      if (canAuto) {
        voicePlayer.enqueueAutoPlay(item);
      } else {
        setManualVoicePill(item);
        if (voicePillTimerRef.current !== null) window.clearTimeout(voicePillTimerRef.current);
        voicePillTimerRef.current = window.setTimeout(() => {
          setManualVoicePill((cur) => (cur?.id === item.id ? null : cur));
          voicePillTimerRef.current = null;
        }, VOICE_CONSTANTS.FALLBACK_PILL_MS);
      }
    },
    [getHumanSender, isChatVisible, syncSocialToRoom, t.voiceMessageLabel, toVoiceItem]
  );

  // Live Trade handlers (Pass & Play + Bot AI)
  const executeTradeTransfer = useCallback(
    (offer: TradeOffer) => {
      const sender = playersRef.current[offer.fromPlayerId];
      const target = playersRef.current[offer.toPlayerId];
      if (!sender || !target) return;

      const nextCashDeltaSender = offer.requestCash - offer.offerCash;
      const nextCashDeltaTarget = offer.offerCash - offer.requestCash;

      if (nextCashDeltaSender !== 0) {
        applyCashDeltaRef.current(sender.id, nextCashDeltaSender, sender.position);
      }
      if (nextCashDeltaTarget !== 0) {
        applyCashDeltaRef.current(target.id, nextCashDeltaTarget, target.position);
      }

      const nextProps = { ...propertiesRef.current };
      for (const idx of offer.offerPropertyIds) {
        if (nextProps[idx]?.ownerId === sender.id && nextProps[idx].level < 4) {
          nextProps[idx] = { ownerId: target.id, level: nextProps[idx].level };
          emitParticle('buy', idx, target.color);
        }
      }
      for (const idx of offer.requestPropertyIds) {
        if (nextProps[idx]?.ownerId === target.id && nextProps[idx].level < 4) {
          nextProps[idx] = { ownerId: sender.id, level: nextProps[idx].level };
          emitParticle('buy', idx, sender.color);
        }
      }
      if (offer.offerPropertyIds.length === 0 && offer.requestPropertyIds.length === 0) {
        emitParticle('buy', sender.position, '#facc15');
        emitParticle('buy', target.position, '#34d399');
      }

      propertiesRef.current = nextProps;
      setProperties(nextProps);

      soundEngine.playTradeSuccess();
      addLog(t.logTradeAccepted(sender.name, target.name), 'gold', sender.color);
      showSocialToast(t.tradeAcceptedToast(target.name));
      verifyVictoryNowRef.current();
    },
    [addLog, emitParticle, showSocialToast, t]
  );

  const handleOpenTrade = useCallback(
    (preferredTargetId?: number) => {
      if (tradesUsedThisTurn >= TRADE_CONSTANTS.MAX_TRADES_PER_TURN) {
        showSocialToast(t.tradeLimitReached);
        return;
      }
      const sender = getHumanSender();
      if (!sender) return;
      const rivals = playersRef.current.filter((p) => !p.bankrupt && p.id !== sender.id);
      if (rivals.length === 0) return;
      const chosen =
        preferredTargetId !== undefined && rivals.some((r) => r.id === preferredTargetId)
          ? preferredTargetId
          : rivals[0].id;
      setMobileChatOpen(false);
      setEmoteTrayOpen(false);
      setTradeBuilderTargetId(chosen);
      soundEngine.playTap();
    },
    [getHumanSender, showSocialToast, t.tradeLimitReached, tradesUsedThisTurn]
  );

  const handleSendTradeOffer = useCallback(
    (draft: Omit<TradeOffer, 'id' | 'status' | 'expiresAt'>) => {
      const target = playersRef.current[draft.toPlayerId];
      if (!target || target.bankrupt) return;

      const offer: TradeOffer = {
        ...draft,
        id: `trd_${tradeIdRef.current++}`,
        status: 'pending',
        expiresAt: Date.now() + TRADE_CONSTANTS.OFFER_TIMEOUT_MS,
      };
      setTradesUsedThisTurn((c) => c + 1);
      setTradeBuilderTargetId(null);

      // VS Bot AI smart negotiation (~1.2s delay)
      if (target.isBot) {
        showSocialToast(t.tradeEvaluating(target.name), TRADE_CONSTANTS.BOT_EVAL_DELAY_MS + 200);
        if (botTradeTimerRef.current !== null) window.clearTimeout(botTradeTimerRef.current);
        botTradeTimerRef.current = window.setTimeout(() => {
          botTradeTimerRef.current = null;
          const liveTarget = playersRef.current[offer.toPlayerId];
          if (!liveTarget || liveTarget.bankrupt) return;
          const evalRes = evaluateBotTradeOffer(offer, propertiesRef.current);
          const lang = languageRef.current;

          if (evalRes.accept) {
            executeTradeTransfer({ ...offer, status: 'accepted' });
            if (Math.random() < 0.55) {
              const q = QUICK_CHATS.find((i) => i.id === 'gg');
              if (q) addSocialMessage(liveTarget, 'quick', lang === 'id' ? q.labelId : q.labelEn, true);
            } else {
              soundEngine.playEmoteSound('sultan');
              addSocialMessage(liveTarget, 'emote', '😎', true);
            }
          } else {
            const sender = playersRef.current[offer.fromPlayerId];
            soundEngine.playTradeReject();
            addLog(
              t.logTradeRejected(sender?.name ?? '', liveTarget.name),
              'neutral',
              liveTarget.color
            );
            showSocialToast(t.tradeRejectedToast(liveTarget.name));
            if (Math.random() < 0.55) {
              const q = QUICK_CHATS.find((i) => i.id === 'discount');
              if (q) addSocialMessage(liveTarget, 'quick', lang === 'id' ? q.labelId : q.labelEn, true);
            } else {
              soundEngine.playEmoteSound('laugh');
              addSocialMessage(liveTarget, 'emote', '😂', true);
            }
          }
        }, TRADE_CONSTANTS.BOT_EVAL_DELAY_MS);
        return;
      }

      // Online Live Trade -> push to active room so recipient sees IncomingTradeModal
      if (lastMatchModeRef.current === 'online' && activeRoomRef.current) {
        void roomService.proposeTrade(activeRoomRef.current.roomCode, offer);
        showSocialToast(t.tradeEvaluating(target.name), 2200);
        return;
      }

      // Pass & Play: show Incoming Trade Modal with 20s auto-reject countdown
      setIncomingTrade(offer);
      if (tradeExpiryTimerRef.current !== null) window.clearTimeout(tradeExpiryTimerRef.current);
      tradeExpiryTimerRef.current = window.setTimeout(() => {
        setIncomingTrade((cur) => {
          if (cur?.id === offer.id) {
            soundEngine.playTradeReject();
            showSocialToast(t.tradeExpiredToast);
            return null;
          }
          return cur;
        });
        tradeExpiryTimerRef.current = null;
      }, TRADE_CONSTANTS.OFFER_TIMEOUT_MS);
    },
    [addLog, addSocialMessage, executeTradeTransfer, showSocialToast, t]
  );

  const handleAcceptIncomingTrade = useCallback(() => {
    if (!incomingTrade) return;
    if (tradeExpiryTimerRef.current !== null) {
      window.clearTimeout(tradeExpiryTimerRef.current);
      tradeExpiryTimerRef.current = null;
    }
    const accepted = incomingTrade;
    setIncomingTrade(null);
    if (lastMatchModeRef.current === 'online' && activeRoomRef.current) {
      void roomService.respondTrade(activeRoomRef.current.roomCode, true);
      return;
    }
    executeTradeTransfer({ ...accepted, status: 'accepted' });
  }, [executeTradeTransfer, incomingTrade]);

  const handleRejectIncomingTrade = useCallback(() => {
    if (!incomingTrade) return;
    if (tradeExpiryTimerRef.current !== null) {
      window.clearTimeout(tradeExpiryTimerRef.current);
      tradeExpiryTimerRef.current = null;
    }
    const sender = playersRef.current[incomingTrade.fromPlayerId];
    const target = playersRef.current[incomingTrade.toPlayerId];
    setIncomingTrade(null);
    if (lastMatchModeRef.current === 'online' && activeRoomRef.current) {
      void roomService.respondTrade(activeRoomRef.current.roomCode, false);
      return;
    }
    soundEngine.playTradeReject();
    addLog(t.logTradeRejected(sender?.name ?? '', target?.name ?? ''), 'neutral', target?.color);
    showSocialToast(t.tradeRejectedToast(target?.name ?? ''));
  }, [addLog, incomingTrade, showSocialToast, t]);

  const maybeTriggerBotSocial = useCallback(
    (
      kind: 'angry_hit' | 'schadenfreude' | 'brag',
      subjectPlayerId: number,
      targetPlayerId?: number
    ) => {
      if (lastMatchModeRef.current !== 'bot') return;
      const now = Date.now();
      if (now - lastBotSocialAtRef.current < SOCIAL_CONSTANTS.BOT_SOCIAL_COOLDOWN_MS) return;
      if (Math.random() > SOCIAL_CONSTANTS.BOT_SOCIAL_CHANCE) return;

      const list = playersRef.current;
      let bot: PlayerState | undefined;
      if (kind === 'schadenfreude') {
        const candidates = list.filter(
          (p) => p.isBot && !p.bankrupt && p.id !== subjectPlayerId
        );
        if (candidates.length === 0) return;
        bot = candidates[Math.floor(Math.random() * candidates.length)];
      } else {
        const candidate = list[subjectPlayerId];
        if (!candidate || !candidate.isBot || candidate.bankrupt) return;
        bot = candidate;
      }

      if (!bot) return;
      lastBotSocialAtRef.current = now;
      const lang = languageRef.current;

      window.setTimeout(() => {
        if (!playersRef.current[bot.id] || playersRef.current[bot.id].bankrupt) return;

        if (kind === 'angry_hit') {
          const r = Math.random();
          if (targetPlayerId !== undefined && targetPlayerId !== bot.id && r < 0.5) {
            handleThrowItem(bot.id, targetPlayerId, r < 0.25 ? 'tomato' : 'bomb', true);
          } else if (r < 0.78) {
            soundEngine.playEmoteSound('angry');
            addSocialMessage(bot, 'emote', '😡', true);
          } else {
            const q = QUICK_CHATS.find((item) => item.id === 'revenge');
            if (q) addSocialMessage(bot, 'quick', lang === 'id' ? q.labelId : q.labelEn, true);
          }
          return;
        }

        if (kind === 'schadenfreude') {
          if (Math.random() < 0.55) {
            soundEngine.playEmoteSound('laugh');
            addSocialMessage(bot, 'emote', '😂', true);
          } else {
            const q = QUICK_CHATS.find((item) => item.id === 'im_broke');
            if (q) addSocialMessage(bot, 'quick', lang === 'id' ? q.labelId : q.labelEn, true);
          }
          return;
        }

        // brag
        const others = playersRef.current.filter((p) => !p.bankrupt && p.id !== bot.id);
        if (others.length > 0 && Math.random() < 0.5) {
          const target = others[Math.floor(Math.random() * others.length)];
          handleThrowItem(bot.id, target.id, 'money', true);
        } else {
          soundEngine.playEmoteSound('sultan');
          addSocialMessage(bot, 'emote', '😎', true);
        }
      }, 420);
    },
    [addSocialMessage, handleThrowItem]
  );

  const updatePlayerStats = useCallback(
    (playerId: number, updater: (stats: PlayerMatchStats) => PlayerMatchStats) => {
      setPlayers((prev) => {
        const next = prev.map((p) =>
          p.id === playerId ? { ...p, stats: updater(p.stats) } : p
        );
        playersRef.current = next;
        return next;
      });
    },
    []
  );

  const setSyncedDecision = useCallback((decision: PendingDecision | null) => {
    pendingDecisionRef.current = decision;
    setPendingDecision(decision);
  }, []);

  const turnFloatingDeltasRef = useRef<Array<{ playerId: number; delta: number }>>([]);
  const logsRef = useRef<LogEntry[]>([]);
  useEffect(() => {
    logsRef.current = logs;
  }, [logs]);

  const scheduleOnlineSync = useCallback(
    (type: OnlineActionType, actorId: number, extra?: Partial<LastActionMeta>) => {
      if (lastMatchModeRef.current !== 'online' || !activeRoomRef.current) return;
      const isSoftTurnEnd = type === 'pass_turn' || type === 'end_turn';
      if (!pendingSyncMetaRef.current || !isSoftTurnEnd) {
        const prevExtra = pendingSyncMetaRef.current?.extra ?? {};
        const mergedExtra: Partial<LastActionMeta> = {
          ...(type === 'roll' ? prevExtra : { ...prevExtra, dice: undefined }),
          ...(extra ?? {}),
        };
        if (type !== 'roll') {
          delete mergedExtra.dice;
        }
        pendingSyncMetaRef.current = {
          type,
          actorId,
          extra: mergedExtra,
        };
      }
      if (syncScheduledRef.current) return;
      syncScheduledRef.current = true;

      queueMicrotask(() => {
        syncScheduledRef.current = false;
        const meta = pendingSyncMetaRef.current;
        pendingSyncMetaRef.current = null;
        const room = activeRoomRef.current;
        if (!meta || !room || lastMatchModeRef.current !== 'online') return;

        const actionId = `act_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
        seenActionIdsRef.current.add(actionId);
        if (meta.type === 'roll') {
          lastRollActionIdRef.current = actionId;
        }
        const floatingDeltas =
          turnFloatingDeltasRef.current.length > 0 ? [...turnFloatingDeltasRef.current] : undefined;
        turnFloatingDeltasRef.current = [];

        const cleanExtra: Partial<LastActionMeta> = { ...(meta.extra ?? {}) };
        if (meta.type !== 'roll') {
          delete cleanExtra.dice;
        }
        const lastAction: LastActionMeta = {
          actionId,
          type: meta.type,
          actorId: meta.actorId,
          floatingDeltas,
          createdAt: Date.now(),
          ...cleanExtra,
        };

        const snapshot: OnlineGameState = {
          players: playersRef.current,
          properties: propertiesRef.current,
          bombs: bombsRef.current,
          festivalTileIndex: festivalRef.current,
          globalEvent: globalEventRef.current,
          roundNumber: roundRef.current,
          maxRounds: maxRoundsRef.current,
          chaosMode: chaosModeRef.current,
          currentTurn: currentIdxRef.current,
          consecutiveDoubles: consecutiveDoublesRef.current,
          diceValues: diceValuesRef.current,
          turnStartedAt: turnStartedAtRef.current,
          pendingDecision: pendingDecisionRef.current,
          pendingTrade: room.state?.pendingTrade ?? null,
          winnerId: winnerIdRef.current,
          winReason: winnerIdRef.current !== null ? winReasonRef.current : null,
          lastAction,
          logSummary: logsRef.current.slice(0, 14).map((l) => ({
            id: String(l.id),
            text: l.message,
            tone: l.tone === 'gold' ? 'special' : l.tone === 'info' ? 'neutral' : l.tone,
          })),
        };

        const expectedVersion = lastSyncedVersionRef.current || room.stateVersion;
        void roomService
          .syncState(room.roomCode, snapshot, expectedVersion, authUserRef.current)
          .then((res) => {
            if (res.ok && res.data?.room) {
              activeRoomRef.current = res.data.room;
              lastSyncedVersionRef.current = res.data.room.stateVersion;
              setActiveRoom(res.data.room);
              if (res.data.room.status === 'finished') {
                void refreshProfile();
              }
            } else if (res.status === 409 && res.data?.room) {
              activeRoomRef.current = res.data.room;
              lastSyncedVersionRef.current = res.data.room.stateVersion;
              setActiveRoom(res.data.room);
            }
          });
      });
    },
    [refreshProfile]
  );

  const triggerGameOver = useCallback(
    (reason: WinReason = 'round_limit', forcedWinnerId?: number) => {
      clearBotTimer();
      const rankings = computeRankings(playersRef.current, propertiesRef.current);
      const winner =
        forcedWinnerId !== undefined
          ? playersRef.current[forcedWinnerId]
          : rankings[0]?.player;
      const reasonText =
        reason === 'triple_monopoly'
          ? t.winReasonTriple
          : reason === 'line_monopoly'
            ? t.winReasonLine
            : reason === 'last_standing'
              ? t.winReasonLastStanding
              : t.winReasonRounds(maxRoundsRef.current);

      if (winner) {
        addLog(t.logWinner(winner.name, reasonText), 'gold', winner.color);
      }
      winnerIdRef.current = winner?.id ?? 0;
      winReasonRef.current = reason;
      pendingDecisionRef.current = null;
      setWinReason(reason);
      soundEngine.playWin();
      emitParticle('victory');
      window.setTimeout(() => emitParticle('victory'), 650);
      setPendingDecision(null);
      setActiveDebt(null);
      debtQueueRef.current = [];
      setSelectBoardMode('none');
      clearRemoteRollTimer();
      setIsRolling(false);
      setIsMoving(false);
      setSyncedTurnPhase('WAIT_ROLL');
      setScreen('gameover');

      if (lastMatchModeRef.current === 'online') {
        scheduleOnlineSync('end_turn', winner?.id ?? 0, {
          particleKind: 'victory',
        });
      }

      // Record match stats for signed-in player after VS Bot AI match (once per match)
      if (lastMatchModeRef.current === 'bot' && authUser && !recordedMatchRef.current) {
        recordedMatchRef.current = true;
        const humanRankIdx = rankings.findIndex((r) => r.player.id === 0);
        const humanRank = humanRankIdx >= 0 ? humanRankIdx + 1 : rankings.length;
        const humanStats = playersRef.current[0]?.stats;
        void recordMatchResult({
          won: humanRank === 1,
          points_delta: calculateMatchPointDelta(humanRank),
          landmarks_built: humanStats?.landmarksBuilt ?? 0,
          takeovers_done: humanStats?.takeoversDone ?? 0,
        });
      }
    },
    [addLog, authUser, clearBotTimer, emitParticle, recordMatchResult, scheduleOnlineSync, t]
  );

  const verifyVictoryNow = useCallback((): boolean => {
    const instant = checkInstantWin(playersRef.current, propertiesRef.current);
    if (instant) {
      triggerGameOver(instant.reason, instant.winnerId);
      return true;
    }
    return false;
  }, [triggerGameOver]);

  const startNewGame = useCallback(
    (silent = false, modeOverride?: 'bot' | 'local') => {
      clearBotTimer();
      clearSocialTimers();
      runIdRef.current += 1;
      recordedMatchRef.current = false;
      const mode = modeOverride ?? lastMatchModeRef.current;
      const cleanMode: 'bot' | 'local' = mode === 'local' ? 'local' : 'bot';
      lastMatchModeRef.current = cleanMode;
      setLastMatchMode(cleanMode);
      activeRoomRef.current = null;
      setActiveRoom(null);
      winnerIdRef.current = null;

      const botFlagsForMatch =
        cleanMode === 'bot' ? isBotFlags.slice(0, playerCount) : Array(playerCount).fill(false);

      const initPlayers = createInitialPlayers(playerCount, playerNames, {
        avatars: playerAvatars,
        isBotFlags: botFlagsForMatch,
      });
      const initProps = createInitialProperties();
      playersRef.current = initPlayers;
      propertiesRef.current = initProps;
      festivalRef.current = null;
      bombsRef.current = {};
      globalEventRef.current = 'normal';
      roundRef.current = 1;
      currentIdxRef.current = 0;
      chaosDeckRef.current = createShuffledDeck(Math.random, chaosModeRef.current);
      debtQueueRef.current = [];
      consecutiveDoublesRef.current = 0;
      extraTurnGrantedRef.current = false;
      lastHumanSocialAtRef.current = 0;
      lastBotSocialAtRef.current = 0;

      setPlayers(initPlayers);
      setProperties(initProps);
      setCurrentPlayerIndex(0);
      setRound(1);
      setFestivalTileIndex(null);
      setBombs({});
      setGlobalEvent('normal');
      setEventBanner(null);
      setEventPopoverOpen(false);
      setWinReason('round_limit');
      setDiceValues([1, 6]);
      setRollId(0);
      lastRollActionIdRef.current = null;
      rollContextRef.current = null;
      clearRemoteRollTimer();
      setIsRolling(false);
      setIsMoving(false);
      setSyncedTurnPhase('WAIT_ROLL');
      setDoubleBanner('none');
      setHighlightTileIndex(null);
      setFloatingEvents([]);
      setParticleBursts([]);
      setShakeMode('none');
      setPendingDecision(null);
      setActiveDebt(null);
      setSelectBoardMode('none');
      setInspectedTileIndex(null);
      setConfirmExitOpen(false);
      setLogs([{ id: logIdRef.current++, message: t.logStartGame, tone: 'gold' }]);
      setMessages([]);
      setThrowEvents([]);
      setUnreadCount(0);
      setMobileChatOpen(false);
      setEmoteTrayOpen(false);
      setMutedPlayerIds(new Set());
      setSocialPopoverPlayerId(null);
      setSpeechBubbles({});
      setHitPlayerId(null);
      setCooldownNotice(false);
      setManualVoicePill(null);
      setTradeBuilderTargetId(null);
      setIncomingTrade(null);
      setTradesUsedThisTurn(0);
      setSocialToast(null);
      setScreen('playing');
      if (!silent) soundEngine.playTap();
    },
    [
      clearBotTimer,
      clearSocialTimers,
      isBotFlags,
      playerAvatars,
      playerCount,
      playerNames,
      t.logStartGame,
    ]
  );

  const applyCashDelta = useCallback(
    (playerId: number, delta: number, tileIndex?: number) => {
      if (delta !== 0) {
        turnFloatingDeltasRef.current.push({ playerId, delta });
      }
      setPlayers((prev) => {
        const next = prev.map((p) => {
          if (p.id !== playerId) return p;
          const nextCash = p.cash + delta;
          const peakCash = Math.max(p.stats.peakCash, nextCash);
          return {
            ...p,
            cash: nextCash,
            stats: peakCash !== p.stats.peakCash ? { ...p.stats, peakCash } : p.stats,
          };
        });
        playersRef.current = next;
        return next;
      });
      pushFloatingMoney(playerId, delta, tileIndex);
    },
    [pushFloatingMoney]
  );

  useEffect(() => {
    applyCashDeltaRef.current = applyCashDelta;
    verifyVictoryNowRef.current = verifyVictoryNow;
  }, [applyCashDelta, verifyVictoryNow]);

  const declareBankrupt = useCallback(
    (playerId: number, ownerIdToCredit?: number, tileIndex?: number) => {
      const victim = playersRef.current[playerId];
      if (!victim || victim.bankrupt) return;
      const leftover = Math.max(0, victim.cash);

      const released = releasePlayerProperties(playerId, propertiesRef.current, festivalRef.current);
      propertiesRef.current = released.properties;
      festivalRef.current = released.festivalTileIndex;
      setProperties(released.properties);
      setFestivalTileIndex(released.festivalTileIndex);

      setPlayers((prev) => {
        const next = prev.map((p) => {
          if (p.id === playerId) return { ...p, cash: 0, bankrupt: true, jailTurns: 0, shields: 0 };
          if (ownerIdToCredit !== undefined && p.id === ownerIdToCredit && leftover > 0) {
            return { ...p, cash: p.cash + leftover };
          }
          return p;
        });
        playersRef.current = next;
        return next;
      });

      if (leftover > 0) {
        pushFloatingMoney(playerId, -leftover, tileIndex);
        if (ownerIdToCredit !== undefined) {
          pushFloatingMoney(ownerIdToCredit, leftover, tileIndex);
        }
      }
      soundEngine.playPenalty();
      addLog(t.logBankrupt(victim.name), 'bad', victim.color);
      scheduleOnlineSync('bankrupt', playerId, { tileIndex });
    },
    [addLog, pushFloatingMoney, scheduleOnlineSync, t]
  );

  const endTurn = useCallback(
    (syncType: OnlineActionType = 'end_turn') => {
      // Strictly cancel lingering timers and lock dice idle before advancing turn
      clearBotTimer();
      clearRemoteRollTimer();
      rollContextRef.current = null;
      setIsRolling(false);
      setIsMoving(false);
      setSyncedTurnPhase('NEXT_TURN');

      pendingDecisionRef.current = null;
      setPendingDecision(null);
      setSelectBoardMode('none');
      setActiveDebt(null);
      setTradesUsedThisTurn(0);

      if (verifyVictoryNow()) return;

      // Tick down active Time Bombs each turn end
      const ticked = tickBombs(bombsRef.current);
      bombsRef.current = ticked;
      setBombs(ticked);

      const activePlayers = playersRef.current;
      if (getActivePlayerCount(activePlayers) <= 1) {
        triggerGameOver('last_standing');
        return;
      }

      const nowTs = Date.now();
      turnStartedAtRef.current = nowTs;
      setTurnStartedAt(nowTs);
      setTurnRemainingSec(ROOM_CONSTANTS.TURN_TIMEOUT_SEC);

      const currentPlayer = activePlayers[currentIdxRef.current];
      if (
        extraTurnGrantedRef.current &&
        currentPlayer &&
        !currentPlayer.bankrupt &&
        currentPlayer.jailTurns === 0
      ) {
        // Double roll bonus turn: return to WAIT_ROLL for SAME player (manual roll only)
        extraTurnGrantedRef.current = false;
        setSyncedTurnPhase('WAIT_ROLL');
        scheduleOnlineSync(syncType, currentPlayer.id);
        return;
      }

      extraTurnGrantedRef.current = false;
      consecutiveDoublesRef.current = 0;

      const { nextIndex, wrappedRound } = findNextActivePlayerIndex(
        currentIdxRef.current,
        activePlayers
      );
      if (wrappedRound) {
        const nextRound = roundRef.current + 1;
        if (nextRound > maxRoundsRef.current) {
          triggerGameOver('round_limit');
          return;
        }
        roundRef.current = nextRound;
        setRound(nextRound);

        // Rotate Global Event every 5 rounds in Full Plot Twist mode
        if (chaosModeRef.current === 'full' && shouldTriggerGlobalEvent(nextRound)) {
          const nextEv = pickNextGlobalEvent(globalEventRef.current);
          globalEventRef.current = nextEv;
          setGlobalEvent(nextEv);
          setEventBanner(nextEv);
          soundEngine.playEventChange();
          addLog(t.logEventChange(t.events[nextEv].name), 'gold');
          window.setTimeout(() => setEventBanner(null), 2400);
        }
      }

      // Immediately advance active player and transition cleanly into WAIT_ROLL
      currentIdxRef.current = nextIndex;
      setCurrentPlayerIndex(nextIndex);
      setSyncedTurnPhase('WAIT_ROLL');

      const nextPlayer = activePlayers[nextIndex];
      if (nextPlayer && nextPlayer.jailTurns > 0 && !nextPlayer.bankrupt) {
        if (globalEventRef.current === 'blackout') {
          setPlayers((prev) => {
            const next = prev.map((p) => (p.id === nextPlayer.id ? { ...p, jailTurns: 0 } : p));
            playersRef.current = next;
            return next;
          });
          addLog(t.blackoutSkipJail, 'info', nextPlayer.color);
        } else {
          const jailDec: PendingDecision = { kind: 'jail' };
          pendingDecisionRef.current = jailDec;
          setPendingDecision(jailDec);
        }
      }
      scheduleOnlineSync(syncType, currentPlayer?.id ?? 0);
    },
    [
      addLog,
      clearBotTimer,
      clearRemoteRollTimer,
      scheduleOnlineSync,
      setSyncedTurnPhase,
      t,
      triggerGameOver,
      verifyVictoryNow,
    ]
  );

  const maybeOfferTakeover = useCallback(
    (playerId: number, tileIndex: number) => {
      const player = playersRef.current[playerId];
      const prop = propertiesRef.current[tileIndex];
      if (!player || player.bankrupt || !prop || prop.ownerId === null || prop.ownerId === playerId) {
        const rCtx = rollContextRef.current;
        rollContextRef.current = null;
        if (rCtx) scheduleOnlineSync('roll', playerId, { ...rCtx, toTile: tileIndex, tileIndex });
        endTurn();
        return;
      }
      const cost = getTakeoverCost(tileIndex, prop.level);
      if (cost !== null) {
        const dec: PendingDecision = {
          kind: 'takeover',
          tileIndex,
          cost,
          ownerId: prop.ownerId,
        };
        setSyncedDecision(dec);
        const rCtx = rollContextRef.current;
        rollContextRef.current = null;
        scheduleOnlineSync(rCtx ? 'roll' : 'pass_turn', playerId, {
          ...(rCtx ?? {}),
          toTile: tileIndex,
          tileIndex,
        });
        return;
      }
      const rCtx = rollContextRef.current;
      rollContextRef.current = null;
      if (rCtx) scheduleOnlineSync('roll', playerId, { ...rCtx, toTile: tileIndex, tileIndex });
      endTurn();
    },
    [endTurn, scheduleOnlineSync, setSyncedDecision]
  );

  // Process next mandatory debt in queue (supports Emergency Asset Sale anti-bankruptcy modal)
  const processNextDebt = useCallback(() => {
    while (debtQueueRef.current.length > 0) {
      const debt = debtQueueRef.current[0];
      const debtor = playersRef.current[debt.debtorId];
      if (!debtor || debtor.bankrupt) {
        debtQueueRef.current.shift();
        continue;
      }

      if (debtor.cash >= debt.amount) {
        debtQueueRef.current.shift();
        applyCashDelta(debt.debtorId, -debt.amount, debt.tileIndex);
        if (debt.creditorId !== undefined) {
          applyCashDelta(debt.creditorId, debt.amount, debt.tileIndex);
        }
        if (debt.reason === 'rent' && debt.creditorId !== undefined && debt.tileIndex !== undefined) {
          const owner = playersRef.current[debt.creditorId];
          updatePlayerStats(debt.creditorId, (s) => ({
            ...s,
            rentCollected: s.rentCollected + debt.amount,
          }));
          soundEngine.playRent();
          addLog(
            t.logPaidRent(
              debtor.name,
              owner?.name ?? '',
              getTileName(debt.tileIndex, language).name,
              formatMoney(debt.amount)
            ),
            'bad',
            debtor.color
          );
          if (debt.amount >= 200) {
            maybeTriggerBotSocial('angry_hit', debtor.id, debt.creditorId);
          }
          if (debtQueueRef.current.length === 0 && debt.offerTakeoverTile !== undefined) {
            maybeOfferTakeover(debt.debtorId, debt.offerTakeoverTile);
            return;
          }
        } else if (debt.reason === 'tax') {
          soundEngine.playPenalty();
          addLog(t.logTax(debtor.name, formatMoney(debt.amount)), 'bad', debtor.color);
        } else if (debt.reason === 'bomb' && debt.tileIndex !== undefined) {
          addLog(
            t.logBombHit(
              debtor.name,
              getTileName(debt.tileIndex, language).name,
              formatMoney(debt.amount)
            ),
            'bad',
            debtor.color
          );
        }
        continue;
      }

      // Cash short! Show Emergency Asset Sale modal if player owns properties (or let them surrender)
      setActiveDebt(debt);
      return;
    }

    setActiveDebt(null);
    if (verifyVictoryNow()) return;
    endTurn();
  }, [
    addLog,
    applyCashDelta,
    endTurn,
    getTileName,
    language,
    maybeOfferTakeover,
    maybeTriggerBotSocial,
    t,
    verifyVictoryNow,
  ]);

  const enqueueDebtsAndProcess = useCallback(
    (debts: PendingDebt[]) => {
      if (debts.length === 0) {
        endTurn();
        return;
      }
      debtQueueRef.current.push(...debts);
      processNextDebt();
    },
    [endTurn, processNextDebt]
  );

  const handleSellAssetForDebt = useCallback(
    (tileIndex: number) => {
      if (!activeDebt) return;
      const prop = propertiesRef.current[tileIndex];
      const debtor = playersRef.current[activeDebt.debtorId];
      if (!prop || !debtor || prop.ownerId !== debtor.id) return;

      const value = getSellValue(tileIndex, prop.level);
      const nextProps = { ...propertiesRef.current, [tileIndex]: { ownerId: null, level: 0 as const } };
      propertiesRef.current = nextProps;
      setProperties(nextProps);

      if (festivalRef.current === tileIndex) {
        festivalRef.current = null;
        setFestivalTileIndex(null);
      }

      applyCashDelta(debtor.id, value, tileIndex);
      soundEngine.playTap();
      addLog(
        t.logSoldAsset(debtor.name, getTileName(tileIndex, language).name, formatMoney(value)),
        'neutral',
        debtor.color
      );
    },
    [activeDebt, addLog, applyCashDelta, getTileName, language, t]
  );

  const handleConfirmDebtPayment = useCallback(() => {
    if (!activeDebt) return;
    setActiveDebt(null);
    processNextDebt();
  }, [activeDebt, processNextDebt]);

  const handleSurrenderDebt = useCallback(() => {
    if (!activeDebt) return;
    const finished = debtQueueRef.current.shift();
    setActiveDebt(null);
    if (finished) {
      declareBankrupt(finished.debtorId, finished.creditorId, finished.tileIndex);
    }
    if (verifyVictoryNow()) return;
    processNextDebt();
  }, [activeDebt, declareBankrupt, processNextDebt, verifyVictoryNow]);

  const resolveLanding = useCallback(
    (playerId: number, tileIndex: number, fromFlight = false) => {
      const flushRollSync = (endWithDecision: PendingDecision | null, extra?: Partial<LastActionMeta>) => {
        const rCtx = rollContextRef.current;
        rollContextRef.current = null;
        if (endWithDecision !== null) {
          setSyncedDecision(endWithDecision);
          scheduleOnlineSync(rCtx ? 'roll' : fromFlight ? 'flight' : 'pass_turn', playerId, {
            ...(rCtx ?? {}),
            toTile: tileIndex,
            tileIndex,
            ...(extra ?? {}),
          });
        } else if (rCtx || fromFlight) {
          scheduleOnlineSync(rCtx ? 'roll' : 'flight', playerId, {
            ...(rCtx ?? {}),
            toTile: tileIndex,
            tileIndex,
            ...(extra ?? {}),
          });
        }
      };

      setSyncedTurnPhase('RESOLVING_TILE');
      const player = playersRef.current[playerId];
      if (!player || player.bankrupt) {
        flushRollSync(null);
        endTurn();
        return;
      }
      const tile = BOARD_TILES[tileIndex];
      if (!tile) {
        flushRollSync(null);
        endTurn();
        return;
      }

      // Check Time Bomb planted on this tile!
      const activeBomb = bombsRef.current[tileIndex];
      if (activeBomb) {
        const nextBombs = { ...bombsRef.current };
        delete nextBombs[tileIndex];
        bombsRef.current = nextBombs;
        setBombs(nextBombs);

        soundEngine.playBombExplosion();
        emitParticle('bomb', tileIndex);
        triggerShake('heavy');

        const fine = PART1B_CONSTANTS.BOMB_PENALTY;
        const bombTileName = getTileName(tileIndex, language).name;
        maybeTriggerBotSocial('schadenfreude', playerId);
        if (player.cash < fine) {
          addLog(t.logBombHit(player.name, bombTileName, formatMoney(fine)), 'bad', player.color);
          flushRollSync(null, { particleKind: 'bomb', particleTileIndex: tileIndex });
          enqueueDebtsAndProcess([{ debtorId: playerId, amount: fine, tileIndex, reason: 'bomb' }]);
          return;
        }
        applyCashDelta(playerId, -fine, tileIndex);
        addLog(t.logBombHit(player.name, bombTileName, formatMoney(fine)), 'bad', player.color);
        flushRollSync(
          { kind: 'bombHit', tileIndex, amount: fine },
          { particleKind: 'bomb', particleTileIndex: tileIndex }
        );
        return;
      }

      if (tile.type === 'start') {
        flushRollSync(null);
        endTurn();
        return;
      }

      if (tile.type === 'jail') {
        if (globalEventRef.current === 'blackout') {
          addLog(t.blackoutSkipJail, 'info', player.color);
          flushRollSync(null);
          endTurn();
          return;
        }
        extraTurnGrantedRef.current = false;
        consecutiveDoublesRef.current = 0;
        setPlayers((prev) => {
          const next = prev.map((p) =>
            p.id === playerId
              ? {
                  ...p,
                  jailTurns: GAME_CONSTANTS.JAIL_WAIT_TURNS,
                  stats: { ...p.stats, timesJailed: p.stats.timesJailed + 1 },
                }
              : p
          );
          playersRef.current = next;
          return next;
        });
        soundEngine.playPenalty();
        addLog(t.logJailEnter(player.name), 'bad', player.color);
        maybeTriggerBotSocial('schadenfreude', playerId);
        flushRollSync(null);
        endTurn();
        return;
      }

      if (tile.type === 'festival') {
        const owned = getOwnedPropertyIndices(playerId, propertiesRef.current);
        if (owned.length > 0) {
          setSelectBoardMode('festival');
        }
        flushRollSync({ kind: 'festival' });
        return;
      }

      if (tile.type === 'flight') {
        if (fromFlight) {
          flushRollSync(null);
          endTurn();
          return;
        }
        flushRollSync({ kind: 'flight' });
        return;
      }

      if (tile.type === 'chaos') {
        const drawn = drawChaosCard(chaosDeckRef.current, Math.random, chaosModeRef.current);
        chaosDeckRef.current = drawn.remainingDeck;
        updatePlayerStats(playerId, (s) => ({ ...s, chaosCount: s.chaosCount + 1 }));
        soundEngine.playCardFlip();
        addLog(
          t.logChaosCard(player.name, t.chaosCards[drawn.card.id].title),
          'info',
          player.color
        );
        flushRollSync(
          {
            kind: 'chaosCard',
            card: drawn.card,
            flipKey: cardFlipKeyRef.current++,
          },
          { cardId: drawn.card.id }
        );
        return;
      }

      if (tile.type === 'tax') {
        if (globalEventRef.current === 'blackout') {
          addLog(t.blackoutSkipTax, 'info', player.color);
          flushRollSync(null);
          endTurn();
          return;
        }
        const taxAmount = calculateTax(player.cash);
        if (taxAmount > 0) {
          applyCashDelta(playerId, -taxAmount, tileIndex);
          soundEngine.playPenalty();
          addLog(t.logTax(player.name, formatMoney(taxAmount)), 'bad', player.color);
        }
        flushRollSync({ kind: 'tax', amount: taxAmount });
        return;
      }

      // Property tile
      const prop = propertiesRef.current[tileIndex];
      if (!prop || prop.ownerId === null) {
        flushRollSync({ kind: 'buy', tileIndex });
        return;
      }

      if (prop.ownerId === playerId) {
        if (prop.level >= 4) {
          flushRollSync({ kind: 'maxLevel', tileIndex });
        } else {
          flushRollSync({ kind: 'upgrade', tileIndex });
        }
        return;
      }

      // Opponent property -> Check Shield first!
      const owner = playersRef.current[prop.ownerId];
      if (!owner || owner.bankrupt) {
        flushRollSync(null);
        endTurn();
        return;
      }
      const rent = calculateRent(
        tileIndex,
        propertiesRef.current,
        festivalRef.current,
        globalEventRef.current
      );

      if (player.shields > 0) {
        flushRollSync({ kind: 'shield', tileIndex, rent, ownerId: owner.id });
        return;
      }

      enqueueDebtsAndProcess([
        {
          debtorId: playerId,
          amount: rent,
          creditorId: owner.id,
          tileIndex,
          reason: 'rent',
          offerTakeoverTile: prop.level < 4 ? tileIndex : undefined,
        },
      ]);
      if (rollContextRef.current) {
        flushRollSync(null);
      }
    },
    [
      addLog,
      applyCashDelta,
      emitParticle,
      endTurn,
      enqueueDebtsAndProcess,
      maybeTriggerBotSocial,
      scheduleOnlineSync,
      setSyncedDecision,
      t,
      triggerShake,
      updatePlayerStats,
    ]
  );

  const animatePawnSteps = useCallback(
    async (playerId: number, steps: number, runId: number) => {
      const player = playersRef.current[playerId];
      if (!player) return;
      const move = calculateMove(player.position, steps, globalEventRef.current);

      setSyncedTurnPhase('MOVING');
      setIsMoving(true);
      for (let i = 0; i < move.path.length; i++) {
        if (runId !== runIdRef.current) return;
        const stepPos = move.path[i];
        setPlayers((prev) => {
          const next = prev.map((p) => (p.id === playerId ? { ...p, position: stepPos } : p));
          playersRef.current = next;
          return next;
        });
        soundEngine.playHop(i);
        flashTile(stepPos);

        if (steps > 0 && stepPos === 0 && i < move.path.length - 1) {
          const bonus = getStartBonus(false, true, globalEventRef.current);
          applyCashDelta(playerId, bonus, 0);
          soundEngine.playBonus();
          addLog(t.logPassStart(player.name, `+${formatMoney(bonus)}`), 'good', player.color);
        } else if (steps > 0 && stepPos === 0 && move.landedExactStart) {
          const bonus = getStartBonus(true, false, globalEventRef.current);
          applyCashDelta(playerId, bonus, 0);
          soundEngine.playBonus();
          addLog(t.logLandStart(player.name, `+${formatMoney(bonus)}`), 'gold', player.color);
        }

        await sleep(GAME_CONSTANTS.HOP_DURATION_MS);
      }

      if (runId !== runIdRef.current) return;
      setIsMoving(false);
      await sleep(110);
      if (runId !== runIdRef.current) return;
      resolveLanding(playerId, move.newPosition);
    },
    [addLog, applyCashDelta, flashTile, resolveLanding, t]
  );

  const performDiceRoll = useCallback(
    async (forJailEscape = false) => {
      if (isRolling || isMoving || activeDebt !== null) return;
      if (turnPhaseRef.current !== 'WAIT_ROLL') return;
      if (!forJailEscape && pendingDecision !== null) return;
      if (selectBoardMode !== 'none') return;

      const player = playersRef.current[currentIdxRef.current];
      if (!player || player.bankrupt) return;

      clearBotTimer();
      clearRemoteRollTimer();
      const runId = runIdRef.current;
      const d1 = 1 + Math.floor(Math.random() * 6);
      const d2 = 1 + Math.floor(Math.random() * 6);
      const isDouble = d1 === d2;
      const total = d1 + d2;

      rollContextRef.current = { dice: [d1, d2], fromTile: player.position };
      diceValuesRef.current = [d1, d2];
      setSyncedDecision(null);
      setSyncedTurnPhase('ROLLING');
      setIsRolling(true);
      setDoubleBanner('none');
      setDiceValues([d1, d2]);
      setRollId((r) => r + 1);
      soundEngine.playDiceRoll();

      await sleep(760);
      if (runId !== runIdRef.current) return;
      setIsRolling(false);

      addLog(t.logRolled(player.name, d1, d2, total), 'info', player.color);

      if (forJailEscape) {
        if (isDouble) {
          setDoubleBanner('escape');
          soundEngine.playDouble();
          addLog(t.logJailFree(player.name), 'gold', player.color);
          setPlayers((prev) => {
            const next = prev.map((p) => (p.id === player.id ? { ...p, jailTurns: 0 } : p));
            playersRef.current = next;
            return next;
          });
          extraTurnGrantedRef.current = false;
          consecutiveDoublesRef.current = 0;
          await sleep(450);
          if (runId !== runIdRef.current) return;
          void animatePawnSteps(player.id, total, runId);
          return;
        }

        const remaining = Math.max(0, player.jailTurns - 1);
        setPlayers((prev) => {
          const next = prev.map((p) => (p.id === player.id ? { ...p, jailTurns: remaining } : p));
          playersRef.current = next;
          return next;
        });
        if (remaining === 0) {
          addLog(t.logJailFree(player.name), 'good', player.color);
        } else {
          addLog(t.logJailWait(player.name, remaining), 'neutral', player.color);
        }
        await sleep(380);
        if (runId !== runIdRef.current) return;
        const rCtx = rollContextRef.current;
        rollContextRef.current = null;
        scheduleOnlineSync('roll', player.id, { ...(rCtx ?? {}), toTile: player.position });
        endTurn();
        return;
      }

      if (isDouble) {
        consecutiveDoublesRef.current += 1;
        if (consecutiveDoublesRef.current <= GAME_CONSTANTS.MAX_CONSECUTIVE_DOUBLES) {
          extraTurnGrantedRef.current = true;
          setDoubleBanner('turn');
          soundEngine.playDouble();
          addLog(t.logDouble(player.name), 'gold', player.color);
        } else {
          extraTurnGrantedRef.current = false;
          addLog(t.logDoubleMax(player.name), 'neutral', player.color);
        }
      } else {
        extraTurnGrantedRef.current = false;
        consecutiveDoublesRef.current = 0;
      }

      await sleep(440);
      if (runId !== runIdRef.current) return;
      await animatePawnSteps(player.id, total, runId);
    },
    [
      activeDebt,
      addLog,
      animatePawnSteps,
      clearBotTimer,
      clearRemoteRollTimer,
      endTurn,
      isMoving,
      isRolling,
      pendingDecision,
      scheduleOnlineSync,
      selectBoardMode,
      setSyncedDecision,
      setSyncedTurnPhase,
      t,
    ]
  );

  // Action Handlers
  const handleBuyProperty = useCallback(() => {
    if (!pendingDecision || pendingDecision.kind !== 'buy') return;
    const player = playersRef.current[currentIdxRef.current];
    const tile = BOARD_TILES[pendingDecision.tileIndex];
    const price = getEffectivePurchasePrice(tile.index, globalEventRef.current);
    if (!player || player.cash < price) return;

    applyCashDelta(player.id, -price, tile.index);
    const nextProps = {
      ...propertiesRef.current,
      [tile.index]: { ownerId: player.id, level: 0 as const },
    };
    propertiesRef.current = nextProps;
    setProperties(nextProps);

    soundEngine.playBuy();
    flashTile(tile.index);
    emitParticle(
      'buy',
      tile.index,
      tile.colorGroup ? getGroupMeta(tile.colorGroup, language).hex : undefined
    );
    addLog(
      t.logBought(player.name, getTileName(tile.index, language).name, formatMoney(price)),
      'good',
      player.color
    );

    scheduleOnlineSync('buy', player.id, {
      tileIndex: tile.index,
      particleKind: 'buy',
      particleTileIndex: tile.index,
    });
    if (verifyVictoryNow()) return;
    endTurn();
  }, [
    addLog,
    applyCashDelta,
    emitParticle,
    endTurn,
    flashTile,
    getGroupMeta,
    getTileName,
    language,
    pendingDecision,
    scheduleOnlineSync,
    t,
    verifyVictoryNow,
  ]);

  const handleUpgradeProperty = useCallback(() => {
    if (!pendingDecision || pendingDecision.kind !== 'upgrade') return;
    const player = playersRef.current[currentIdxRef.current];
    const tile = BOARD_TILES[pendingDecision.tileIndex];
    const prop = propertiesRef.current[tile.index];
    if (!player || !prop || prop.level >= 4) return;

    const cost = getUpgradeCost(tile.index, prop.level, globalEventRef.current);
    if (cost === null || player.cash < cost) return;
    const nextLevel = (prop.level + 1) as 1 | 2 | 3 | 4;

    applyCashDelta(player.id, -cost, tile.index);
    const nextProps = {
      ...propertiesRef.current,
      [tile.index]: { ownerId: player.id, level: nextLevel },
    };
    propertiesRef.current = nextProps;
    setProperties(nextProps);

    soundEngine.playUpgrade();
    flashTile(tile.index);
    if (nextLevel === 4) {
      updatePlayerStats(player.id, (s) => ({
        ...s,
        landmarksBuilt: s.landmarksBuilt + 1,
      }));
      emitParticle('landmark', tile.index);
      triggerShake('micro');
      soundEngine.playTakeover();
      maybeTriggerBotSocial('brag', player.id);
    } else {
      emitParticle(
        'upgrade',
        tile.index,
        tile.colorGroup ? getGroupMeta(tile.colorGroup, language).hex : undefined
      );
    }

    const lvMeta = getBuildingLabel(nextLevel, language);
    addLog(
      t.logUpgraded(
        player.name,
        getTileName(tile.index, language).name,
        lvMeta.label,
        formatMoney(cost)
      ),
      'gold',
      player.color
    );
    scheduleOnlineSync(nextLevel === 4 ? 'landmark' : 'upgrade', player.id, {
      tileIndex: tile.index,
      particleKind: nextLevel === 4 ? 'landmark' : 'buy',
      particleTileIndex: tile.index,
    });
    endTurn();
  }, [
    addLog,
    applyCashDelta,
    emitParticle,
    endTurn,
    flashTile,
    getBuildingLabel,
    getGroupMeta,
    getTileName,
    language,
    maybeTriggerBotSocial,
    pendingDecision,
    scheduleOnlineSync,
    t,
    triggerShake,
    updatePlayerStats,
  ]);

  const handleUseShield = useCallback(() => {
    if (!pendingDecision || pendingDecision.kind !== 'shield') return;
    const player = playersRef.current[currentIdxRef.current];
    if (!player || player.shields <= 0) return;

    setPlayers((prev) => {
      const next = prev.map((p) =>
        p.id === player.id ? { ...p, shields: Math.max(0, p.shields - 1) } : p
      );
      playersRef.current = next;
      return next;
    });
    soundEngine.playShield();
    emitParticle('shield', pendingDecision.tileIndex);
    addLog(
      t.logUsedShield(player.name, getTileName(pendingDecision.tileIndex, language).name),
      'good',
      player.color
    );

    const tileIndex = pendingDecision.tileIndex;
    setSyncedDecision(null);
    maybeOfferTakeover(player.id, tileIndex);
  }, [addLog, emitParticle, getTileName, language, maybeOfferTakeover, pendingDecision, setSyncedDecision, t]);

  const handlePayRentInstead = useCallback(() => {
    if (!pendingDecision || pendingDecision.kind !== 'shield') return;
    const { tileIndex, rent, ownerId } = pendingDecision;
    const player = playersRef.current[currentIdxRef.current];
    if (!player) return;
    setSyncedDecision(null);
    const prop = propertiesRef.current[tileIndex];
    enqueueDebtsAndProcess([
      {
        debtorId: player.id,
        amount: rent,
        creditorId: ownerId,
        tileIndex,
        reason: 'rent',
        offerTakeoverTile: prop && prop.level < 4 ? tileIndex : undefined,
      },
    ]);
  }, [enqueueDebtsAndProcess, pendingDecision, setSyncedDecision]);

  const handleTakeover = useCallback(() => {
    if (!pendingDecision || pendingDecision.kind !== 'takeover') return;
    const { tileIndex, cost, ownerId } = pendingDecision;
    const player = playersRef.current[currentIdxRef.current];
    const prevOwner = playersRef.current[ownerId];
    const prop = propertiesRef.current[tileIndex];
    if (!player || !prevOwner || !prop || player.cash < cost) return;

    applyCashDelta(player.id, -cost, tileIndex);
    applyCashDelta(prevOwner.id, cost, tileIndex);

    const nextProps = {
      ...propertiesRef.current,
      [tileIndex]: { ownerId: player.id, level: prop.level },
    };
    propertiesRef.current = nextProps;
    setProperties(nextProps);

    soundEngine.playTakeover();
    updatePlayerStats(player.id, (s) => ({ ...s, takeoversDone: s.takeoversDone + 1 }));
    emitParticle('takeover', tileIndex);
    triggerShake('heavy');
    flashTile(tileIndex);
    addLog(
      t.logTakeover(
        player.name,
        prevOwner.name,
        getTileName(tileIndex, language).name,
        formatMoney(cost)
      ),
      'gold',
      player.color
    );
    maybeTriggerBotSocial('angry_hit', prevOwner.id, player.id);

    scheduleOnlineSync('takeover', player.id, {
      tileIndex,
      particleKind: 'takeover',
      particleTileIndex: tileIndex,
    });
    if (verifyVictoryNow()) return;
    endTurn();
  }, [
    addLog,
    applyCashDelta,
    emitParticle,
    endTurn,
    flashTile,
    getTileName,
    language,
    maybeTriggerBotSocial,
    pendingDecision,
    scheduleOnlineSync,
    t,
    triggerShake,
    updatePlayerStats,
    verifyVictoryNow,
  ]);

  // Execute Non-Interactive Chaos Card (or compensation fallback)
  const handleExecuteChaosCard = useCallback(
    (card: ChaosCardDef) => {
      const player = playersRef.current[currentIdxRef.current];
      if (!player) return;
      const runId = runIdRef.current;
      setSyncedDecision(null);

      switch (card.id) {
        case 'robin_hood': {
          const transfer = calculateRobinHoodTransfer(playersRef.current);
          if (transfer) {
            const rich = playersRef.current[transfer.richestId];
            const poor = playersRef.current[transfer.poorestId];
            applyCashDelta(rich.id, -transfer.amount, rich.position);
            applyCashDelta(poor.id, transfer.amount, poor.position);
            soundEngine.playBonus();
            addLog(
              t.logRobinHood(rich.name, poor.name, formatMoney(transfer.amount)),
              'gold',
              player.color
            );
          }
          scheduleOnlineSync('chaos', player.id, { cardId: card.id });
          endTurn();
          return;
        }
        case 'shield': {
          setPlayers((prev) => {
            const next = prev.map((p) =>
              p.id === player.id ? { ...p, shields: p.shields + 1 } : p
            );
            playersRef.current = next;
            return next;
          });
          soundEngine.playShield();
          emitParticle('shield', player.position);
          addLog(t.logGotShield(player.name), 'good', player.color);
          scheduleOnlineSync('chaos', player.id, { cardId: card.id });
          endTurn();
          return;
        }
        case 'tax_sabotage': {
          const opps = playersRef.current.filter((p) => !p.bankrupt && p.id !== player.id);
          addLog(
            t.logSabotageTax(formatMoney(PART1B_CONSTANTS.TAX_SABOTAGE_FINE)),
            'bad',
            player.color
          );
          soundEngine.playPenalty();
          scheduleOnlineSync('chaos', player.id, { cardId: card.id });
          enqueueDebtsAndProcess(
            opps.map((opp) => ({
              debtorId: opp.id,
              amount: PART1B_CONSTANTS.TAX_SABOTAGE_FINE,
              tileIndex: opp.position,
              reason: 'sabotage' as const,
            }))
          );
          return;
        }
        case 'sultan_bonus': {
          applyCashDelta(player.id, PART1B_CONSTANTS.SULTAN_BONUS, player.position);
          soundEngine.playBonus();
          emitParticle('buy', player.position, '#facc15');
          maybeTriggerBotSocial('brag', player.id);
          scheduleOnlineSync('chaos', player.id, {
            cardId: card.id,
            particleKind: 'buy',
            particleTileIndex: player.position,
          });
          endTurn();
          return;
        }
        case 'fast_forward': {
          rollContextRef.current = { dice: diceValuesRef.current, fromTile: player.position };
          void animatePawnSteps(player.id, 3, runId);
          return;
        }
        case 'emergency_retreat': {
          rollContextRef.current = { dice: diceValuesRef.current, fromTile: player.position };
          void animatePawnSteps(player.id, -3, runId);
          return;
        }
        case 'express_start': {
          const bonus = getStartBonus(false, true, globalEventRef.current);
          setPlayers((prev) => {
            const next = prev.map((p) => (p.id === player.id ? { ...p, position: 0 } : p));
            playersRef.current = next;
            return next;
          });
          applyCashDelta(player.id, bonus, 0);
          flashTile(0);
          soundEngine.playBonus();
          addLog(t.logLandStart(player.name, `+${formatMoney(bonus)}`), 'gold', player.color);
          scheduleOnlineSync('chaos', player.id, { cardId: card.id, toTile: 0 });
          endTurn();
          return;
        }
        case 'sudden_raid': {
          if (globalEventRef.current === 'blackout') {
            addLog(t.blackoutSkipJail, 'info', player.color);
            scheduleOnlineSync('chaos', player.id, { cardId: card.id });
            endTurn();
            return;
          }
          extraTurnGrantedRef.current = false;
          consecutiveDoublesRef.current = 0;
          setPlayers((prev) => {
            const next = prev.map((p) =>
              p.id === player.id
                ? {
                    ...p,
                    position: GAME_CONSTANTS.JAIL_INDEX,
                    jailTurns: GAME_CONSTANTS.JAIL_WAIT_TURNS,
                    stats: { ...p.stats, timesJailed: p.stats.timesJailed + 1 },
                  }
                : p
            );
            playersRef.current = next;
            return next;
          });
          flashTile(GAME_CONSTANTS.JAIL_INDEX);
          soundEngine.playPenalty();
          addLog(t.logJailEnter(player.name), 'bad', player.color);
          maybeTriggerBotSocial('schadenfreude', player.id);
          scheduleOnlineSync('chaos', player.id, {
            cardId: card.id,
            toTile: GAME_CONSTANTS.JAIL_INDEX,
          });
          endTurn();
          return;
        }
        case 'minor_quake': {
          const targetTile = findQuakeTargetTile(player.id, playersRef.current, propertiesRef.current);
          if (targetTile === null) {
            addLog(t.logQuakeNone, 'neutral', player.color);
            scheduleOnlineSync('chaos', player.id, { cardId: card.id });
          } else {
            const targetProp = propertiesRef.current[targetTile];
            const owner = playersRef.current[targetProp.ownerId!];
            const nextLevel = Math.max(0, targetProp.level - 1) as 0 | 1 | 2 | 3;
            const nextProps = {
              ...propertiesRef.current,
              [targetTile]: { ownerId: targetProp.ownerId, level: nextLevel },
            };
            propertiesRef.current = nextProps;
            setProperties(nextProps);
            emitParticle('quake', targetTile);
            triggerShake('heavy');
            soundEngine.playQuake();
            addLog(
              t.logQuake(getTileName(targetTile, language).name, owner?.name ?? ''),
              'bad',
              player.color
            );
            scheduleOnlineSync('chaos', player.id, {
              cardId: card.id,
              particleKind: 'bomb',
              particleTileIndex: targetTile,
            });
          }
          endTurn();
          return;
        }
        case 'share_wealth': {
          const opps = playersRef.current.filter((p) => !p.bankrupt && p.id !== player.id);
          addLog(
            t.logShareWealth(player.name, formatMoney(PART1B_CONSTANTS.SHARE_WEALTH_AMOUNT)),
            'gold',
            player.color
          );
          soundEngine.playBonus();
          scheduleOnlineSync('chaos', player.id, { cardId: card.id });
          enqueueDebtsAndProcess(
            opps.map((opp) => ({
              debtorId: opp.id,
              amount: PART1B_CONSTANTS.SHARE_WEALTH_AMOUNT,
              creditorId: player.id,
              tileIndex: opp.position,
              reason: 'share' as const,
            }))
          );
          return;
        }
        case 'fake_deed':
        case 'free_upgrade': {
          // Compensation when no eligible target exists
          applyCashDelta(player.id, PART1B_CONSTANTS.COMPENSATION_AMOUNT, player.position);
          soundEngine.playBonus();
          addLog(t.chaosCompensation, 'good', player.color);
          scheduleOnlineSync('chaos', player.id, { cardId: card.id });
          endTurn();
          return;
        }
        default: {
          scheduleOnlineSync('chaos', player.id, { cardId: card.id });
          endTurn();
        }
      }
    },
    [
      addLog,
      animatePawnSteps,
      applyCashDelta,
      emitParticle,
      endTurn,
      enqueueDebtsAndProcess,
      flashTile,
      getTileName,
      language,
      maybeTriggerBotSocial,
      scheduleOnlineSync,
      setSyncedDecision,
      t,
      triggerShake,
    ]
  );

  const handleChaosSwapPosition = useCallback(
    (targetPlayerId: number) => {
      const player = playersRef.current[currentIdxRef.current];
      const target = playersRef.current[targetPlayerId];
      if (!player || !target) return;
      const posA = player.position;
      const posB = target.position;
      setPlayers((prev) => {
        const next = prev.map((p) => {
          if (p.id === player.id) return { ...p, position: posB };
          if (p.id === target.id) return { ...p, position: posA };
          return p;
        });
        playersRef.current = next;
        return next;
      });
      flashTile(posA);
      flashTile(posB);
      soundEngine.playBonus();
      addLog(t.logSwapPos(player.name, target.name), 'gold', player.color);
      scheduleOnlineSync('chaos', player.id, { cardId: 'swap_position' });
      endTurn();
    },
    [addLog, endTurn, flashTile, scheduleOnlineSync, t]
  );

  const handleChaosFakeDeed = useCallback(
    (ownTileIdx: number, oppTileIdx: number) => {
      const player = playersRef.current[currentIdxRef.current];
      const ownProp = propertiesRef.current[ownTileIdx];
      const oppProp = propertiesRef.current[oppTileIdx];
      if (!player || !ownProp || !oppProp || oppProp.ownerId === null) return;
      const oppPlayer = playersRef.current[oppProp.ownerId];
      const nextProps = {
        ...propertiesRef.current,
        [ownTileIdx]: { ownerId: oppProp.ownerId, level: ownProp.level },
        [oppTileIdx]: { ownerId: player.id, level: oppProp.level },
      };
      propertiesRef.current = nextProps;
      setProperties(nextProps);

      soundEngine.playTakeover();
      emitParticle('takeover', oppTileIdx);
      triggerShake('micro');
      addLog(
        t.logFakeDeed(
          player.name,
          getTileName(ownTileIdx, language).name,
          oppPlayer?.name ?? '',
          getTileName(oppTileIdx, language).name
        ),
        'gold',
        player.color
      );

      scheduleOnlineSync('chaos', player.id, {
        cardId: 'fake_deed',
        particleKind: 'takeover',
        particleTileIndex: oppTileIdx,
      });
      if (verifyVictoryNow()) return;
      endTurn();
    },
    [addLog, emitParticle, endTurn, getTileName, language, scheduleOnlineSync, t, triggerShake, verifyVictoryNow]
  );

  const handleChaosFreeUpgrade = useCallback(
    (tileIdx: number) => {
      const player = playersRef.current[currentIdxRef.current];
      const prop = propertiesRef.current[tileIdx];
      if (!player || !prop || prop.level >= 3) return;
      const nextLevel = (prop.level + 1) as 1 | 2 | 3;
      const nextProps = {
        ...propertiesRef.current,
        [tileIdx]: { ownerId: player.id, level: nextLevel },
      };
      propertiesRef.current = nextProps;
      setProperties(nextProps);
      emitParticle('upgrade', tileIdx, '#facc15');
      soundEngine.playUpgrade();
      flashTile(tileIdx);
      const lvMeta = getBuildingLabel(nextLevel, language);
      addLog(
        t.logFreeUpgrade(
          player.name,
          getTileName(tileIdx, language).name,
          lvMeta.label
        ),
        'gold',
        player.color
      );
      scheduleOnlineSync('chaos', player.id, {
        cardId: 'free_upgrade',
        tileIndex: tileIdx,
        particleKind: 'buy',
        particleTileIndex: tileIdx,
      });
      endTurn();
    },
    [addLog, emitParticle, endTurn, flashTile, getBuildingLabel, getTileName, language, scheduleOnlineSync, t]
  );

  const handleChaosStartBombSelect = useCallback(() => {
    setSyncedDecision(null);
    setSelectBoardMode('bomb');
    soundEngine.playTap();
  }, [setSyncedDecision]);

  const handleJailPay = useCallback(() => {
    const player = playersRef.current[currentIdxRef.current];
    if (!player || player.cash < GAME_CONSTANTS.JAIL_FINE) return;
    applyCashDelta(player.id, -GAME_CONSTANTS.JAIL_FINE, GAME_CONSTANTS.JAIL_INDEX);
    setPlayers((prev) => {
      const next = prev.map((p) => (p.id === player.id ? { ...p, jailTurns: 0 } : p));
      playersRef.current = next;
      return next;
    });
    soundEngine.playTap();
    addLog(t.logJailPay(player.name), 'neutral', player.color);
    setSyncedDecision(null);
    scheduleOnlineSync('jail', player.id, { tileIndex: GAME_CONSTANTS.JAIL_INDEX });
  }, [addLog, applyCashDelta, scheduleOnlineSync, setSyncedDecision, t]);

  const handleSelectFestivalTile = useCallback(
    (tileIndex: number) => {
      const player = playersRef.current[currentIdxRef.current];
      const prop = propertiesRef.current[tileIndex];
      if (!player || !prop || prop.ownerId !== player.id) return;
      festivalRef.current = tileIndex;
      setFestivalTileIndex(tileIndex);
      soundEngine.playUpgrade();
      emitParticle('buy', tileIndex, '#facc15');
      flashTile(tileIndex);
      addLog(t.logFestival(player.name, getTileName(tileIndex, language).name), 'gold', player.color);
      scheduleOnlineSync('festival', player.id, {
        tileIndex,
        particleKind: 'buy',
        particleTileIndex: tileIndex,
      });
      endTurn();
    },
    [addLog, emitParticle, endTurn, flashTile, getTileName, language, scheduleOnlineSync, t]
  );

  const handleStartFlightSelect = useCallback(() => {
    setSyncedDecision(null);
    setSelectBoardMode('flight');
    soundEngine.playTap();
  }, [setSyncedDecision]);

  const handleBoardTileClick = useCallback(
    (tileIndex: number) => {
      const player = playersRef.current[currentIdxRef.current];

      if (selectBoardMode === 'bomb' && player) {
        if (tileIndex === player.position) return;
        const nextBombs: Record<number, TimeBombState> = {
          ...bombsRef.current,
          [tileIndex]: {
            tileIndex,
            plantedBy: player.id,
            turnsLeft: PART1B_CONSTANTS.BOMB_LIFETIME_TURNS + 1, // ticks once right after plant
          },
        };
        bombsRef.current = nextBombs;
        setBombs(nextBombs);
        soundEngine.playTakeover();
        flashTile(tileIndex);
        addLog(
          t.logBombPlanted(player.name, getTileName(tileIndex, language).name),
          'bad',
          player.color
        );
        setSelectBoardMode('none');
        scheduleOnlineSync('bomb', player.id, { tileIndex });
        endTurn();
        return;
      }

      if (selectBoardMode === 'festival' && player) {
        const prop = propertiesRef.current[tileIndex];
        if (prop && prop.ownerId === player.id) {
          handleSelectFestivalTile(tileIndex);
          return;
        }
      }

      if (selectBoardMode === 'flight' && player) {
        if (tileIndex === GAME_CONSTANTS.FLIGHT_INDEX) return;
        const cost = GAME_CONSTANTS.FLIGHT_COST;
        if (player.cash < cost) {
          setSelectBoardMode('none');
          endTurn();
          return;
        }
        const fromTile = player.position;
        applyCashDelta(player.id, -cost, tileIndex);
        setPlayers((prev) => {
          const next = prev.map((p) => (p.id === player.id ? { ...p, position: tileIndex } : p));
          playersRef.current = next;
          return next;
        });
        soundEngine.playBonus();
        flashTile(tileIndex);
        addLog(t.logFlight(player.name, getTileName(tileIndex, language).name), 'info', player.color);
        setSelectBoardMode('none');

        if (tileIndex === 0) {
          const bonus = getStartBonus(true, false, globalEventRef.current);
          applyCashDelta(player.id, bonus, 0);
          addLog(t.logLandStart(player.name, `+${formatMoney(bonus)}`), 'gold', player.color);
          scheduleOnlineSync('flight', player.id, { fromTile, toTile: 0, tileIndex: 0 });
          endTurn();
          return;
        }
        rollContextRef.current = { dice: diceValuesRef.current, fromTile };
        resolveLanding(player.id, tileIndex, true);
        return;
      }

      soundEngine.playTap();
      setInspectedTileIndex(tileIndex);
    },
    [
      addLog,
      applyCashDelta,
      endTurn,
      flashTile,
      getTileName,
      handleSelectFestivalTile,
      language,
      resolveLanding,
      scheduleOnlineSync,
      selectBoardMode,
      t,
    ]
  );

  const handleSkipDecision = useCallback(() => {
    const player = playersRef.current[currentIdxRef.current];
    if (player && pendingDecision) {
      if (pendingDecision.kind === 'buy' || pendingDecision.kind === 'upgrade' || pendingDecision.kind === 'takeover') {
        addLog(
          t.logSkipped(player.name, getTileName(pendingDecision.tileIndex, language).name),
          'neutral',
          player.color
        );
      } else if (pendingDecision.kind === 'flight') {
        addLog(t.logSkipped(player.name, t.tileSpecialFlight), 'neutral', player.color);
      }
    }
    soundEngine.playTap();
    endTurn('skip');
  }, [addLog, endTurn, getTileName, language, pendingDecision, t]);

  const handleAcknowledge = useCallback(() => {
    soundEngine.playTap();
    if (verifyVictoryNow()) return;
    endTurn(pendingDecision?.kind === 'chaosCard' ? 'chaos_done' : 'end_turn');
  }, [endTurn, pendingDecision, verifyVictoryNow]);

  const currentPlayer = players[currentPlayerIndex];
  const isOnlineMatch = lastMatchMode === 'online' && activeRoom !== null;
  const isLocalHumanTurn =
    !isOnlineMatch || canControlCurrentTurn(players, currentPlayerIndex, authUser?.id);
  const isLocalBotDriver =
    isOnlineMatch &&
    canHostDriveBot(players, currentPlayerIndex, authUser?.id, activeRoom?.hostUserId);
  const isTurnLockedByOther = isOnlineMatch && !isLocalHumanTurn && !isLocalBotDriver;

  const isBotTurn =
    screen === 'playing' &&
    currentPlayer !== undefined &&
    !currentPlayer.bankrupt &&
    currentPlayer.isBot;

  const shouldDriveBot = isBotTurn && (!isOnlineMatch || isLocalBotDriver);

  const canRoll =
    screen === 'playing' &&
    turnPhase === 'WAIT_ROLL' &&
    !isBotTurn &&
    !isTurnLockedByOther &&
    !isRolling &&
    !isMoving &&
    pendingDecision === null &&
    activeDebt === null &&
    selectBoardMode === 'none' &&
    currentPlayer !== undefined &&
    !currentPlayer.bankrupt &&
    currentPlayer.jailTurns === 0;

  // Store latest handlers in refs for clean anti-freeze Bot AI execution
  const botActionsRef = useRef({
    performDiceRoll,
    handleBuyProperty,
    handleUpgradeProperty,
    handleSkipDecision,
    handleJailPay,
    handleSelectFestivalTile,
    handleUseShield,
    handlePayRentInstead,
    handleTakeover,
    handleExecuteChaosCard,
    handleChaosSwapPosition,
    handleChaosFakeDeed,
    handleChaosFreeUpgrade,
    handleAcknowledge,
    handleBoardTileClick,
    handleSellAssetForDebt,
    handleConfirmDebtPayment,
    handleSurrenderDebt,
  });
  useEffect(() => {
    botActionsRef.current = {
      performDiceRoll,
      handleBuyProperty,
      handleUpgradeProperty,
      handleSkipDecision,
      handleJailPay,
      handleSelectFestivalTile,
      handleUseShield,
      handlePayRentInstead,
      handleTakeover,
      handleExecuteChaosCard,
      handleChaosSwapPosition,
      handleChaosFakeDeed,
      handleChaosFreeUpgrade,
      handleAcknowledge,
      handleBoardTileClick,
      handleSellAssetForDebt,
      handleConfirmDebtPayment,
      handleSurrenderDebt,
    };
  });

  // Tactical Anti-Freeze Bot AI Driver
  useEffect(() => {
    clearBotTimer();
    if (screen !== 'playing') return;

    // 1. Handle Bot Emergency Asset Sale (even if triggered by another player's Sabotage/Share card!)
    if (activeDebt) {
      const debtor = playersRef.current[activeDebt.debtorId];
      if (!debtor || !debtor.isBot || debtor.bankrupt) return;
      if (isOnlineMatch && !isLocalBotDriver) return;

      botTimerRef.current = window.setTimeout(() => {
        const freshDebtor = playersRef.current[activeDebt.debtorId];
        if (!freshDebtor || freshDebtor.bankrupt) return;
        if (freshDebtor.cash >= activeDebt.amount) {
          botActionsRef.current.handleConfirmDebtPayment();
          return;
        }
        const sellTile = chooseBotEmergencySellTile(freshDebtor, propertiesRef.current);
        if (sellTile !== null) {
          botActionsRef.current.handleSellAssetForDebt(sellTile);
        } else {
          botActionsRef.current.handleSurrenderDebt();
        }
      }, BOT_THINK_DELAY_MS);
      return clearBotTimer;
    }

    // 2. Normal turn actions when active player is a Bot
    if (!shouldDriveBot || isRolling || isMoving || !currentPlayer) return;
    if (turnPhase === 'ROLLING' || turnPhase === 'MOVING' || turnPhase === 'NEXT_TURN') return;

    const bot = currentPlayer;
    botTimerRef.current = window.setTimeout(() => {
      if (isRolling || isMoving) return;
      if (currentIdxRef.current !== bot.id) return;
      if (
        turnPhaseRef.current === 'ROLLING' ||
        turnPhaseRef.current === 'MOVING' ||
        turnPhaseRef.current === 'NEXT_TURN'
      ) {
        return;
      }

      // Board-selection mode safety net (never stall!)
      if (selectBoardMode === 'festival') {
        const pick = chooseBotFestivalTile(bot, propertiesRef.current);
        if (pick !== null) {
          botActionsRef.current.handleSelectFestivalTile(pick);
        } else {
          botActionsRef.current.handleSkipDecision();
        }
        return;
      }
      if (selectBoardMode === 'flight') {
        const dest = chooseBotFlightTile(
          bot,
          propertiesRef.current,
          globalEventRef.current,
          bombsRef.current
        );
        if (dest !== null) {
          botActionsRef.current.handleBoardTileClick(dest);
        } else {
          setSelectBoardMode('none');
          endTurn();
        }
        return;
      }
      if (selectBoardMode === 'bomb') {
        const target = chooseBotBombTile(
          bot,
          playersRef.current,
          propertiesRef.current,
          bombsRef.current
        );
        if (target !== null) {
          botActionsRef.current.handleBoardTileClick(target);
        } else {
          setSelectBoardMode('none');
          endTurn();
        }
        return;
      }

      // Pending decision resolution
      if (pendingDecision) {
        switch (pendingDecision.kind) {
          case 'jail': {
            const act = decideBotJailAction(bot, roundRef.current, maxRoundsRef.current);
            if (act === 'pay') {
              botActionsRef.current.handleJailPay();
            } else {
              void botActionsRef.current.performDiceRoll(true);
            }
            return;
          }
          case 'buy': {
            if (
              decideBotBuy(
                bot,
                pendingDecision.tileIndex,
                propertiesRef.current,
                globalEventRef.current
              )
            ) {
              botActionsRef.current.handleBuyProperty();
            } else {
              botActionsRef.current.handleSkipDecision();
            }
            return;
          }
          case 'upgrade': {
            if (
              decideBotUpgrade(
                bot,
                pendingDecision.tileIndex,
                propertiesRef.current,
                globalEventRef.current
              )
            ) {
              botActionsRef.current.handleUpgradeProperty();
            } else {
              botActionsRef.current.handleSkipDecision();
            }
            return;
          }
          case 'takeover': {
            if (
              decideBotTakeover(bot, pendingDecision.tileIndex, propertiesRef.current)
            ) {
              botActionsRef.current.handleTakeover();
            } else {
              botActionsRef.current.handleSkipDecision();
            }
            return;
          }
          case 'shield': {
            if (decideBotUseShield(bot, pendingDecision.rent)) {
              botActionsRef.current.handleUseShield();
            } else {
              botActionsRef.current.handlePayRentInstead();
            }
            return;
          }
          case 'festival': {
            const pick = chooseBotFestivalTile(bot, propertiesRef.current);
            if (pick !== null) {
              botActionsRef.current.handleSelectFestivalTile(pick);
            } else {
              botActionsRef.current.handleSkipDecision();
            }
            return;
          }
          case 'flight': {
            const dest = chooseBotFlightTile(
              bot,
              propertiesRef.current,
              globalEventRef.current,
              bombsRef.current
            );
            if (dest !== null && dest !== GAME_CONSTANTS.FLIGHT_INDEX && bot.cash >= GAME_CONSTANTS.FLIGHT_COST) {
              setSyncedDecision(null);
              applyCashDelta(bot.id, -GAME_CONSTANTS.FLIGHT_COST, dest);
              setPlayers((prev) => {
                const next = prev.map((p) => (p.id === bot.id ? { ...p, position: dest } : p));
                playersRef.current = next;
                return next;
              });
              soundEngine.playBonus();
              flashTile(dest);
              addLog(t.logFlight(bot.name, getTileName(dest, language).name), 'info', bot.color);
              if (dest === 0) {
                const bonus = getStartBonus(true, false, globalEventRef.current);
                applyCashDelta(bot.id, bonus, 0);
                addLog(t.logLandStart(bot.name, `+${formatMoney(bonus)}`), 'gold', bot.color);
                scheduleOnlineSync('flight', bot.id, { fromTile: bot.position, toTile: 0, tileIndex: 0 });
                endTurn();
              } else {
                rollContextRef.current = { dice: diceValuesRef.current, fromTile: bot.position };
                resolveLanding(bot.id, dest, true);
              }
            } else {
              botActionsRef.current.handleSkipDecision();
            }
            return;
          }
          case 'chaosCard': {
            const plan = planBotChaosResolution(
              pendingDecision.card,
              bot,
              playersRef.current,
              propertiesRef.current,
              bombsRef.current
            );
            if (plan.action === 'swap') {
              botActionsRef.current.handleChaosSwapPosition(plan.targetPlayerId);
            } else if (plan.action === 'fake_deed') {
              botActionsRef.current.handleChaosFakeDeed(plan.ownTileIdx, plan.oppTileIdx);
            } else if (plan.action === 'free_upgrade') {
              botActionsRef.current.handleChaosFreeUpgrade(plan.tileIdx);
            } else if (plan.action === 'time_bomb') {
              const targetIdx = plan.tileIndex;
              const nextBombs: Record<number, TimeBombState> = {
                ...bombsRef.current,
                [targetIdx]: {
                  tileIndex: targetIdx,
                  plantedBy: bot.id,
                  turnsLeft: PART1B_CONSTANTS.BOMB_LIFETIME_TURNS + 1,
                },
              };
              bombsRef.current = nextBombs;
              setBombs(nextBombs);
              soundEngine.playTakeover();
              flashTile(targetIdx);
              addLog(
                t.logBombPlanted(bot.name, getTileName(targetIdx, language).name),
                'bad',
                bot.color
              );
              setSyncedDecision(null);
              scheduleOnlineSync('bomb', bot.id, { tileIndex: targetIdx });
              endTurn();
            } else {
              botActionsRef.current.handleExecuteChaosCard(pendingDecision.card);
            }
            return;
          }
          case 'maxLevel':
          case 'tax':
          case 'bombHit': {
            botActionsRef.current.handleAcknowledge();
            return;
          }
        }
      }

      // Default: Roll dice!
      if (bot.jailTurns === 0) {
        void botActionsRef.current.performDiceRoll(false);
      } else {
        void botActionsRef.current.performDiceRoll(true);
      }
    }, pendingDecision?.kind === 'chaosCard' ? 980 : BOT_THINK_DELAY_MS);

    return clearBotTimer;
  }, [
    activeDebt,
    addLog,
    applyCashDelta,
    clearBotTimer,
    currentPlayer,
    endTurn,
    flashTile,
    getTileName,
    isLocalBotDriver,
    isOnlineMatch,
    language,
    shouldDriveBot,
    isMoving,
    isRolling,
    pendingDecision,
    resolveLanding,
    scheduleOnlineSync,
    screen,
    selectBoardMode,
    setSyncedDecision,
    turnPhase,
    t,
  ]);

  const selectableTiles = useMemo<Set<number> | null>(() => {
    if (isBotTurn || isTurnLockedByOther) return null;
    if (selectBoardMode === 'flight') {
      const set = new Set<number>();
      for (const tile of BOARD_TILES) {
        if (tile.index !== GAME_CONSTANTS.FLIGHT_INDEX) set.add(tile.index);
      }
      return set;
    }
    if (selectBoardMode === 'bomb' && currentPlayer) {
      const set = new Set<number>();
      for (const tile of BOARD_TILES) {
        if (tile.index !== currentPlayer.position) set.add(tile.index);
      }
      return set;
    }
    if (selectBoardMode === 'festival' && currentPlayer) {
      return new Set(getOwnedPropertyIndices(currentPlayer.id, properties));
    }
    return null;
  }, [currentPlayer, isBotTurn, isTurnLockedByOther, properties, selectBoardMode]);

  const rankings = useMemo(() => computeRankings(players, properties), [players, properties]);
  const localHumanPlayer = useMemo(() => {
    if (lastMatchMode === 'online' && authUser) {
      const onlineSelf = players.find((p) => p.userId === authUser.id);
      if (onlineSelf) return onlineSelf;
    }
    if (currentPlayer && !currentPlayer.isBot && !currentPlayer.bankrupt) return currentPlayer;
    return players.find((p) => !p.isBot && !p.bankrupt) ?? players[0] ?? null;
  }, [authUser, currentPlayer, lastMatchMode, players]);
  const localHumanId = localHumanPlayer?.id ?? 0;
  const socialPopoverTarget =
    socialPopoverPlayerId !== null ? players[socialPopoverPlayerId] ?? null : null;

  useEffect(() => {
    if (doubleBanner === 'none') return;
    const id = window.setTimeout(() => setDoubleBanner('none'), 1750);
    return () => window.clearTimeout(id);
  }, [doubleBanner, rollId]);

  // =================== PART 3B: ONLINE MULTIPLAYER SYNC & LOBBY ===================
  const resetArenaFromOnlineState = useCallback(
    (room: OnlineRoom, socialItems: OnlineSocialItem[]) => {
      clearBotTimer();
      clearSocialTimers();
      runIdRef.current += 1;
      recordedMatchRef.current = false;
      const st = room.state ?? buildInitialOnlineState(room.slots, room.maxRounds, room.chaosMode);

      lastMatchModeRef.current = 'online';
      setLastMatchMode('online');
      playersRef.current = st.players;
      propertiesRef.current = st.properties;
      festivalRef.current = st.festivalTileIndex;
      bombsRef.current = st.bombs;
      globalEventRef.current = st.globalEvent;
      roundRef.current = st.roundNumber;
      maxRoundsRef.current = st.maxRounds;
      chaosModeRef.current = st.chaosMode;
      currentIdxRef.current = st.currentTurn;
      consecutiveDoublesRef.current = st.consecutiveDoubles;
      extraTurnGrantedRef.current = false;
      diceValuesRef.current = st.diceValues;
      turnStartedAtRef.current = st.turnStartedAt || Date.now();
      winnerIdRef.current = st.winnerId;
      winReasonRef.current = st.winReason ?? 'round_limit';
      pendingDecisionRef.current = (st.pendingDecision as PendingDecision | null) ?? null;
      lastSyncedVersionRef.current = room.stateVersion;
      if (st.lastAction?.actionId) seenActionIdsRef.current.add(st.lastAction.actionId);
      lastRollActionIdRef.current =
        st.lastAction?.type === 'roll' ? st.lastAction.actionId : null;
      clearRemoteRollTimer();

      setPlayers(st.players);
      setProperties(st.properties);
      setCurrentPlayerIndex(st.currentTurn);
      setRound(st.roundNumber);
      setMaxRounds(st.maxRounds);
      setChaosMode(st.chaosMode);
      setFestivalTileIndex(st.festivalTileIndex);
      setBombs(st.bombs);
      setGlobalEvent(st.globalEvent);
      setEventBanner(null);
      setEventPopoverOpen(false);
      setWinReason(st.winReason ?? 'round_limit');
      setDiceValues(st.diceValues);
      setRollId(0);
      setIsRolling(false);
      setIsMoving(false);
      setSyncedTurnPhase('WAIT_ROLL');
      setDoubleBanner('none');
      setHighlightTileIndex(null);
      setFloatingEvents([]);
      setParticleBursts([]);
      setShakeMode('none');
      setSyncedDecision((st.pendingDecision as PendingDecision | null) ?? null);
      setActiveDebt(null);
      debtQueueRef.current = [];
      setSelectBoardMode('none');
      setInspectedTileIndex(null);
      setConfirmExitOpen(false);
      setTurnStartedAt(st.turnStartedAt || Date.now());
      setTurnRemainingSec(computeTurnRemainingSec(st.turnStartedAt || Date.now()));
      setLogs(
        st.logSummary.length > 0
          ? st.logSummary.map((l) => ({
              id: logIdRef.current++,
              message: l.text,
              tone: l.tone === 'special' ? 'gold' : l.tone,
            }))
          : [{ id: logIdRef.current++, message: t.logStartGame, tone: 'gold' }]
      );

      // Carry over waiting room chat into the game arena
      const carriedMsgs: ChatMessage[] = [];
      for (const item of socialItems) {
        seenSocialIdsRef.current.add(item.id);
        if (item.kind === 'text' || item.kind === 'quick' || item.kind === 'emote' || item.kind === 'voice') {
          const em =
            item.kind === 'emote'
              ? SOUND_EMOTES.find((e) => e.id === item.content)?.emoji ?? item.content
              : item.content;
          carriedMsgs.push({
            id: item.id,
            senderId: item.senderSlotId,
            senderName: item.senderName,
            senderAvatar: item.senderAvatar,
            senderColor: item.senderColor,
            type: item.kind,
            content: em,
            audioData: item.audioData,
            durationMs: item.durationMs,
            createdAt: item.createdAt,
          });
        }
      }
      setMessages(carriedMsgs.slice(-60));
      setThrowEvents([]);
      setUnreadCount(0);
      setMobileChatOpen(false);
      setEmoteTrayOpen(false);
      setSocialPopoverPlayerId(null);
      setSpeechBubbles({});
      setHitPlayerId(null);
      setCooldownNotice(false);
      setManualVoicePill(null);
      setTradeBuilderTargetId(null);
      setIncomingTrade(null);
      setTradesUsedThisTurn(0);
      setSocialToast(null);
      soundEngine.playTap();
      setScreen(room.status === 'finished' ? 'gameover' : 'playing');
    },
    [clearBotTimer, clearRemoteRollTimer, clearSocialTimers, setSyncedDecision, setSyncedTurnPhase, t.logStartGame]
  );

  const ingestRemoteSocial = useCallback(
    (socialItems: OnlineSocialItem[]) => {
      for (const item of socialItems) {
        if (seenSocialIdsRef.current.has(item.id)) continue;
        seenSocialIdsRef.current.add(item.id);
        const myUserId = authUserRef.current?.id;
        if (myUserId && item.senderUserId === myUserId) continue;

        const senderPlayer: PlayerState =
          playersRef.current[item.senderSlotId] ??
          ({
            id: item.senderSlotId,
            name: item.senderName,
            avatar: item.senderAvatar,
            color: item.senderColor,
            lightColor: item.senderColor,
            cash: 1500,
            position: 0,
            jailTurns: 0,
            bankrupt: false,
            shields: 0,
            isBot: false,
            stats: {
              rentCollected: 0,
              takeoversDone: 0,
              landmarksBuilt: 0,
              chaosCount: 0,
              timesJailed: 0,
              peakCash: 1500,
            },
          } as PlayerState);

        if (item.kind === 'throw' && item.targetSlotId !== undefined) {
          handleThrowItem(
            item.senderSlotId,
            item.targetSlotId,
            (item.content as ThrowableItemType) || 'tomato',
            true
          );
        } else if (item.kind === 'emote') {
          const emoteId = item.content as SoundEmoteId;
          const em = SOUND_EMOTES.find((e) => e.id === emoteId);
          soundEngine.playEmoteSound(emoteId);
          addSocialMessage(senderPlayer, 'emote', em?.emoji ?? item.content, true);
        } else if (item.kind === 'voice' && item.audioData) {
          const msg: ChatMessage = {
            id: item.id,
            senderId: item.senderSlotId,
            senderName: item.senderName,
            senderAvatar: item.senderAvatar,
            senderColor: item.senderColor,
            type: 'voice',
            content: t.voiceMessageLabel,
            audioData: item.audioData,
            durationMs: item.durationMs,
            createdAt: item.createdAt,
          };
          setMessages((prev) => [...prev.slice(-79), msg]);
          soundEngine.playVoiceBeep();
          if (
            screenRef.current === 'playing' &&
            autoPlayVoiceRef.current &&
            !chatMutedRef.current &&
            !mutedPlayersRef.current.has(item.senderSlotId)
          ) {
            playVoiceMessage(msg, true);
          } else if (screenRef.current === 'playing') {
            const voiceItem = toVoiceItem(msg);
            if (voiceItem) {
              setManualVoicePill(voiceItem);
              if (voicePillTimerRef.current !== null) window.clearTimeout(voicePillTimerRef.current);
              voicePillTimerRef.current = window.setTimeout(() => {
                setManualVoicePill((cur) => (cur?.id === voiceItem.id ? null : cur));
                voicePillTimerRef.current = null;
              }, VOICE_CONSTANTS.FALLBACK_PILL_MS);
            }
          }
        } else if (item.kind === 'quick' || item.kind === 'text') {
          addSocialMessage(senderPlayer, item.kind, item.content, item.kind === 'quick');
        }
      }
    },
    [addSocialMessage, handleThrowItem, playVoiceMessage, t.voiceMessageLabel, toVoiceItem]
  );

  const applyRemoteRoom = useCallback(
    (room: OnlineRoom, socialItems: OnlineSocialItem[]) => {
      activeRoomRef.current = room;
      setActiveRoom(room);
      setRoomSocialItems(socialItems);

      if (room.status === 'waiting') {
        seenSocialIdsRef.current.clear();
        for (const s of socialItems) seenSocialIdsRef.current.add(s.id);
        return;
      }

      if (
        (room.status === 'playing' || room.status === 'finished') &&
        (screenRef.current === 'waiting' || screenRef.current === 'lobby')
      ) {
        resetArenaFromOnlineState(room, socialItems);
        return;
      }

      ingestRemoteSocial(socialItems);

      const st = room.state;
      if (!st) return;

      if (room.stateVersion > lastSyncedVersionRef.current) {
        lastSyncedVersionRef.current = room.stateVersion;

        if (shouldReplayAction(st.lastAction, seenActionIdsRef.current) && st.lastAction) {
          const act = st.lastAction;
          const isNewRoll = shouldReplayDiceRoll(
            act,
            lastRollActionIdRef.current,
            seenActionIdsRef.current
          );
          seenActionIdsRef.current.add(act.actionId);

          if (act.type === 'rematch') {
            resetArenaFromOnlineState(room, socialItems);
            return;
          }

          // Strict anti-replay: ONLY spin remote dice on a brand new 'roll' action
          if (isNewRoll && act.dice) {
            lastRollActionIdRef.current = act.actionId;
            clearRemoteRollTimer();
            setDiceValues(act.dice);
            setIsRolling(true);
            setRollId((r) => r + 1);
            soundEngine.playDiceRoll();
            remoteRollTimerRef.current = window.setTimeout(() => {
              remoteRollTimerRef.current = null;
              setIsRolling(false);
            }, 760);
          } else if (act.type !== 'roll') {
            // Non-roll action (OK, buy, upgrade, skip, chaos_done, end_turn): keep dice static
            clearRemoteRollTimer();
            setIsRolling(false);
          }
          if (act.toTile !== undefined) {
            flashTile(act.toTile);
            soundEngine.playHop(0);
          }
          if (act.floatingDeltas) {
            for (const d of act.floatingDeltas) {
              pushFloatingMoney(d.playerId, d.delta, act.tileIndex ?? act.toTile);
            }
          }
          if (act.particleKind) {
            emitParticle(
              act.particleKind,
              act.particleTileIndex ?? act.tileIndex ?? act.toTile
            );
            if (act.particleKind === 'takeover' || act.particleKind === 'bomb') {
              triggerShake('heavy');
              soundEngine.playTakeover();
            } else if (act.particleKind === 'landmark') {
              triggerShake('micro');
              soundEngine.playUpgrade();
            }
          }
          if (act.type === 'trade_accept') {
            if (act.amount === 1) {
              soundEngine.playTradeSuccess();
              showSocialToast(t.tradeAcceptedToast(playersRef.current[act.actorId]?.name ?? ''));
            } else {
              soundEngine.playTradeReject();
              showSocialToast(t.tradeRejectedToast(playersRef.current[act.actorId]?.name ?? ''));
            }
          }
        }

        playersRef.current = st.players;
        propertiesRef.current = st.properties;
        festivalRef.current = st.festivalTileIndex;
        bombsRef.current = st.bombs;
        globalEventRef.current = st.globalEvent;
        roundRef.current = st.roundNumber;
        maxRoundsRef.current = st.maxRounds;
        chaosModeRef.current = st.chaosMode;
        currentIdxRef.current = st.currentTurn;
        consecutiveDoublesRef.current = st.consecutiveDoubles;
        diceValuesRef.current = st.diceValues;
        turnStartedAtRef.current = st.turnStartedAt;
        winnerIdRef.current = st.winnerId;
        winReasonRef.current = st.winReason ?? 'round_limit';
        pendingDecisionRef.current = (st.pendingDecision as PendingDecision | null) ?? null;

        setPlayers(st.players);
        setProperties(st.properties);
        setFestivalTileIndex(st.festivalTileIndex);
        setBombs(st.bombs);
        setGlobalEvent(st.globalEvent);
        setRound(st.roundNumber);
        setMaxRounds(st.maxRounds);
        setChaosMode(st.chaosMode);
        setCurrentPlayerIndex(st.currentTurn);
        setDiceValues(st.diceValues);
        setTurnStartedAt(st.turnStartedAt);
        setTurnRemainingSec(computeTurnRemainingSec(st.turnStartedAt));
        setSyncedDecision((st.pendingDecision as PendingDecision | null) ?? null);
        if (st.logSummary.length > 0) {
          setLogs(
            st.logSummary.map((l) => ({
              id: logIdRef.current++,
              message: l.text,
              tone: l.tone === 'special' ? 'gold' : l.tone,
            }))
          );
        }

        const mySlotId = getLocalPlayerSlotId(st.players, authUserRef.current?.id);
        if (st.pendingTrade && mySlotId !== null && st.pendingTrade.toPlayerId === mySlotId) {
          setIncomingTrade(st.pendingTrade);
        } else if (!st.pendingTrade) {
          setIncomingTrade(null);
        }
      }

      if (room.status === 'finished' && screenRef.current !== 'gameover') {
        clearBotTimer();
        setWinReason(st.winReason ?? 'round_limit');
        soundEngine.playWin();
        emitParticle('victory');
        setScreen('gameover');
        void refreshProfile();
      }
    },
    [
      clearBotTimer,
      emitParticle,
      flashTile,
      ingestRemoteSocial,
      pushFloatingMoney,
      refreshProfile,
      resetArenaFromOnlineState,
      setSyncedDecision,
      showSocialToast,
      t,
      triggerShake,
    ]
  );

  const ensureOnlineUser = useCallback(async () => {
    if (authUserRef.current) return authUserRef.current;
    const res = await playAsGuest();
    return res.user ?? null;
  }, [playAsGuest]);

  const mapFriendlyRoomError = useCallback(
    (status: number, raw?: string): string => {
      if (status === 404) return t.onlineErrNotFound;
      if (status === 409 && raw?.toLowerCase().includes('full')) return t.onlineErrFull;
      if (status === 409 && raw?.toLowerCase().includes('start')) return t.onlineErrStarted;
      if (status === 400) return t.onlineErrInvalidCode;
      return raw || t.onlineErrNotFound;
    },
    [t]
  );

  const handleRefreshOpenRooms = useCallback(async () => {
    setLoadingOpenRooms(true);
    const res = await roomService.listOpenRooms();
    setLoadingOpenRooms(false);
    if (res.ok && res.data) {
      setOpenRooms(res.data.rooms);
    }
  }, []);

  const handleOpenOnlineLobby = useCallback(async () => {
    setOnlineOpening(true);
    setRoomError(null);
    const ensured = await ensureOnlineUser();
    setOnlineOpening(false);
    if (!ensured) return;
    setActiveRoom(null);
    activeRoomRef.current = null;
    setRoomSocialItems([]);
    lastMatchModeRef.current = 'online';
    setLastMatchMode('online');
    setScreen('lobby');
    void handleRefreshOpenRooms();
  }, [ensureOnlineUser, handleRefreshOpenRooms]);

  const handleCreateRoom = useCallback(
    async (opts: {
      maxPlayers: number;
      maxRounds: number;
      chaosMode: ChaosDeckMode;
      visibility: RoomVisibility;
    }) => {
      setRoomBusy(true);
      setRoomError(null);
      const ensured = await ensureOnlineUser();
      if (!ensured) {
        setRoomBusy(false);
        return;
      }
      const res = await roomService.createRoom(ensured, opts);
      setRoomBusy(false);
      if (!res.ok || !res.data?.room) {
        setRoomError(mapFriendlyRoomError(res.status, res.error));
        return;
      }
      lastSyncedVersionRef.current = res.data.room.stateVersion;
      seenActionIdsRef.current.clear();
      seenSocialIdsRef.current.clear();
      setActiveRoom(res.data.room);
      activeRoomRef.current = res.data.room;
      setRoomSocialItems(res.data.socialItems);
      lastMatchModeRef.current = 'online';
      setLastMatchMode('online');
      setScreen('waiting');
    },
    [ensureOnlineUser, mapFriendlyRoomError]
  );

  const handleJoinRoom = useCallback(
    async (code: string) => {
      setRoomBusy(true);
      setRoomError(null);
      const ensured = await ensureOnlineUser();
      if (!ensured) {
        setRoomBusy(false);
        return;
      }
      const res = await roomService.joinRoom(ensured, code);
      setRoomBusy(false);
      if (!res.ok || !res.data?.room) {
        setRoomError(mapFriendlyRoomError(res.status, res.error));
        setScreen('lobby');
        void handleRefreshOpenRooms();
        return;
      }
      const joined = res.data.room;
      lastSyncedVersionRef.current = joined.stateVersion;
      seenActionIdsRef.current.clear();
      seenSocialIdsRef.current.clear();
      setActiveRoom(joined);
      activeRoomRef.current = joined;
      setRoomSocialItems(res.data.socialItems);
      lastMatchModeRef.current = 'online';
      setLastMatchMode('online');
      if (joined.status === 'playing' || joined.status === 'finished') {
        resetArenaFromOnlineState(joined, res.data.socialItems);
      } else {
        setScreen('waiting');
      }
    },
    [ensureOnlineUser, handleRefreshOpenRooms, mapFriendlyRoomError, resetArenaFromOnlineState]
  );

  const handleAddBotToRoom = useCallback(async () => {
    const room = activeRoomRef.current;
    if (!room) return;
    setRoomBusy(true);
    const res = await roomService.addBot(room.roomCode);
    setRoomBusy(false);
    if (res.ok && res.data?.room) {
      setActiveRoom(res.data.room);
      activeRoomRef.current = res.data.room;
    }
  }, []);

  const handleRemoveBotFromRoom = useCallback(async (botUserId: string) => {
    const room = activeRoomRef.current;
    if (!room) return;
    setRoomBusy(true);
    const res = await roomService.removeBot(room.roomCode, botUserId);
    setRoomBusy(false);
    if (res.ok && res.data?.room) {
      setActiveRoom(res.data.room);
      activeRoomRef.current = res.data.room;
    }
  }, []);

  const handleStartOnlineMatch = useCallback(async () => {
    const room = activeRoomRef.current;
    if (!room) return;
    setRoomBusy(true);
    setRoomError(null);
    const res = await roomService.startMatch(room.roomCode);
    setRoomBusy(false);
    if (!res.ok || !res.data?.room) {
      setRoomError(mapFriendlyRoomError(res.status, res.error));
      return;
    }
    resetArenaFromOnlineState(res.data.room, res.data.socialItems);
    setActiveRoom(res.data.room);
    activeRoomRef.current = res.data.room;
  }, [mapFriendlyRoomError, resetArenaFromOnlineState]);

  const handleLeaveOnlineRoom = useCallback(async () => {
    const room = activeRoomRef.current;
    const uid = authUserRef.current?.id;
    clearBotTimer();
    clearSocialTimers();
    runIdRef.current += 1;
    setActiveRoom(null);
    activeRoomRef.current = null;
    setRoomSocialItems([]);
    setIncomingTrade(null);
    setTradeBuilderTargetId(null);
    if (room && uid) {
      await roomService.leaveRoom(room.roomCode, uid);
    }
    setScreen('lobby');
    void handleRefreshOpenRooms();
  }, [clearBotTimer, clearSocialTimers, handleRefreshOpenRooms]);

  const handleCancelOnlineRoom = useCallback(async () => {
    const room = activeRoomRef.current;
    clearBotTimer();
    clearSocialTimers();
    runIdRef.current += 1;
    setActiveRoom(null);
    activeRoomRef.current = null;
    setRoomSocialItems([]);
    if (room) {
      await roomService.cancelRoom(room.roomCode);
    }
    setScreen('lobby');
    void handleRefreshOpenRooms();
  }, [clearBotTimer, clearSocialTimers, handleRefreshOpenRooms]);

  // Register Arena overlays into LIFO Back stack (Priority 1)
  useBackCloser(
    screen === 'playing' && eventPopoverOpen,
    () => setEventPopoverOpen(false),
    'arena-event-popover'
  );
  useBackCloser(
    screen === 'playing' && inspectedTileIndex !== null,
    () => setInspectedTileIndex(null),
    'arena-tile-popover'
  );
  useBackCloser(
    screen === 'playing' && socialPopoverPlayerId !== null,
    () => setSocialPopoverPlayerId(null),
    'arena-social-popover'
  );
  useBackCloser(
    screen === 'playing' && emoteTrayOpen,
    () => setEmoteTrayOpen(false),
    'arena-emote-tray'
  );
  useBackCloser(
    screen === 'playing' && mobileChatOpen,
    () => setMobileChatOpen(false),
    'arena-mobile-chat'
  );
  useBackCloser(
    screen === 'playing' && tradeBuilderTargetId !== null,
    () => setTradeBuilderTargetId(null),
    'arena-trade-builder'
  );
  useBackCloser(
    screen === 'playing' && Boolean(incomingTrade),
    handleRejectIncomingTrade,
    'arena-incoming-trade'
  );
  useBackCloser(
    screen === 'playing' && confirmExitOpen,
    () => setConfirmExitOpen(false),
    'arena-confirm-exit'
  );
  useBackCloser(
    screen === 'playing' && themeOpen,
    () => setThemeOpen(false),
    'arena-theme-modal'
  );

  // Centralized System Back & Swipe-Back Handler
  const handleSystemBack = useCallback(() => {
    const decision = resolveBackAction({
      hasOpenModal: hasOpenOverlay(),
      screen: screenRef.current,
      isNativeCapacitor: isCapacitorNative(),
      lastBackPressAt: lastExitBackAtRef.current,
      now: Date.now(),
    });

    switch (decision.action) {
      case 'close_modal': {
        closeTopOverlay();
        return;
      }
      case 'confirm_exit_match': {
        setConfirmExitOpen(true);
        return;
      }
      case 'leave_waiting_room': {
        const room = activeRoomRef.current;
        const uid = authUserRef.current?.id;
        if (room && uid && room.hostUserId === uid) {
          void handleCancelOnlineRoom();
        } else {
          void handleLeaveOnlineRoom();
        }
        return;
      }
      case 'return_to_menu': {
        const room = activeRoomRef.current;
        const uid = authUserRef.current?.id;
        if (room && uid) {
          void roomService.leaveRoom(room.roomCode, uid);
        }
        activeRoomRef.current = null;
        setActiveRoom(null);
        clearBotTimer();
        clearSocialTimers();
        runIdRef.current += 1;
        setRoomError(null);
        setMobileChatOpen(false);
        setEmoteTrayOpen(false);
        setSocialPopoverPlayerId(null);
        setManualVoicePill(null);
        setTradeBuilderTargetId(null);
        setIncomingTrade(null);
        setSocialToast(null);
        setConfirmExitOpen(false);
        setScreen('title');
        return;
      }
      case 'prompt_exit_again': {
        lastExitBackAtRef.current = decision.nextLastBackPressAt;
        showSocialToast(t.backPressAgainExit, 2000);
        return;
      }
      case 'exit_native_app': {
        exitCapacitorApp();
        return;
      }
      case 'noop':
      default:
        return;
    }
  }, [
    clearBotTimer,
    clearSocialTimers,
    closeTopOverlay,
    handleCancelOnlineRoom,
    handleLeaveOnlineRoom,
    hasOpenOverlay,
    showSocialToast,
    t.backPressAgainExit,
  ]);

  useEffect(() => {
    handleSystemBackRef.current = handleSystemBack;
  }, [handleSystemBack]);

  // Arm browser history guard whenever user is off root Main Menu or has an open overlay
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const needsGuard = screen !== 'title' || overlayCount > 0;
    if (!needsGuard) return;
    const currentState = window.history.state as { kpNavGuard?: boolean } | null;
    if (!currentState?.kpNavGuard) {
      window.history.pushState({ kpNavGuard: true }, '');
    }
  }, [screen, overlayCount]);

  // Listen to browser popstate (mobile swipe/back) & optional Capacitor native hardware backButton
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onPopState = () => {
      handleSystemBackRef.current();
    };
    window.addEventListener('popstate', onPopState);
    const removeCapacitor = attachCapacitorBackListener(() => {
      handleSystemBackRef.current();
    });
    return () => {
      window.removeEventListener('popstate', onPopState);
      removeCapacitor();
    };
  }, []);

  const handleOnlineRematch = useCallback(async () => {
    const room = activeRoomRef.current;
    if (!room) return;
    setRoomBusy(true);
    const res = await roomService.rematch(room.roomCode);
    setRoomBusy(false);
    if (res.ok && res.data?.room) {
      setActiveRoom(res.data.room);
      activeRoomRef.current = res.data.room;
      resetArenaFromOnlineState(res.data.room, res.data.socialItems);
    }
  }, [resetArenaFromOnlineState]);

  const handleSendWaitingChat = useCallback(
    async (kind: 'text' | 'quick', content: string) => {
      const room = activeRoomRef.current;
      const u = authUserRef.current;
      if (!room || !u) return;
      const slotIdx = Math.max(0, room.slots.findIndex((s) => s.userId === u.id));
      const preset = PLAYER_PRESETS[slotIdx] ?? PLAYER_PRESETS[0];
      const avatar = PLAYER_AVATARS.find((a) => a.id === u.avatar_id)?.emoji ?? '👑';
      const res = await roomService.sendSocial(room.roomCode, {
        senderUserId: u.id,
        senderSlotId: slotIdx,
        senderName: u.display_name,
        senderAvatar: avatar,
        senderColor: preset.color,
        kind,
        content,
      });
      if (res.ok && res.data?.socialItems) {
        setRoomSocialItems(res.data.socialItems);
      }
      soundEngine.playTap();
    },
    []
  );

  const handleSendWaitingVoice = useCallback(
    async (payload: { audioData: string; durationMs: number }) => {
      const room = activeRoomRef.current;
      const u = authUserRef.current;
      if (!room || !u) return;
      const slotIdx = Math.max(0, room.slots.findIndex((s) => s.userId === u.id));
      const preset = PLAYER_PRESETS[slotIdx] ?? PLAYER_PRESETS[0];
      const avatar = PLAYER_AVATARS.find((a) => a.id === u.avatar_id)?.emoji ?? '👑';
      const res = await roomService.sendSocial(room.roomCode, {
        senderUserId: u.id,
        senderSlotId: slotIdx,
        senderName: u.display_name,
        senderAvatar: avatar,
        senderColor: preset.color,
        kind: 'voice',
        content: t.voiceMessageLabel,
        audioData: payload.audioData,
        durationMs: payload.durationMs,
      });
      if (res.ok && res.data?.socialItems) {
        setRoomSocialItems(res.data.socialItems);
      }
      soundEngine.playVoiceBeep();
    },
    [t.voiceMessageLabel]
  );

  const handleToggleWaitingVoice = useCallback((item: OnlineSocialItem) => {
    if (!item.audioData) return;
    voicePlayer.toggleManualPlay({
      id: item.id,
      senderId: item.senderSlotId,
      senderName: item.senderName,
      senderAvatar: item.senderAvatar,
      senderColor: item.senderColor,
      audioData: item.audioData,
      durationMs: item.durationMs,
    });
  }, []);

  // Deep link ?room=XXXXXX or ?autostart=1 on mount
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      startNewGame(true, 'local');
      return;
    }
    const deepCode = extractRoomCodeFromSearch(window.location.search);
    if (deepCode) {
      setShowSplash(false);
      params.delete('room');
      const qs = params.toString();
      window.history.replaceState({}, '', `${window.location.pathname}${qs ? `?${qs}` : ''}`);
      showSocialToast(t.onlineJoiningDeepLink(deepCode), 2800);
      void handleJoinRoom(deepCode);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Poll + BroadcastChannel sync for active online room (Waiting, Playing, GameOver)
  useEffect(() => {
    const code = activeRoom?.roomCode;
    if (!code) return;
    if (screen !== 'waiting' && screen !== 'playing' && screen !== 'gameover') return;

    let cancelled = false;
    const fetchLatest = async () => {
      const res = await roomService.getRoom(code);
      if (cancelled) return;
      if (res.status === 404 && screenRef.current === 'waiting') {
        setActiveRoom(null);
        activeRoomRef.current = null;
        setScreen('lobby');
        setRoomError(t.onlineHostCancelledToast);
        void handleRefreshOpenRooms();
        return;
      }
      if (res.ok && res.data?.room) {
        applyRemoteRoom(res.data.room, res.data.socialItems);
      }
    };

    const intervalId = window.setInterval(() => {
      void fetchLatest();
    }, ROOM_CONSTANTS.POLL_INTERVAL_MS);
    const unsubLocal = subscribeLocalRoomUpdates(code, () => {
      void fetchLatest();
    });

    return () => {
      cancelled = true;
      window.clearInterval(intervalId);
      unsubLocal();
    };
  }, [activeRoom?.roomCode, applyRemoteRoom, handleRefreshOpenRooms, screen, t.onlineHostCancelledToast]);

  // 35s Anti-AFK countdown + automatic fallback move on active client
  useEffect(() => {
    if (screen !== 'playing' || !isOnlineMatch) return;

    const tick = () => {
      const rem = computeTurnRemainingSec(turnStartedAtRef.current, Date.now());
      setTurnRemainingSec(rem);
      if (rem > 0) return;
      if (isTurnLockedByOther || isRolling || isMoving) return;

      const turnKey = `${roundRef.current}_${currentIdxRef.current}_${turnStartedAtRef.current}`;
      if (autoTurnKeyRef.current === turnKey) return;
      autoTurnKeyRef.current = turnKey;

      showSocialToast(t.onlineAutoTurnToast);
      if (activeDebt) {
        handleSurrenderDebt();
      } else if (selectBoardMode !== 'none') {
        setSelectBoardMode('none');
        endTurn();
      } else if (pendingDecisionRef.current) {
        if (pendingDecisionRef.current.kind === 'shield') {
          handlePayRentInstead();
        } else if (pendingDecisionRef.current.kind === 'chaosCard') {
          handleExecuteChaosCard(pendingDecisionRef.current.card);
        } else if (
          pendingDecisionRef.current.kind === 'maxLevel' ||
          pendingDecisionRef.current.kind === 'tax' ||
          pendingDecisionRef.current.kind === 'bombHit'
        ) {
          handleAcknowledge();
        } else if (pendingDecisionRef.current.kind === 'jail') {
          void performDiceRoll(true);
        } else {
          handleSkipDecision();
        }
      } else {
        void performDiceRoll(false);
      }
    };

    tick();
    const timer = window.setInterval(tick, 500);
    return () => window.clearInterval(timer);
  }, [
    activeDebt,
    endTurn,
    handleAcknowledge,
    handleExecuteChaosCard,
    handlePayRentInstead,
    handleSkipDecision,
    handleSurrenderDebt,
    isMoving,
    isOnlineMatch,
    isRolling,
    isTurnLockedByOther,
    performDiceRoll,
    screen,
    selectBoardMode,
    showSocialToast,
    t.onlineAutoTurnToast,
  ]);

  if (screen === 'title') {
    return (
      <>
        {showSplash && <SplashIntro onDone={() => setShowSplash(false)} />}
        <StartScreen
          playerCount={playerCount}
          playerNames={playerNames}
          playerAvatars={playerAvatars}
          isBotFlags={isBotFlags}
          maxRounds={maxRounds}
          chaosMode={chaosMode}
          muted={muted}
          onlineOpening={onlineOpening}
          onOpenOnlineLobby={() => void handleOpenOnlineLobby()}
          onChangeCount={setPlayerCount}
          onChangeName={(idx, val) => {
            setPlayerNames((prev) => {
              const next = [...prev];
              next[idx] = val;
              return next;
            });
          }}
          onChangeAvatar={(idx, emoji) => {
            setPlayerAvatars((prev) => {
              const next = [...prev];
              next[idx] = emoji;
              return next;
            });
          }}
          onToggleBot={(idx) => {
            if (idx === 0) return;
            setIsBotFlags((prev) => {
              const next = [...prev];
              next[idx] = !next[idx];
              return next;
            });
          }}
          onChangeMaxRounds={setMaxRounds}
          onChangeChaosMode={setChaosMode}
          onToggleMute={handleToggleMute}
          onNotify={(msg) => showSocialToast(msg)}
          onStartMatch={(mode) => startNewGame(false, mode)}
        />
        {socialToast && (
          <div
            role="status"
            aria-live="polite"
            className="pointer-events-none fixed left-1/2 bottom-10 z-[95] -translate-x-1/2 max-w-[90vw] rounded-full border border-amber-300/45 bg-[#10192c]/95 px-4 py-2 text-center text-xs font-bold text-amber-100 shadow-2xl backdrop-blur-xl"
          >
            {socialToast}
          </div>
        )}
      </>
    );
  }

  if (screen === 'lobby' || screen === 'waiting') {
    return (
      <>
        <OnlineLobbyScreen
          room={screen === 'waiting' ? activeRoom : null}
          socialItems={roomSocialItems}
          openRooms={openRooms}
          loadingOpenRooms={loadingOpenRooms}
          busy={roomBusy}
          errorMsg={roomError}
          noticeMsg={socialToast}
          playingVoiceId={playingWaitingVoiceId}
          onBackToMenu={() => {
            setActiveRoom(null);
            activeRoomRef.current = null;
            setRoomError(null);
            setScreen('title');
          }}
          onRefreshOpenRooms={() => void handleRefreshOpenRooms()}
          onCreateRoom={(opts) => void handleCreateRoom(opts)}
          onJoinRoom={(code) => void handleJoinRoom(code)}
          onAddBot={() => void handleAddBotToRoom()}
          onRemoveBot={(botId) => void handleRemoveBotFromRoom(botId)}
          onStartMatch={() => void handleStartOnlineMatch()}
          onLeaveRoom={() => void handleLeaveOnlineRoom()}
          onCancelRoom={() => void handleCancelOnlineRoom()}
          onSendWaitingChat={(kind, content) => void handleSendWaitingChat(kind, content)}
          onSendWaitingVoice={(payload) => void handleSendWaitingVoice(payload)}
          onVoiceNotice={(msg) => showSocialToast(msg)}
          onTogglePlayVoice={handleToggleWaitingVoice}
          onNotify={(msg) => showSocialToast(msg)}
        />
        {authToast && (
          <div
            role="status"
            aria-live="polite"
            className="fixed top-4 left-1/2 -translate-x-1/2 z-[90] pointer-events-none px-3 w-full max-w-[380px] flex justify-center"
          >
            <div className="arcade-pill-cream rounded-full px-4 py-2 text-xs font-black text-[#3b2109] text-center">
              {authToast}
            </div>
          </div>
        )}
      </>
    );
  }

  const eventCopy = t.events[globalEvent];
  const boardSizePx = computeBoardSize(
    boardBox.size.width,
    boardBox.size.height,
    boardViewMode === '3d'
  );

  const showCenterOverlay = Boolean(
    (pendingDecision && currentPlayer) ||
      selectBoardMode === 'flight' ||
      selectBoardMode === 'bomb'
  );
  const floatOverlay = showCenterOverlay && layout.isShortScreen;

  const canOpenTrade =
    !pendingDecision &&
    !activeDebt &&
    !isMoving &&
    !isRolling &&
    tradesUsedThisTurn < TRADE_CONSTANTS.MAX_TRADES_PER_TURN;

  const rollLabel =
    isBotTurn && currentPlayer
      ? t.botThinking(currentPlayer.name)
      : isTurnLockedByOther && currentPlayer
        ? t.onlineWaitTurnBanner(currentPlayer.name)
        : isRolling
          ? t.rolling
          : isMoving
            ? t.moving
            : t.rollDice;

  const handlePlayerCardClick = (id: number) => {
    if (lastMatchMode === 'local') {
      if (
        !pendingDecision &&
        !activeDebt &&
        !isMoving &&
        !isRolling &&
        id !== localHumanId
      ) {
        handleOpenTrade(id);
      }
    } else {
      setSocialPopoverPlayerId(id);
    }
  };

  const renderActionOverlayInner = () => (
    <>
      {isBotTurn && currentPlayer && (
        <div className="z-30 inline-flex items-center gap-1.5 rounded-full border-2 border-[#0c4a6e] bg-gradient-to-b from-[#38bdf8] to-[#0284c7] px-3 py-1 text-[10.5px] sm:text-xs font-black text-white shadow-lg animate-pulse shrink-0">
          <span>{t.botThinking(currentPlayer.name)}</span>
        </div>
      )}

      {isTurnLockedByOther && !isBotTurn && currentPlayer && (
        <div className="z-30 inline-flex items-center gap-1.5 rounded-full border-2 border-amber-800/60 bg-gradient-to-b from-[#fef08a] to-[#f59e0b] px-3 py-1 text-[10.5px] sm:text-xs font-black text-amber-950 shadow-lg shrink-0">
          <span>{t.onlineWaitTurnBanner(currentPlayer.name)}</span>
        </div>
      )}

      {pendingDecision && currentPlayer ? (
        <div
          className={
            isBotTurn || isTurnLockedByOther
              ? 'pointer-events-none select-none opacity-85 w-full flex justify-center'
              : 'w-full flex justify-center'
          }
        >
          <CenterActionOverlay
            decision={pendingDecision}
            player={currentPlayer}
            players={players}
            properties={properties}
            globalEvent={globalEvent}
            onBuy={handleBuyProperty}
            onUpgrade={handleUpgradeProperty}
            onSkip={handleSkipDecision}
            onJailPay={handleJailPay}
            onJailRoll={() => void performDiceRoll(true)}
            onSelectFestivalTile={handleSelectFestivalTile}
            onStartFlightSelect={handleStartFlightSelect}
            onUseShield={handleUseShield}
            onPayRentInstead={handlePayRentInstead}
            onTakeover={handleTakeover}
            onExecuteChaosCard={handleExecuteChaosCard}
            onChaosSwapPosition={handleChaosSwapPosition}
            onChaosFakeDeed={handleChaosFakeDeed}
            onChaosFreeUpgrade={handleChaosFreeUpgrade}
            onChaosStartBombSelect={handleChaosStartBombSelect}
            onAcknowledge={handleAcknowledge}
          />
        </div>
      ) : (
        <div className="arcade-modal rounded-2xl p-3.5 text-center max-w-[260px]">
          <p className="text-xs font-black text-[#43230a]">
            {selectBoardMode === 'bomb' ? t.chaosPickBombTile : t.flightSelectHint}
          </p>
          <button
            type="button"
            disabled={isBotTurn || isTurnLockedByOther}
            onClick={() => {
              setSelectBoardMode('none');
              endTurn('skip');
            }}
            className="arcade-btn arcade-btn-cream mt-2.5 rounded-xl px-4 py-1.5 text-xs font-black disabled:opacity-40"
          >
            {t.cancel}
          </button>
        </div>
      )}
    </>
  );

  const centerContent = (
    <div className="relative z-20 flex flex-col items-center justify-center gap-2 w-full h-full">
      {/* Permanent Base Dice Layer — NEVER unmounted so closing modals NEVER remounts or re-spins Dice3D */}
      <div
        aria-hidden={showCenterOverlay}
        className={`flex flex-col items-center justify-center gap-2 w-full ${
          showCenterOverlay ? 'invisible opacity-0 pointer-events-none select-none' : 'opacity-100'
        }`}
      >
        {isBotTurn && currentPlayer && (
          <div className="z-30 inline-flex items-center gap-1.5 rounded-full border-2 border-[#0c4a6e] bg-gradient-to-b from-[#38bdf8] to-[#0284c7] px-2.5 sm:px-3 py-0.5 sm:py-1 text-[10px] sm:text-xs font-black text-white shadow-[0_3px_0_#075985] max-w-[95%] truncate">
            <span className="truncate">{t.turnLabel}: {currentPlayer.name}</span>
          </div>
        )}

        {isTurnLockedByOther && !isBotTurn && currentPlayer && (
          <div className="z-30 inline-flex items-center gap-1.5 rounded-full border-2 border-amber-800/60 bg-gradient-to-b from-[#fef08a] to-[#f59e0b] px-2.5 sm:px-3 py-0.5 sm:py-1 text-[10px] sm:text-xs font-black text-amber-950 shadow-[0_3px_0_#92400e] max-w-[95%] truncate">
            <span className="truncate">{t.onlineWaitTurnBanner(currentPlayer.name)}</span>
          </div>
        )}

        {currentPlayer && !isBotTurn && !isTurnLockedByOther && (
          <div className="arcade-pill-cream flex items-center gap-1.5 sm:gap-2 rounded-full px-2.5 sm:px-3 py-0.5 sm:py-1 max-w-[95%]">
            <span
              className="h-2.5 w-2.5 rounded-full border border-black/20 shrink-0"
              style={{ backgroundColor: currentPlayer.color }}
            />
            <span className="text-[10.5px] sm:text-xs font-black text-[#43230a] whitespace-nowrap truncate">
              {isOnlineMatch ? t.onlineYourTurnBanner : `${t.turnLabel}: ${currentPlayer.name}`}
            </span>
          </div>
        )}

        <div className={layout.isShortScreen ? 'py-0 scale-90 origin-center' : 'py-1 sm:py-2'}>
          <Dice3D
            values={diceValues}
            rollId={rollId}
            rolling={isRolling}
            doubleBanner={doubleBanner}
          />
        </div>
      </div>

      {/* Overlay Layer inside board center on normal/tall viewports */}
      {showCenterOverlay && !floatOverlay && (
        <div className="absolute inset-0 z-30 flex flex-col items-center justify-center gap-2 w-full">
          {renderActionOverlayInner()}
        </div>
      )}
    </div>
  );

  return (
    <div className="relative flex flex-col h-[100dvh] w-full overflow-hidden">
      {/* Vibrant Festive Sky/World Background */}
      <ArcadeWorldBackdrop themeId={theme.id} fxQuality={fxQuality} />

      {/* Top Bar */}
      <header
        className={`relative z-30 pt-[max(0.4rem,env(safe-area-inset-top))] shrink-0 flex items-center justify-between gap-1.5 ${
          layout.isHorizontal
            ? 'min-h-[44px] max-h-[52px] px-2.5 sm:px-4 pb-1 overflow-x-auto no-scrollbar'
            : 'px-2 sm:px-4 pb-1.5'
        }`}
      >
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setConfirmExitOpen(true)}
            aria-label={t.back}
            className="arcade-btn arcade-btn-cream flex h-8 w-8 sm:w-auto items-center justify-center gap-1 rounded-full sm:px-2.5 text-xs font-black shrink-0"
          >
            <ChevronLeft className="h-4 w-4" />
            <span className="hidden sm:inline">{t.back}</span>
          </button>

          {layout.isWideDesktop && (
            <div className="flex items-center shrink-0">
              <KastilPolyLogo size="sm" showByline={false} />
            </div>
          )}
        </div>

        {/* Center Red/Gold Festive Ribbon Round Badge + Online Timer + Event */}
        <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
          <div className="arcade-ribbon-red flex items-center gap-1 rounded-full px-2.5 sm:px-3.5 py-0.5 sm:py-1 text-[10.5px] sm:text-xs font-black tracking-wide whitespace-nowrap shrink-0">
            <span className="text-yellow-300 text-[10px]">★</span>
            <span className="hidden sm:inline uppercase">{t.roundLabel}</span>
            <span className="font-mono tabular-nums text-yellow-200">
              {round}/{maxRounds}
            </span>
            <span className="text-yellow-300 text-[10px]">★</span>
          </div>

          {isOnlineMatch && (
            <div
              data-testid="online-turn-timer"
              className={`flex items-center gap-1 rounded-full border-2 px-2 sm:px-2.5 py-0.5 font-mono text-[10.5px] sm:text-[11px] font-black tabular-nums whitespace-nowrap shadow shrink-0 ${
                turnRemainingSec <= 8
                  ? 'border-red-900 bg-rose-500 text-white animate-pulse'
                  : 'border-sky-900/40 bg-sky-100 text-sky-950'
              }`}
            >
              <Clock className="h-3 w-3 shrink-0" />
              <span>{turnRemainingSec}s</span>
            </div>
          )}

          <button
            type="button"
            onClick={() => setEventPopoverOpen(true)}
            aria-label={`${t.globalEventLabel}: ${eventCopy.name}`}
            className={`arcade-btn flex items-center gap-1 rounded-full px-2 sm:px-2.5 py-1 text-[10px] sm:text-[11px] font-black whitespace-nowrap shrink-0 max-w-[100px] sm:max-w-[160px] ${
              globalEvent === 'normal'
                ? 'arcade-btn-cream'
                : 'arcade-btn-gold'
            }`}
          >
            <Sparkles className="h-3 w-3 shrink-0" />
            <span className="truncate">{eventCopy.short}</span>
          </button>
        </div>

        {/* Right Controls: 3D|2D + Theme + FX Quality + ID|EN + Mute */}
        <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
          <button
            type="button"
            data-testid="board-view-toggle"
            onClick={toggleBoardViewMode}
            aria-label={t.boardViewAria}
            title={t.boardViewAria}
            className={`arcade-btn flex h-8 items-center justify-center rounded-full px-2 sm:px-2.5 text-[10.5px] font-black shrink-0 ${
              boardViewMode === '3d' ? 'arcade-btn-sky' : 'arcade-btn-cream'
            }`}
          >
            <span>{boardViewMode === '3d' ? t.boardView3D : t.boardView2D}</span>
          </button>

          <button
            type="button"
            data-testid="arena-theme-btn"
            onClick={() => setThemeOpen(true)}
            aria-label={t.themeBtn}
            title={t.themeBtn}
            className="arcade-btn arcade-btn-cream flex h-8 w-8 sm:w-auto sm:px-2.5 items-center justify-center gap-1 rounded-full text-[11px] font-black shrink-0"
          >
            <Palette className="h-3.5 w-3.5 text-amber-700 shrink-0" />
            <span className="hidden sm:inline leading-none">{theme.emoji}</span>
          </button>

          <button
            type="button"
            onClick={handleToggleFx}
            title={fxQuality === 'full' ? t.fxFull : t.fxLight}
            aria-label={fxQuality === 'full' ? t.fxFull : t.fxLight}
            className={`arcade-btn arcade-btn-cream hidden sm:flex h-8 items-center gap-1 rounded-full px-2.5 text-[10.5px] font-black shrink-0 ${
              fxQuality === 'full' ? 'text-amber-800' : 'text-slate-500'
            }`}
          >
            <Zap className="h-3 w-3" />
            <span>{fxQuality === 'full' ? 'FX' : 'Lite'}</span>
          </button>

          <div className="arcade-pill-cream flex items-center rounded-full p-0.5 text-[10px] sm:text-[11px] font-black shrink-0">
            <button
              type="button"
              onClick={() => setLanguage('id')}
              className={`px-1.5 sm:px-2 py-0.5 rounded-full transition ${
                language === 'id' ? 'bg-amber-500 text-white shadow-sm' : 'text-[#6a3f15] hover:text-amber-900'
              }`}
            >
              ID
            </button>
            <button
              type="button"
              onClick={() => setLanguage('en')}
              className={`px-1.5 sm:px-2 py-0.5 rounded-full transition ${
                language === 'en' ? 'bg-amber-500 text-white shadow-sm' : 'text-[#6a3f15] hover:text-amber-900'
              }`}
            >
              EN
            </button>
          </div>

          <button
            type="button"
            onClick={handleToggleMute}
            aria-label={muted ? t.audioOff : t.audioOn}
            className="arcade-btn arcade-btn-cream flex h-8 w-8 items-center justify-center rounded-full shrink-0"
          >
            {muted ? (
              <VolumeX className="h-3.5 w-3.5 text-rose-600" />
            ) : (
              <Volume2 className="h-3.5 w-3.5 text-emerald-700" />
            )}
          </button>
        </div>
      </header>

      {/* Cinematic Global Event Banner */}
      {eventBanner && (
        <div
          role="status"
          aria-live="polite"
          className="animate-event-banner pointer-events-none fixed left-1/2 top-16 z-50 w-[90%] max-w-[420px] rounded-2xl border-2 border-[#fef08a] bg-gradient-to-b from-[#f43f5e] via-[#dc2626] to-[#991b1b] px-5 py-3 text-center shadow-[0_6px_0_#7f1d1d,0_14px_34px_rgba(15,23,42,0.48)]"
        >
          <div className="text-[10px] font-black tracking-[0.2em] text-yellow-200 uppercase">
            {t.eventChangedPrefix}
          </div>
          <div className="text-lg font-black text-white arcade-outline-text tracking-tight">
            {t.events[eventBanner].name}
          </div>
          <div className="text-xs font-bold text-amber-50 mt-0.5">{t.events[eventBanner].desc}</div>
        </div>
      )}

      {layout.isHorizontal ? (
        /* ==================== HORIZONTAL / LANDSCAPE / DESKTOP 3-COLUMN ARENA ==================== */
        <main
          data-layout="horizontal"
          className={`relative z-10 flex-1 min-h-0 w-full max-w-[1440px] mx-auto grid overflow-hidden px-2 sm:px-3 pb-2 gap-2 sm:gap-3 ${
            layout.isWideDesktop
              ? 'grid-cols-[260px_minmax(0,1fr)_310px]'
              : 'grid-cols-[minmax(175px,22%)_minmax(0,1fr)_minmax(195px,24%)]'
          }`}
        >
          {/* Left Column: Scrollable Players + Sticky Trade */}
          <aside className="h-full min-h-0 flex flex-col overflow-hidden">
            <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain thin-scroll pr-0.5 flex flex-col justify-start">
              <PlayerPanel
                players={players}
                properties={properties}
                currentPlayerIndex={currentPlayerIndex}
                floatingEvents={floatingEvents}
                variant="desktop"
                compactSide={!layout.isWideDesktop}
                speechBubbles={lastMatchMode === 'local' ? {} : speechBubbles}
                hitPlayerId={lastMatchMode === 'local' ? null : hitPlayerId}
                mutedPlayerIds={lastMatchMode === 'local' ? undefined : mutedPlayerIds}
                localPlayerId={localHumanId}
                speakingPlayerId={lastMatchMode === 'online' ? speakingPlayerId : null}
                onPlayerClick={handlePlayerCardClick}
              />
            </div>

            <div className="shrink-0 pt-1.5">
              <button
                type="button"
                disabled={!canOpenTrade}
                onClick={() => handleOpenTrade()}
                className="arcade-btn arcade-btn-cream w-full flex items-center justify-center gap-1.5 rounded-xl px-2.5 py-2 text-xs font-black disabled:opacity-45"
              >
                <Handshake className="h-3.5 w-3.5 shrink-0 text-amber-700" />
                <span className="truncate">{t.tradeBtn}</span>
              </button>
            </div>
          </aside>

          {/* Center Column: Auto-sized Board (ResizeObserver) */}
          <section
            ref={boardBox.setRef}
            className="h-full w-full min-h-0 min-w-0 flex flex-col items-center justify-center p-1 sm:p-2 overflow-hidden"
          >
            <Board
              boardSizePx={boardSizePx}
              players={players}
              properties={properties}
              currentPlayerIndex={currentPlayerIndex}
              festivalTileIndex={festivalTileIndex}
              highlightTileIndex={highlightTileIndex}
              selectableTiles={selectableTiles}
              selectModeLabel={
                selectBoardMode === 'flight'
                  ? t.flightSelectHint
                  : selectBoardMode === 'festival'
                    ? t.festivalActiveHint
                    : selectBoardMode === 'bomb'
                      ? t.chaosPickBombTile
                      : undefined
              }
              onTileClick={handleBoardTileClick}
              centerContent={centerContent}
              floatingEvents={floatingEvents}
              isMoving={isMoving}
              bombs={bombs}
              globalEvent={globalEvent}
              shakeMode={shakeMode}
              particleBursts={particleBursts}
              fxQuality={fxQuality}
              chaosDeckActive={pendingDecision?.kind === 'chaosCard' || selectBoardMode === 'bomb'}
              playerRows={players.length >= 4 ? 2 : 1}
            />
          </section>

          {/* Right Column: Social Hub / Log + Sticky Emote/PTT + Golden Roll Dice */}
          <aside className="h-full min-h-0 flex flex-col overflow-hidden">
            {lastMatchMode === 'online' ? (
              <SocialHubDesktop
                activeTab={desktopSocialTab}
                onChangeTab={handleDesktopTabChange}
                unreadCount={unreadCount}
                messages={messages}
                logs={logs}
                chatMuted={chatMuted}
                autoPlayVoice={autoPlayVoice}
                playingVoiceId={playingVoiceId}
                voiceProgress={voiceProgress}
                mutedPlayerIds={mutedPlayerIds}
                cooldownNotice={cooldownNotice}
                onToggleChatMute={handleToggleChatMute}
                onToggleAutoPlayVoice={handleToggleAutoPlayVoice}
                onTogglePlayVoice={(msg) => playVoiceMessage(msg, false)}
                onVoiceReady={handleVoiceReady}
                onVoiceNotice={(msg) => showSocialToast(msg)}
                onSendText={handleSendChatText}
                onSendQuick={handleSendQuickChat}
                footerActions={
                  <div className="flex flex-col gap-1.5 w-full">
                    <div className="flex items-center gap-1.5 w-full">
                      <button
                        type="button"
                        onClick={() => {
                          setMobileChatOpen(false);
                          setEmoteTrayOpen((v) => !v);
                        }}
                        aria-label={t.emoteTrayTitle}
                        className={`arcade-btn flex-1 min-w-0 flex items-center justify-center gap-1 rounded-xl px-2 py-1.5 text-[11px] font-black ${
                          emoteTrayOpen ? 'arcade-btn-gold' : 'arcade-btn-cream'
                        }`}
                      >
                        <Smile className="h-3.5 w-3.5 shrink-0" />
                        <span className="truncate">{t.menuFeatureEmote}</span>
                      </button>
                      <VoicePTTButton
                        variant="desktop"
                        enableKeyboardShortcut
                        onVoiceReady={handleVoiceReady}
                        onNotice={(msg) => showSocialToast(msg)}
                      />
                    </div>
                    <button
                      type="button"
                      data-testid="arena-roll-btn"
                      disabled={!canRoll}
                      onClick={() => void performDiceRoll(false)}
                      className={`arcade-btn arcade-btn-gold ${
                        canRoll && !isBotTurn && !isTurnLockedByOther ? 'gold-cta-shimmer' : ''
                      } w-full flex items-center justify-center gap-1.5 rounded-2xl px-2.5 py-2.5 text-xs sm:text-sm font-black tracking-wide disabled:opacity-50`}
                    >
                      <Dices className="h-4.5 w-4.5 shrink-0" />
                      <span className="truncate uppercase">{rollLabel}</span>
                    </button>
                  </div>
                }
              />
            ) : (
              <div className="flex flex-col gap-2 w-full h-full min-h-0 overflow-hidden">
                <div className="arcade-panel flex flex-col rounded-2xl p-2.5 sm:p-3 flex-1 min-h-0 overflow-hidden">
                  <div className="mb-2 flex items-center gap-1.5 border-b-2 border-[#e0c690] pb-1.5 shrink-0">
                    <ScrollText className="h-3.5 w-3.5 text-amber-700 shrink-0" />
                    <h2 className="text-[11px] sm:text-xs font-black text-[#43230a] tracking-wide truncate">
                      {t.activityLog}
                    </h2>
                  </div>
                  <div className="flex-1 min-h-0 overflow-hidden flex flex-col">
                    <ActivityLog entries={logs} embedded />
                  </div>
                </div>

                <div className="flex flex-col gap-1.5 shrink-0">
                  {lastMatchMode === 'bot' && (
                    <button
                      type="button"
                      onClick={() => setEmoteTrayOpen((v) => !v)}
                      aria-label={t.emoteTrayTitle}
                      className={`arcade-btn w-full flex items-center justify-center gap-1.5 rounded-xl px-2.5 py-1.5 text-[11px] font-black ${
                        emoteTrayOpen ? 'arcade-btn-gold' : 'arcade-btn-cream'
                      }`}
                    >
                      <Smile className="h-3.5 w-3.5 shrink-0" />
                      <span className="truncate">{t.menuFeatureEmote}</span>
                    </button>
                  )}
                  <button
                    type="button"
                    data-testid="arena-roll-btn"
                    disabled={!canRoll}
                    onClick={() => void performDiceRoll(false)}
                    className={`arcade-btn arcade-btn-gold ${
                      canRoll && !isBotTurn && !isTurnLockedByOther ? 'gold-cta-shimmer' : ''
                    } w-full flex items-center justify-center gap-1.5 rounded-2xl px-2.5 py-2.5 text-xs sm:text-sm font-black tracking-wide disabled:opacity-50`}
                  >
                    <Dices className="h-4.5 w-4.5 shrink-0" />
                    <span className="truncate uppercase">{rollLabel}</span>
                  </button>
                </div>
              </div>
            )}
          </aside>
        </main>
      ) : (
        /* ==================== PORTRAIT (PHONE & TABLET PORTRAIT) ARENA ==================== */
        <>
          {/* Full-Visibility Player Grid + Latest Event Ticker */}
          <div className="relative z-20 shrink-0 pt-1">
            <PlayerPanel
              players={players}
              properties={properties}
              currentPlayerIndex={currentPlayerIndex}
              floatingEvents={floatingEvents}
              variant="mobile"
              speechBubbles={lastMatchMode === 'local' ? {} : speechBubbles}
              hitPlayerId={lastMatchMode === 'local' ? null : hitPlayerId}
              mutedPlayerIds={lastMatchMode === 'local' ? undefined : mutedPlayerIds}
              localPlayerId={localHumanId}
              speakingPlayerId={lastMatchMode === 'online' ? speakingPlayerId : null}
              onPlayerClick={handlePlayerCardClick}
            />
            {logs[0] && (
              <div className="px-2.5 pb-0.5 flex items-center gap-1.5">
                <div className="arcade-pill-cream flex-1 min-w-0 flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[10.5px] font-extrabold text-[#43230a] truncate">
                  <span
                    className="h-2 w-2 rounded-full border border-black/15 shrink-0"
                    style={{ backgroundColor: logs[0].playerColor ?? '#f59e0b' }}
                  />
                  <span className="truncate">{logs[0].message}</span>
                </div>
                <button
                  type="button"
                  onClick={handleToggleFx}
                  className="arcade-btn arcade-btn-cream sm:hidden shrink-0 rounded-full px-2 py-0.5 text-[9.5px] font-black text-amber-800"
                >
                  {fxQuality === 'full' ? 'FX' : 'Lite'}
                </button>
              </div>
            )}
          </div>

          {/* Centered Board with ResizeObserver sizing */}
          <main
            data-layout="portrait"
            ref={boardBox.setRef}
            className="relative z-10 flex-1 min-h-0 w-full flex items-center justify-center p-1.5 sm:p-3 overflow-hidden"
          >
            <Board
              boardSizePx={boardSizePx}
              players={players}
              properties={properties}
              currentPlayerIndex={currentPlayerIndex}
              festivalTileIndex={festivalTileIndex}
              highlightTileIndex={highlightTileIndex}
              selectableTiles={selectableTiles}
              selectModeLabel={
                selectBoardMode === 'flight'
                  ? t.flightSelectHint
                  : selectBoardMode === 'festival'
                    ? t.festivalActiveHint
                    : selectBoardMode === 'bomb'
                      ? t.chaosPickBombTile
                      : undefined
              }
              onTileClick={handleBoardTileClick}
              centerContent={centerContent}
              floatingEvents={floatingEvents}
              isMoving={isMoving}
              bombs={bombs}
              globalEvent={globalEvent}
              shakeMode={shakeMode}
              particleBursts={particleBursts}
              fxQuality={fxQuality}
              chaosDeckActive={pendingDecision?.kind === 'chaosCard' || selectBoardMode === 'bomb'}
              playerRows={players.length >= 4 ? 2 : 1}
            />
          </main>

          {/* Bottom Thumb Dock (Chunky Golden LEMPAR DADU + Cream Arcade Buttons) */}
          <div className="relative z-30 pb-[max(0.75rem,env(safe-area-inset-bottom))] px-3 pt-1.5 shrink-0 w-full max-w-[540px] mx-auto">
            <div className="flex items-center gap-2">
              {lastMatchMode === 'online' && (
                <button
                  type="button"
                  onClick={handleOpenMobileChat}
                  aria-label={t.chatTitle}
                  className="arcade-btn arcade-btn-cream relative flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl"
                >
                  <MessageCircle className="h-5 w-5 text-sky-700" />
                  {unreadCount > 0 && (
                    <span className="absolute -top-1 -right-1 flex h-4.5 min-w-[18px] items-center justify-center rounded-full border border-white bg-rose-500 px-1 text-[9.5px] font-black text-white shadow">
                      {unreadCount > 9 ? '9+' : unreadCount}
                    </span>
                  )}
                </button>
              )}

              {lastMatchMode !== 'local' && (
                <button
                  type="button"
                  onClick={() => {
                    setMobileChatOpen(false);
                    setEmoteTrayOpen((v) => !v);
                  }}
                  aria-label={t.emoteTrayTitle}
                  className={`arcade-btn flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${
                    emoteTrayOpen ? 'arcade-btn-gold' : 'arcade-btn-cream'
                  }`}
                >
                  <Smile className="h-5 w-5" />
                </button>
              )}

              <button
                type="button"
                data-testid="arena-roll-btn"
                disabled={!canRoll}
                onClick={() => void performDiceRoll(false)}
                className={`arcade-btn arcade-btn-gold ${
                  canRoll && !isBotTurn && !isTurnLockedByOther ? 'gold-cta-shimmer' : ''
                } flex-1 min-w-0 flex items-center justify-center gap-2 rounded-2xl py-3 px-3 text-sm font-black tracking-wide disabled:opacity-50`}
              >
                <Dices className="h-5 w-5 shrink-0" />
                <span className="truncate uppercase">{rollLabel}</span>
              </button>

              {lastMatchMode !== 'online' && (
                <button
                  type="button"
                  disabled={!canOpenTrade}
                  onClick={() => handleOpenTrade()}
                  aria-label={t.tradeBtn}
                  className="arcade-btn arcade-btn-cream flex h-12 shrink-0 items-center justify-center gap-1 rounded-2xl px-3 text-xs font-black disabled:opacity-45"
                >
                  <Handshake className="h-4 w-4 shrink-0 text-amber-700" />
                  <span>{t.tradeBtn}</span>
                </button>
              )}

              {lastMatchMode === 'online' && (
                <VoicePTTButton
                  variant="dock"
                  onVoiceReady={handleVoiceReady}
                  onNotice={(msg) => showSocialToast(msg)}
                />
              )}
            </div>
          </div>
        </>
      )}

      {/* Floating Action Overlay Modal on Short Screens (e.g., HP Landscape 844×390) */}
      {floatOverlay && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/45 backdrop-blur-[2px] p-3 overflow-y-auto">
          <div className="w-full max-w-[380px] max-h-[86dvh] overflow-y-auto overscroll-contain thin-scroll flex flex-col items-center gap-2 py-1">
            {renderActionOverlayInner()}
          </div>
        </div>
      )}

      {/* Tile Detail Popover */}
      {inspectedTileIndex !== null && (
        <TileDetailPopover
          tileIndex={inspectedTileIndex}
          players={players}
          properties={properties}
          festivalTileIndex={festivalTileIndex}
          globalEvent={globalEvent}
          bomb={bombs[inspectedTileIndex]}
          onClose={() => setInspectedTileIndex(null)}
        />
      )}

      {/* Global Event Info Popover */}
      {eventPopoverOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 backdrop-blur-sm p-3 sm:p-4 overflow-y-auto"
          onClick={() => setEventPopoverOpen(false)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="arcade-modal flex flex-col w-full max-w-[340px] max-h-[90dvh] rounded-3xl p-4 sm:p-5 overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-2 mb-2 shrink-0">
              <div className="min-w-0">
                <p className="text-[11px] font-black text-amber-700 uppercase">{t.globalEventLabel}</p>
                <h2 className="text-lg font-black text-[#43230a] leading-snug break-words">{eventCopy.name}</h2>
              </div>
              <button
                type="button"
                onClick={() => setEventPopoverOpen(false)}
                aria-label={t.close}
                className="arcade-btn arcade-btn-cream flex h-8 w-8 items-center justify-center rounded-full shrink-0"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain thin-scroll">
              <p className="text-sm font-bold text-[#5a3514] leading-relaxed">{eventCopy.desc}</p>
            </div>
          </div>
        </div>
      )}

      {/* World Theme Picker Modal */}
      {themeOpen && (
        <ThemePickerModal
          onClose={() => setThemeOpen(false)}
          onSelectTheme={(id) => {
            const def = BOARD_THEMES[id];
            showSocialToast(t.themeSwitchToast(language === 'id' ? def.nameId : def.nameEn));
          }}
        />
      )}

      {/* Emergency Asset Sale Modal (Anti-Bankruptcy) */}
      {activeDebt && players[activeDebt.debtorId] && (
        <EmergencySellModal
          player={players[activeDebt.debtorId]}
          billAmount={activeDebt.amount}
          properties={properties}
          onSellProperty={handleSellAssetForDebt}
          onConfirmPay={handleConfirmDebtPayment}
          onSurrender={handleSurrenderDebt}
        />
      )}

      {/* Full-Screen Throwable Emote Arc & Splash Layer */}
      {lastMatchMode !== 'local' && (
        <ThrowableLayer events={throwEvents} onImpact={handleThrowableImpact} />
      )}

      {/* Floating Walkie-Talkie Speaking / iOS Unlock Pill */}
      {lastMatchMode === 'online' && voiceSnap.blockedItem && (
        <div
          role="status"
          aria-live="polite"
          className="arcade-pill-cream fixed left-1/2 top-16 z-40 -translate-x-1/2 flex items-center gap-2 rounded-full px-2.5 py-1.5 max-w-[94vw]"
        >
          <button
            type="button"
            onClick={() => voicePlayer.unlockAndResumeQueue()}
            className="arcade-btn arcade-btn-gold flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-black whitespace-nowrap"
          >
            <span>{t.voiceTapEnableBtn}</span>
          </button>
          <button
            type="button"
            onClick={() => stopVoicePlayback()}
            aria-label={t.close}
            className="arcade-btn arcade-btn-cream flex h-7 w-7 shrink-0 items-center justify-center rounded-full"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {lastMatchMode === 'online' &&
        !voiceSnap.blockedItem &&
        (voiceSnap.activeItem || manualVoicePill) &&
        (() => {
          const pillItem = voiceSnap.activeItem ?? manualVoicePill!;
          const isActivelyPlaying = voiceSnap.playingId === pillItem.id;
          return (
            <div
              role="status"
              aria-live="polite"
              className="arcade-pill-cream fixed left-1/2 top-16 z-40 -translate-x-1/2 flex items-center gap-2.5 rounded-full px-3.5 py-2 max-w-[92vw]"
            >
              <span
                className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-white text-xs animate-speaking-ring"
                style={{ backgroundColor: pillItem.senderColor }}
              >
                {pillItem.senderAvatar}
              </span>
              <span className="truncate text-xs font-black text-[#3b2109]">
                {t.voiceSpeaking(
                  pillItem.senderName,
                  Math.max(1, Math.round((pillItem.durationMs ?? 1000) / 1000))
                )}
              </span>
              {!isActivelyPlaying ? (
                <button
                  type="button"
                  onClick={() => {
                    setManualVoicePill(null);
                    voicePlayer.toggleManualPlay(pillItem);
                  }}
                  className="arcade-btn arcade-btn-gold shrink-0 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10.5px] font-black"
                >
                  <Play className="h-3 w-3" />
                  <span>{t.voicePlayBtn}</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => stopVoicePlayback()}
                  aria-label={t.voiceStopBtn}
                  className="arcade-btn arcade-btn-cream shrink-0 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10.5px] font-black"
                >
                  <Pause className="h-3 w-3" />
                  <span>{t.voiceStopBtn}</span>
                </button>
              )}
            </div>
          );
        })()}

      {/* Compact Friendly Toast (PTT & Trade Notices) */}
      {socialToast && (
        <div
          role="status"
          aria-live="polite"
          className="arcade-pill-cream pointer-events-none fixed left-1/2 bottom-[84px] md:bottom-20 z-50 -translate-x-1/2 max-w-[90vw] rounded-2xl px-4 py-2 text-center text-xs font-black text-[#3b2109]"
        >
          {socialToast}
        </div>
      )}

      {/* Mobile Slide-Up Frosted Glass Chat Drawer (Online Only) */}
      {lastMatchMode === 'online' && mobileChatOpen && (
        <MobileChatDrawer
          messages={messages}
          chatMuted={chatMuted}
          autoPlayVoice={autoPlayVoice}
          playingVoiceId={playingVoiceId}
          voiceProgress={voiceProgress}
          mutedPlayerIds={mutedPlayerIds}
          cooldownNotice={cooldownNotice}
          onToggleChatMute={handleToggleChatMute}
          onToggleAutoPlayVoice={handleToggleAutoPlayVoice}
          onTogglePlayVoice={(msg) => playVoiceMessage(msg, false)}
          onVoiceReady={handleVoiceReady}
          onVoiceNotice={(msg) => showSocialToast(msg)}
          onSendText={handleSendChatText}
          onSendQuick={handleSendQuickChat}
          onClose={() => setMobileChatOpen(false)}
        />
      )}

      {/* Floating Emote & Throwable Tray (Bot & Online) */}
      {lastMatchMode !== 'local' && emoteTrayOpen && (
        <EmoteTrayPopover
          players={players}
          senderId={localHumanId}
          cooldownNotice={cooldownNotice}
          showQuickChips={lastMatchMode === 'online'}
          onSendEmote={handleSendSoundEmote}
          onThrowItem={(itemType, targetId) => handleThrowItem(localHumanId, targetId, itemType)}
          onSendQuick={handleSendQuickChat}
          onClose={() => setEmoteTrayOpen(false)}
        />
      )}

      {/* Rival Social Action Popover (Bot & Online) */}
      {lastMatchMode !== 'local' && socialPopoverTarget && (
        <PlayerSocialPopover
          target={socialPopoverTarget}
          isMuted={mutedPlayerIds.has(socialPopoverTarget.id)}
          showMute={lastMatchMode === 'online'}
          canTrade={
            !pendingDecision &&
            !activeDebt &&
            !isMoving &&
            !isRolling &&
            tradesUsedThisTurn < TRADE_CONSTANTS.MAX_TRADES_PER_TURN
          }
          onThrow={(itemType) => handleThrowItem(localHumanId, socialPopoverTarget.id, itemType)}
          onOpenTrade={() => handleOpenTrade(socialPopoverTarget.id)}
          onToggleMute={() => handleToggleMutePlayer(socialPopoverTarget.id)}
          onClose={() => setSocialPopoverPlayerId(null)}
        />
      )}

      {/* Trade Builder Modal */}
      {tradeBuilderTargetId !== null &&
        localHumanPlayer &&
        players[tradeBuilderTargetId] &&
        !players[tradeBuilderTargetId].bankrupt && (
          <TradeBuilderModal
            sender={localHumanPlayer}
            target={players[tradeBuilderTargetId]}
            allTargets={players.filter((p) => !p.bankrupt && p.id !== localHumanPlayer.id)}
            onChangeTarget={(id) => setTradeBuilderTargetId(id)}
            properties={properties}
            tradesRemaining={TRADE_CONSTANTS.MAX_TRADES_PER_TURN - tradesUsedThisTurn}
            onSendOffer={handleSendTradeOffer}
            onClose={() => setTradeBuilderTargetId(null)}
          />
        )}

      {/* Incoming Trade Modal (Pass & Play — 20s Countdown) */}
      {incomingTrade &&
        players[incomingTrade.fromPlayerId] &&
        players[incomingTrade.toPlayerId] && (
          <IncomingTradeModal
            offer={incomingTrade}
            sender={players[incomingTrade.fromPlayerId]}
            target={players[incomingTrade.toPlayerId]}
            properties={properties}
            onAccept={handleAcceptIncomingTrade}
            onReject={handleRejectIncomingTrade}
          />
        )}

      {/* Exit Confirmation Dialog */}
      {confirmExitOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-3 sm:p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          onClick={() => setConfirmExitOpen(false)}
        >
          <div
            className="arcade-modal flex flex-col w-full max-w-[330px] max-h-[90dvh] rounded-[28px] p-4 sm:p-5 text-center overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain thin-scroll">
              <h2 className="text-lg font-black text-[#3b2109] leading-snug">{t.confirmExitTitle}</h2>
              <p className="mt-1.5 text-xs font-bold text-[#6a3f15] leading-relaxed">{t.confirmExitDesc}</p>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => setConfirmExitOpen(false)}
                className="arcade-btn arcade-btn-cream rounded-xl py-2.5 text-xs font-black"
              >
                {t.stay}
              </button>
              <button
                type="button"
                onClick={() => {
                  const room = activeRoomRef.current;
                  const uid = authUserRef.current?.id;
                  if (room && uid) {
                    void roomService.leaveRoom(room.roomCode, uid);
                  }
                  activeRoomRef.current = null;
                  setActiveRoom(null);
                  clearBotTimer();
                  clearSocialTimers();
                  runIdRef.current += 1;
                  setMobileChatOpen(false);
                  setEmoteTrayOpen(false);
                  setSocialPopoverPlayerId(null);
                  setManualVoicePill(null);
                  setTradeBuilderTargetId(null);
                  setIncomingTrade(null);
                  setSocialToast(null);
                  setConfirmExitOpen(false);
                  setScreen('title');
                }}
                className="arcade-btn arcade-btn-coral rounded-xl py-2.5 text-xs font-black"
              >
                {t.exitGame}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Game Over / Podium Modal */}
      {screen === 'gameover' && (
        <GameOverModal
          rankings={rankings}
          winReason={winReason}
          maxRounds={maxRounds}
          isOnline={isOnlineMatch}
          isHost={Boolean(activeRoom && authUser && activeRoom.hostUserId === authUser.id)}
          onRematch={() => void handleOnlineRematch()}
          onPlayAgain={() => startNewGame(false, lastMatchMode === 'online' ? 'bot' : lastMatchMode)}
          onBackToMenu={() => {
            const room = activeRoomRef.current;
            const uid = authUserRef.current?.id;
            if (room && uid) {
              void roomService.leaveRoom(room.roomCode, uid);
            }
            activeRoomRef.current = null;
            setActiveRoom(null);
            clearBotTimer();
            clearSocialTimers();
            runIdRef.current += 1;
            setMobileChatOpen(false);
            setEmoteTrayOpen(false);
            setSocialPopoverPlayerId(null);
            setManualVoicePill(null);
            setTradeBuilderTargetId(null);
            setIncomingTrade(null);
            setSocialToast(null);
            setScreen('title');
          }}
        />
      )}
      {/* Global Auth / Rank / Session Toast */}
      {authToast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed top-4 left-1/2 -translate-x-1/2 z-[90] pointer-events-none px-3 w-full max-w-[380px] flex justify-center"
        >
          <div className="arcade-pill-cream rounded-full px-4 py-2 text-xs font-black text-[#3b2109] text-center">
            {authToast}
          </div>
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <LanguageProvider>
      <ThemeProvider>
        <AuthProvider>
          <BackHandlerProvider>
            <GameShell />
          </BackHandlerProvider>
        </AuthProvider>
      </ThemeProvider>
    </LanguageProvider>
  );
}
