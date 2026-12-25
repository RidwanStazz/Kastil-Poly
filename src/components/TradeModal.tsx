import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeftRight, Check, Handshake, Lock, Minus, Plus, X } from 'lucide-react';
import { BOARD_TILES, formatMoney } from '../data/boardData';
import { TRADE_CONSTANTS, TradeOffer } from '../data/socialData';
import { useLanguage } from '../context/LanguageContext';
import { useTheme } from '../context/ThemeContext';
import { PlayerState, PropertyState } from '../game/rules';
import {
  calculateTradeSideValue,
  getLockedLandmarkProperties,
  getPropertyInvestedValue,
  getTradeableProperties,
} from '../game/trade';
import { CharacterToken3D } from './CharacterToken3D';

interface TradeBuilderModalProps {
  sender: PlayerState;
  target: PlayerState;
  allTargets?: PlayerState[];
  onChangeTarget?: (targetId: number) => void;
  properties: Record<number, PropertyState>;
  tradesRemaining: number;
  onSendOffer: (offer: Omit<TradeOffer, 'id' | 'status' | 'expiresAt'>) => void;
  onClose: () => void;
}

export function TradeBuilderModal({
  sender,
  target,
  allTargets,
  onChangeTarget,
  properties,
  tradesRemaining,
  onSendOffer,
  onClose,
}: TradeBuilderModalProps) {
  const { language, t } = useLanguage();
  const { getTileName, getGroupMeta } = useTheme();
  const [offerCash, setOfferCash] = useState(0);
  const [requestCash, setRequestCash] = useState(0);
  const [offerProps, setOfferProps] = useState<number[]>([]);
  const [requestProps, setRequestProps] = useState<number[]>([]);
  const [warning, setWarning] = useState<string | null>(null);

  // Reset target's selections when switching target player
  useEffect(() => {
    setRequestCash(0);
    setRequestProps([]);
    setWarning(null);
  }, [target.id]);

  const senderTradeable = useMemo(
    () => getTradeableProperties(sender.id, properties),
    [properties, sender.id]
  );
  const senderLocked = useMemo(
    () => getLockedLandmarkProperties(sender.id, properties),
    [properties, sender.id]
  );
  const targetTradeable = useMemo(
    () => getTradeableProperties(target.id, properties),
    [properties, target.id]
  );
  const targetLocked = useMemo(
    () => getLockedLandmarkProperties(target.id, properties),
    [properties, target.id]
  );

  const maxSenderCash = Math.max(0, Math.floor(sender.cash / 5) * 5);
  const maxTargetCash = Math.max(0, Math.floor(target.cash / 5) * 5);

  const offerEstimate = useMemo(
    () => calculateTradeSideValue(offerCash, offerProps, properties),
    [offerCash, offerProps, properties]
  );
  const requestEstimate = useMemo(
    () => calculateTradeSideValue(requestCash, requestProps, properties),
    [properties, requestCash, requestProps]
  );

  const toggleProp = (
    tileIdx: number,
    list: number[],
    setter: React.Dispatch<React.SetStateAction<number[]>>
  ) => {
    setWarning(null);
    setter(list.includes(tileIdx) ? list.filter((i) => i !== tileIdx) : [...list, tileIdx]);
  };

  const adjustCash = (
    current: number,
    delta: number,
    max: number,
    setter: (v: number) => void
  ) => {
    setWarning(null);
    setter(Math.max(0, Math.min(max, current + delta)));
  };

  const handleSubmit = () => {
    if (tradesRemaining <= 0) {
      setWarning(t.tradeLimitReached);
      return;
    }
    const hasContent =
      offerCash > 0 || requestCash > 0 || offerProps.length > 0 || requestProps.length > 0;
    if (!hasContent) {
      setWarning(t.tradeEmptyWarning);
      return;
    }
    onSendOffer({
      fromPlayerId: sender.id,
      toPlayerId: target.id,
      offerCash,
      offerPropertyIds: offerProps,
      requestCash,
      requestPropertyIds: requestProps,
    });
  };

  const renderSide = (
    owner: PlayerState,
    title: string,
    cash: number,
    maxCash: number,
    setCash: (v: number) => void,
    selectedIds: number[],
    setSelectedIds: React.Dispatch<React.SetStateAction<number[]>>,
    tradeable: number[],
    locked: number[],
    estimate: number,
    accentClass: string
  ) => (
    <div className="arcade-card flex flex-col rounded-2xl p-3 min-w-0">
      <div className="flex items-center justify-between gap-2 pb-2 mb-2 border-b-2 border-amber-200">
        <div className="flex items-center gap-1.5 min-w-0">
          <div
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 border-white shadow overflow-hidden"
            style={{
              background: `radial-gradient(circle at 30% 30%, ${owner.lightColor}, ${owner.color} 80%)`,
            }}
          >
            <CharacterToken3D avatar={owner.avatar} size="xs" portraitOnly />
          </div>
          <span className="truncate text-xs font-black text-[#3b2109]">{title}</span>
        </div>
        <span className={`font-mono text-[10.5px] font-black shrink-0 ${accentClass}`}>
          {formatMoney(estimate)}
        </span>
      </div>

      {/* Cash controls */}
      <div className="mb-2.5">
        <div className="flex items-center justify-between text-[10px] font-bold text-[#6a3f15] mb-1">
          <span>{t.tradeCashLabel}</span>
          <span className="font-mono font-black text-emerald-700">
            {formatMoney(cash)} / {formatMoney(owner.cash)}
          </span>
        </div>
        <input
          type="range"
          min={0}
          max={maxCash}
          step={10}
          value={cash}
          disabled={maxCash <= 0}
          aria-label={`${title} ${t.tradeCashLabel}`}
          onChange={(e) => {
            setWarning(null);
            setCash(Number(e.target.value));
          }}
          className="w-full accent-amber-500 cursor-pointer"
        />
        <div className="mt-1.5 grid grid-cols-3 gap-1">
          <button
            type="button"
            disabled={cash <= 0}
            onClick={() => adjustCash(cash, -TRADE_CONSTANTS.QUICK_CASH_STEP, maxCash, setCash)}
            className="arcade-btn arcade-btn-cream flex items-center justify-center gap-0.5 rounded-lg py-1 text-[10px] font-black disabled:opacity-40"
          >
            <Minus className="h-2.5 w-2.5" />
            <span>50K</span>
          </button>
          <button
            type="button"
            disabled={cash >= maxCash}
            onClick={() => adjustCash(cash, TRADE_CONSTANTS.QUICK_CASH_STEP, maxCash, setCash)}
            className="arcade-btn arcade-btn-emerald flex items-center justify-center gap-0.5 rounded-lg py-1 text-[10px] font-black disabled:opacity-40"
          >
            <Plus className="h-2.5 w-2.5" />
            <span>50K</span>
          </button>
          <button
            type="button"
            disabled={cash >= maxCash}
            onClick={() => adjustCash(cash, 100, maxCash, setCash)}
            className="arcade-btn arcade-btn-gold flex items-center justify-center gap-0.5 rounded-lg py-1 text-[10px] font-black disabled:opacity-40"
          >
            <Plus className="h-2.5 w-2.5" />
            <span>100K</span>
          </button>
        </div>
      </div>

      {/* Properties */}
      <div className="text-[10px] font-black text-[#6a3f15] mb-1">
        {t.tradePropertiesLabel}
      </div>
      <div className="thin-scroll max-h-[140px] sm:max-h-[175px] overflow-y-auto space-y-1 pr-0.5">
        {tradeable.length === 0 && locked.length === 0 && (
          <p className="text-[10.5px] font-bold text-[#8a5b2c] py-2 text-center">{t.tradeNoProps}</p>
        )}

        {tradeable.map((tileIdx) => {
          const tile = BOARD_TILES[tileIdx];
          const tileCopy = getTileName(tileIdx, language);
          const prop = properties[tileIdx];
          const groupHex = tile.colorGroup ? getGroupMeta(tile.colorGroup, language).hex : '#94a3b8';
          const selected = selectedIds.includes(tileIdx);
          const value = getPropertyInvestedValue(tileIdx, prop?.level ?? 0);

          return (
            <button
              key={tileIdx}
              type="button"
              onClick={() => toggleProp(tileIdx, selectedIds, setSelectedIds)}
              className={`w-full flex items-center justify-between gap-2 rounded-xl border-2 px-2 py-1.5 text-left transition ${
                selected
                  ? 'border-amber-600 bg-amber-200/90 text-[#3b2109]'
                  : 'border-amber-200 bg-white text-[#5a3514] hover:bg-amber-50'
              }`}
            >
              <div className="flex items-center gap-1.5 min-w-0">
                <span
                  className="h-2.5 w-2.5 rounded-full border border-black/20 shrink-0"
                  style={{ backgroundColor: groupHex }}
                />
                <span className="truncate text-[11px] font-black">{tileCopy.name}</span>
                {prop && prop.level > 0 && (
                  <span className="text-[9px] font-mono font-black text-amber-800 shrink-0">
                    Lv.{prop.level}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <span className="font-mono text-[9.5px] font-bold text-[#7c4d1e]">{formatMoney(value)}</span>
                {selected && <Check className="h-3.5 w-3.5 text-amber-800" />}
              </div>
            </button>
          );
        })}

        {locked.map((tileIdx) => {
          const tile = BOARD_TILES[tileIdx];
          const tileCopy = getTileName(tileIdx, language);
          const groupHex = tile.colorGroup ? getGroupMeta(tile.colorGroup, language).hex : '#94a3b8';
          return (
            <div
              key={tileIdx}
              title={t.tradeLandmarkLocked}
              className="w-full flex items-center justify-between gap-2 rounded-xl border border-amber-300/60 bg-amber-100/60 px-2 py-1.5 opacity-65"
            >
              <div className="flex items-center gap-1.5 min-w-0">
                <span
                  className="h-2.5 w-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: groupHex }}
                />
                <span className="truncate text-[11px] font-bold text-[#6a3f15]">
                  {tileCopy.name}
                </span>
              </div>
              <span className="inline-flex items-center gap-0.5 text-[9px] font-black text-amber-900 shrink-0">
                <Lock className="h-2.5 w-2.5" />
                Lv.4
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-3 sm:p-4 overflow-y-auto"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={t.tradeTitle}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="arcade-modal flex flex-col w-full max-w-[610px] max-h-[90dvh] rounded-[28px] p-4 sm:p-5 overflow-hidden"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-2 pb-3 border-b-2 border-amber-200 shrink-0">
          <div>
            <div className="flex items-center gap-2">
              <Handshake className="h-5 w-5 text-amber-700" />
              <h2 className="text-base font-black text-[#3b2109]">{t.tradeTitle}</h2>
            </div>
            <p className="text-[11px] text-amber-800 mt-0.5 font-black">
              {t.tradeRemainingLabel(Math.max(0, tradesRemaining))}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="arcade-btn arcade-btn-cream flex h-8 w-8 items-center justify-center rounded-full"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Optional target switcher when 2+ rivals exist */}
        {allTargets && allTargets.length > 1 && onChangeTarget && (
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-2 border-b border-amber-200 shrink-0">
            <span className="text-[10px] font-black text-[#7c4d1e] shrink-0 mr-1">
              {t.tradePickTarget}:
            </span>
            {allTargets.map((cand) => (
              <button
                key={cand.id}
                type="button"
                onClick={() => onChangeTarget(cand.id)}
                className={`shrink-0 inline-flex items-center gap-1.5 rounded-full border-2 px-2.5 py-1 text-[11px] font-black transition ${
                  cand.id === target.id
                    ? 'border-amber-600 bg-amber-200 text-[#3b2109]'
                    : 'border-amber-200 bg-white text-[#6a3f15] hover:bg-amber-50'
                }`}
              >
                <CharacterToken3D avatar={cand.avatar} size="xs" portraitOnly />
                <span>{cand.name}</span>
              </button>
            ))}
          </div>
        )}

        {/* Two-side builder */}
        <div className="thin-scroll flex-1 min-h-0 overflow-y-auto overscroll-contain py-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {renderSide(
              sender,
              t.tradeYourOffer,
              offerCash,
              maxSenderCash,
              setOfferCash,
              offerProps,
              setOfferProps,
              senderTradeable,
              senderLocked,
              offerEstimate,
              'text-emerald-700'
            )}
            {renderSide(
              target,
              t.tradeRequestFrom(target.name),
              requestCash,
              maxTargetCash,
              setRequestCash,
              requestProps,
              setRequestProps,
              targetTradeable,
              targetLocked,
              requestEstimate,
              'text-sky-700'
            )}
          </div>
        </div>

        {/* Fairness / Estimate summary */}
        <div className="rounded-xl bg-amber-100 border-2 border-amber-300 px-3 py-2 flex items-center justify-between gap-2 text-[11px] shrink-0">
          <span className="font-black text-[#6a3f15]">{t.tradeEstimatedLabel}</span>
          <div className="flex items-center gap-2 font-mono font-black">
            <span className="text-emerald-700">{formatMoney(offerEstimate)}</span>
            <ArrowLeftRight className="h-3.5 w-3.5 text-amber-700" />
            <span className="text-sky-700">{formatMoney(requestEstimate)}</span>
          </div>
        </div>

        {warning && (
          <p className="mt-1.5 text-center text-[11px] font-black text-rose-700 shrink-0">
            {warning}
          </p>
        )}

        {/* Footer CTA */}
        <div className="mt-3 flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="arcade-btn arcade-btn-cream rounded-full px-4 py-2.5 text-xs font-black"
          >
            {t.cancel}
          </button>
          <button
            type="button"
            disabled={tradesRemaining <= 0}
            onClick={handleSubmit}
            className="arcade-btn arcade-btn-gold flex-1 flex items-center justify-center gap-1.5 rounded-full py-2.5 text-xs sm:text-sm font-black disabled:opacity-45"
          >
            <Handshake className="h-4 w-4" />
            <span>{t.tradeSendBtn}</span>
          </button>
        </div>
      </div>
    </div>
  );
}

interface IncomingTradeModalProps {
  offer: TradeOffer;
  sender: PlayerState;
  target: PlayerState;
  properties: Record<number, PropertyState>;
  onAccept: () => void;
  onReject: () => void;
}

export function IncomingTradeModal({
  offer,
  sender,
  target,
  properties,
  onAccept,
  onReject,
}: IncomingTradeModalProps) {
  const { language, t } = useLanguage();
  const { getTileName, getGroupMeta } = useTheme();
  const [secondsLeft, setSecondsLeft] = useState(() =>
    Math.max(0, Math.ceil((offer.expiresAt - Date.now()) / 1000))
  );

  useEffect(() => {
    const id = window.setInterval(() => {
      const left = Math.max(0, Math.ceil((offer.expiresAt - Date.now()) / 1000));
      setSecondsLeft(left);
      if (left <= 0) {
        window.clearInterval(id);
      }
    }, 250);
    return () => window.clearInterval(id);
  }, [offer.expiresAt]);

  const progressPct = Math.max(
    0,
    Math.min(100, ((offer.expiresAt - Date.now()) / TRADE_CONSTANTS.OFFER_TIMEOUT_MS) * 100)
  );

  const renderSummaryList = (cash: number, propIds: number[]) => (
    <div className="space-y-1">
      {cash > 0 && (
        <div className="font-mono text-xs font-black text-emerald-700">
          💵 {formatMoney(cash)}
        </div>
      )}
      {propIds.map((idx) => {
        const tile = BOARD_TILES[idx];
        const tileCopy = getTileName(idx, language);
        const prop = properties[idx];
        const hex = tile.colorGroup ? getGroupMeta(tile.colorGroup, language).hex : '#94a3b8';
        return (
          <div key={idx} className="flex items-center gap-1.5 text-[11px] font-black text-[#3b2109]">
            <span className="h-2.5 w-2.5 rounded-full border border-black/20 shrink-0" style={{ backgroundColor: hex }} />
            <span className="truncate">{tileCopy.name}</span>
            {prop && prop.level > 0 && (
              <span className="text-[9.5px] font-mono text-amber-800">Lv.{prop.level}</span>
            )}
          </div>
        );
      })}
      {cash === 0 && propIds.length === 0 && (
        <div className="text-[11px] font-bold text-[#8a5b2c]">—</div>
      )}
    </div>
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-3 sm:p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label={t.tradeIncomingTitle}
    >
      <div className="arcade-modal flex flex-col w-full max-w-[385px] max-h-[90dvh] rounded-[28px] p-4 sm:p-5 overflow-hidden">
        <div className="flex items-center justify-between gap-2 mb-1 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <Handshake className="h-5 w-5 text-amber-700 shrink-0" />
            <h2 className="text-base font-black text-[#3b2109] truncate">{t.tradeIncomingTitle}</h2>
          </div>
          <span className="rounded-full bg-amber-200 border-2 border-amber-500 px-2.5 py-0.5 font-mono text-xs font-black text-amber-900 tabular-nums shrink-0">
            {secondsLeft}s
          </span>
        </div>

        <p className="text-xs font-bold text-[#6a3f15] mb-2.5 shrink-0">
          {t.tradeIncomingDesc(sender.name, target.name)}
        </p>

        {/* Countdown bar */}
        <div className="h-2 w-full rounded-full bg-amber-200 overflow-hidden mb-3 border border-amber-400 shrink-0">
          <div
            className="h-full bg-gradient-to-r from-amber-500 to-rose-500 transition-all duration-200"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain thin-scroll mb-4">
          <div className="arcade-card grid grid-cols-[1fr_auto_1fr] items-start gap-2 rounded-2xl p-3">
            <div className="min-w-0">
              <div className="flex items-center gap-1 text-[10px] font-black text-[#6a3f15] mb-1.5 truncate">
                <CharacterToken3D avatar={sender.avatar} size="xs" portraitOnly />
                <span className="truncate">{sender.name}</span>
              </div>
              {renderSummaryList(offer.offerCash, offer.offerPropertyIds)}
            </div>
            <ArrowLeftRight className="h-4 w-4 text-amber-700 mt-5 shrink-0" />
            <div className="min-w-0">
              <div className="flex items-center gap-1 text-[10px] font-black text-[#6a3f15] mb-1.5 truncate">
                <CharacterToken3D avatar={target.avatar} size="xs" portraitOnly />
                <span className="truncate">{target.name}</span>
              </div>
              {renderSummaryList(offer.requestCash, offer.requestPropertyIds)}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onReject}
            className="arcade-btn arcade-btn-coral rounded-full py-2.5 text-xs font-black"
          >
            {t.tradeRejectBtn}
          </button>
          <button
            type="button"
            onClick={onAccept}
            className="arcade-btn arcade-btn-emerald rounded-full py-2.5 text-xs font-black"
          >
            {t.tradeAcceptBtn}
          </button>
        </div>
      </div>
    </div>
  );
}
