import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Mic, X } from 'lucide-react';
import { VOICE_CONSTANTS } from '../data/socialData';
import { useLanguage } from '../context/LanguageContext';
import {
  VoiceRecorderController,
  VoiceRecordResult,
} from '../utils/voiceRecorder';

interface VoicePTTButtonProps {
  variant: 'dock' | 'desktop' | 'mini';
  disabled?: boolean;
  enableKeyboardShortcut?: boolean;
  onVoiceReady: (payload: { audioData: string; durationMs: number }) => void;
  onNotice: (message: string) => void;
}

const EQ_DELAYS = ['0ms', '140ms', '280ms', '90ms', '210ms'];

function isTypingElement(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName.toLowerCase();
  if (tag === 'input' || tag === 'textarea' || tag === 'select') return true;
  return target.isContentEditable;
}

export function VoicePTTButton({
  variant,
  disabled = false,
  enableKeyboardShortcut = false,
  onVoiceReady,
  onNotice,
}: VoicePTTButtonProps) {
  const { t } = useLanguage();
  const [recording, setRecording] = useState(false);
  const [elapsedMs, setElapsedMs] = useState(0);

  const recorderRef = useRef<VoiceRecorderController | null>(null);
  const tickRef = useRef<number | null>(null);
  const pointerActiveRef = useRef(false);
  const keyActiveRef = useRef(false);
  const pressStartRef = useRef(0);
  const startingRef = useRef(false);
  const mountedRef = useRef(true);

  const clearTick = useCallback(() => {
    if (tickRef.current !== null) {
      window.clearInterval(tickRef.current);
      tickRef.current = null;
    }
  }, []);

  const handleResult = useCallback(
    (res: VoiceRecordResult) => {
      if (mountedRef.current) {
        setRecording(false);
        setElapsedMs(0);
      }
      clearTick();

      if (res.status === 'ok' && res.audioData && res.durationMs) {
        onVoiceReady({ audioData: res.audioData, durationMs: res.durationMs });
        return;
      }
      if (res.status === 'too_short') {
        onNotice(t.pttHoldHint);
      } else if (res.status === 'permission_denied') {
        onNotice(t.pttMicDenied);
      } else if (res.status === 'too_large') {
        onNotice(t.pttTooLarge);
      } else if (res.status === 'unsupported' || res.status === 'error') {
        onNotice(t.pttMicError);
      }
    },
    [clearTick, onNotice, onVoiceReady, t.pttHoldHint, t.pttMicDenied, t.pttMicError, t.pttTooLarge]
  );

  const beginRecording = useCallback(async () => {
    if (disabled || startingRef.current || recorderRef.current?.isRecording()) return;
    startingRef.current = true;
    pressStartRef.current = Date.now();

    const ctrl = recorderRef.current ?? new VoiceRecorderController();
    recorderRef.current = ctrl;

    const status = await ctrl.start((autoRes) => {
      pointerActiveRef.current = false;
      keyActiveRef.current = false;
      handleResult(autoRes);
    });
    startingRef.current = false;

    if (!mountedRef.current) {
      ctrl.cancel();
      return;
    }

    if (status === 'permission_denied') {
      pointerActiveRef.current = false;
      keyActiveRef.current = false;
      onNotice(t.pttMicDenied);
      return;
    }
    if (status === 'unsupported' || status === 'error') {
      pointerActiveRef.current = false;
      keyActiveRef.current = false;
      onNotice(t.pttMicError);
      return;
    }
    if (status === 'cancelled') {
      return;
    }

    // If user already released while permission/start resolved
    if (!pointerActiveRef.current && !keyActiveRef.current) {
      const held = Date.now() - pressStartRef.current;
      if (held < VOICE_CONSTANTS.MIN_DURATION_MS) {
        ctrl.cancel();
        onNotice(t.pttHoldHint);
      } else {
        const res = await ctrl.stop();
        handleResult(res);
      }
      return;
    }

    setRecording(true);
    setElapsedMs(0);
    clearTick();
    tickRef.current = window.setInterval(() => {
      if (recorderRef.current) {
        setElapsedMs(recorderRef.current.getElapsedMs());
      }
    }, 80);
  }, [clearTick, disabled, handleResult, onNotice, t.pttHoldHint, t.pttMicDenied, t.pttMicError]);

  const finishRecording = useCallback(async () => {
    if (!recorderRef.current?.isRecording()) {
      const held = Date.now() - pressStartRef.current;
      if (pressStartRef.current > 0 && held < VOICE_CONSTANTS.MIN_DURATION_MS) {
        recorderRef.current?.cancel();
        if (!startingRef.current) {
          onNotice(t.pttHoldHint);
        }
      }
      setRecording(false);
      setElapsedMs(0);
      clearTick();
      return;
    }

    const res = await recorderRef.current.stop();
    handleResult(res);
  }, [clearTick, handleResult, onNotice, t.pttHoldHint]);

  const cancelRecording = useCallback(() => {
    pointerActiveRef.current = false;
    keyActiveRef.current = false;
    pressStartRef.current = 0;
    recorderRef.current?.cancel();
    setRecording(false);
    setElapsedMs(0);
    clearTick();
  }, [clearTick]);

  // Desktop Hold-V keyboard shortcut
  useEffect(() => {
    if (!enableKeyboardShortcut || disabled) return;

    const onKeyDown = (ev: KeyboardEvent) => {
      if (ev.repeat || ev.metaKey || ev.ctrlKey || ev.altKey) return;
      if (ev.key.toLowerCase() !== 'v') return;
      if (isTypingElement(ev.target)) return;
      keyActiveRef.current = true;
      void beginRecording();
    };

    const onKeyUp = (ev: KeyboardEvent) => {
      if (ev.key.toLowerCase() !== 'v') return;
      if (!keyActiveRef.current) return;
      keyActiveRef.current = false;
      void finishRecording();
    };

    const onBlur = () => {
      if (keyActiveRef.current) {
        keyActiveRef.current = false;
        void finishRecording();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [beginRecording, disabled, enableKeyboardShortcut, finishRecording]);

  // Guaranteed track cleanup on unmount
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      clearTick();
      recorderRef.current?.cancel();
    };
  }, [clearTick]);

  const handlePointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (disabled || e.button !== 0) return;
    e.preventDefault();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore capture errors on synthetic events
    }
    pointerActiveRef.current = true;
    void beginRecording();
  };

  const handlePointerEnd = () => {
    if (!pointerActiveRef.current) return;
    pointerActiveRef.current = false;
    void finishRecording();
  };

  const secondsStr = (elapsedMs / 1000).toFixed(1);

  const recordingPill = recording ? (
    <div
      role="status"
      aria-live="polite"
      className="fixed left-1/2 bottom-[78px] md:bottom-6 -translate-x-1/2 z-50 flex items-center gap-3 rounded-full border border-rose-400/60 bg-[#0f172a]/92 px-4 py-2 backdrop-blur-2xl shadow-[0_12px_36px_rgba(244,63,94,0.38)]"
    >
      <span className="relative flex h-3 w-3 shrink-0 items-center justify-center">
        <span className="absolute inset-0 rounded-full bg-rose-500 animate-ping opacity-75" />
        <span className="relative h-2.5 w-2.5 rounded-full bg-rose-400" />
      </span>

      <div className="flex items-end gap-[2px] h-4" aria-hidden="true">
        {EQ_DELAYS.map((delay, i) => (
          <span
            key={i}
            className="animate-eq-bar w-[3px] h-full rounded-full bg-amber-300"
            style={{ animationDelay: delay }}
          />
        ))}
      </div>

      <div className="flex flex-col leading-tight min-w-[76px]">
        <span className="text-[10.5px] font-extrabold text-white">
          {t.pttRecordingLabel}
        </span>
        <span className="font-mono text-[10px] font-bold text-amber-200 tabular-nums">
          {secondsStr}s / 10s
        </span>
      </div>

      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          cancelRecording();
        }}
        aria-label={t.pttCancel}
        className="flex items-center gap-1 rounded-full border border-white/15 bg-white/10 px-2 py-1 text-[10px] font-bold text-slate-200 hover:bg-rose-500/30 hover:text-white active:scale-95 transition"
      >
        <X className="h-3 w-3" />
        <span>{t.pttCancel}</span>
      </button>
    </div>
  ) : null;

  if (variant === 'mini') {
    return (
      <>
        {recordingPill}
        <button
          type="button"
          disabled={disabled}
          onPointerDown={handlePointerDown}
          onPointerUp={handlePointerEnd}
          onPointerCancel={handlePointerEnd}
          onContextMenu={(e) => e.preventDefault()}
          aria-label={t.pttSlotLabel}
          title={t.pttHoldHint}
          style={{ touchAction: 'none', userSelect: 'none' }}
          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border transition select-none ${
            recording
              ? 'bg-rose-500/85 border-rose-300 text-white shadow-[0_0_16px_rgba(244,63,94,0.55)] scale-95'
              : 'bg-white/[0.08] border-white/15 text-amber-200 hover:bg-amber-400/20 hover:border-amber-300/50 active:scale-95'
          } disabled:opacity-40`}
        >
          <Mic className="h-3.5 w-3.5" />
        </button>
      </>
    );
  }

  if (variant === 'desktop') {
    return (
      <>
        {recordingPill}
        <button
          type="button"
          disabled={disabled}
          onPointerDown={handlePointerDown}
          onPointerUp={handlePointerEnd}
          onPointerCancel={handlePointerEnd}
          onContextMenu={(e) => e.preventDefault()}
          aria-label={t.pttSlotLabel}
          title={t.pttKeyboardHint}
          style={{ touchAction: 'none', userSelect: 'none' }}
          className={`glass-panel flex-1 flex items-center justify-center gap-1.5 rounded-xl py-2 px-3 text-xs font-extrabold border transition select-none ${
            recording
              ? 'bg-rose-500/85 border-rose-300 text-white shadow-[0_0_18px_rgba(244,63,94,0.5)] scale-[0.98]'
              : 'border-amber-300/35 text-amber-200 hover:bg-amber-400/15 active:scale-[0.97]'
          } disabled:opacity-40`}
        >
          <Mic className="h-3.5 w-3.5 shrink-0" />
          <span className="truncate">{recording ? `${secondsStr}s / 10s` : `PTT · [V]`}</span>
        </button>
      </>
    );
  }

  // Mobile Bottom Thumb Dock button
  return (
    <>
      {recordingPill}
      <button
        type="button"
        disabled={disabled}
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerEnd}
        onPointerCancel={handlePointerEnd}
        onContextMenu={(e) => e.preventDefault()}
        aria-label={t.pttSlotLabel}
        title={t.pttHoldHint}
        style={{ touchAction: 'none', userSelect: 'none' }}
        className={`glass-panel relative flex h-11 w-11 shrink-0 items-center justify-center rounded-full border transition select-none ${
          recording
            ? 'bg-rose-500/90 border-rose-300 text-white shadow-[0_0_20px_rgba(244,63,94,0.65)] scale-95'
            : 'border-amber-300/40 text-amber-200 hover:bg-amber-400/20 active:scale-95'
        } disabled:opacity-40`}
      >
        <Mic className="h-4.5 w-4.5" />
        <span className="absolute -bottom-0.5 rounded bg-slate-900/95 border border-amber-300/35 px-1 text-[7px] font-bold text-amber-200 uppercase leading-tight">
          {recording ? 'REC' : 'PTT'}
        </span>
      </button>
    </>
  );
}
