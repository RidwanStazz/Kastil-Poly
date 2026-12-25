/**
 * Universal iOS-safe Walkie-Talkie Voice Player:
 * - Global AudioContext + <audio playsInline> singleton unlock on first user gesture
 * - Layer 1: AudioContext.decodeAudioData -> BufferSource (bypasses iOS polling autoplay lock)
 * - Layer 2: Singleton <audio playsInline> fallback
 * - Layer 3: Prominent "Tap to Enable & Play Voice" fallback with preserved FIFO queue
 * - FIFO playback queue with ~150ms gap between clips (never cuts off active speaker)
 */

export interface VoicePlaybackItem {
  id: string;
  senderId: number;
  senderName: string;
  senderAvatar: string;
  senderColor: string;
  audioData: string;
  durationMs?: number;
}

export interface VoicePlayerSnapshot {
  playingId: string | null;
  activeItem: VoicePlaybackItem | null;
  speakingPlayerId: number | null;
  progress: number;
  blockedItem: VoicePlaybackItem | null;
  queueLength: number;
}

export const VOICE_QUEUE_GAP_MS = 150;

const SILENT_WAV_DATA_URI =
  'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA';

/**
 * Pure FIFO queue manager (decoupled for fast deterministic unit testing).
 */
export class VoiceQueueManager<T extends { id: string }> {
  private queue: T[] = [];
  private current: T | null = null;

  public enqueue(item: T): boolean {
    if (this.current?.id === item.id) return false;
    if (this.queue.some((q) => q.id === item.id)) return false;
    this.queue.push(item);
    return true;
  }

  public prependFront(item: T): void {
    if (this.current?.id === item.id) {
      this.current = null;
    }
    this.queue = [item, ...this.queue.filter((q) => q.id !== item.id)];
  }

  public shiftNext(): T | null {
    const next = this.queue.shift() ?? null;
    this.current = next;
    return next;
  }

  public finishCurrent(): void {
    this.current = null;
  }

  public getCurrent(): T | null {
    return this.current;
  }

  public peek(): T | null {
    return this.queue[0] ?? null;
  }

  public size(): number {
    return this.queue.length;
  }

  public clear(): void {
    this.queue = [];
    this.current = null;
  }
}

export async function audioDataToArrayBuffer(audioData: string): Promise<ArrayBuffer> {
  if (audioData.startsWith('data:')) {
    const base64Marker = ';base64,';
    const idx = audioData.indexOf(base64Marker);
    if (idx !== -1) {
      const b64 = audioData.slice(idx + base64Marker.length);
      const binary = atob(b64);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) {
        bytes[i] = binary.charCodeAt(i);
      }
      return bytes.buffer;
    }
  }
  const res = await fetch(audioData);
  return res.arrayBuffer();
}

function decodeAudioBufferCompat(ctx: AudioContext, buffer: ArrayBuffer): Promise<AudioBuffer> {
  return new Promise((resolve, reject) => {
    try {
      // Safari / WebKit mutates or detaches the passed buffer, so slice a copy
      const copy = buffer.slice(0);
      const maybePromise = ctx.decodeAudioData(
        copy,
        (decoded) => resolve(decoded),
        (err) => reject(err ?? new Error('decodeAudioData failed'))
      );
      if (maybePromise && typeof maybePromise.then === 'function') {
        maybePromise.then(resolve).catch(reject);
      }
    } catch (err) {
      reject(err);
    }
  });
}

type SnapshotListener = (snapshot: VoicePlayerSnapshot) => void;

class UniversalVoicePlayer {
  private ctx: AudioContext | null = null;
  private audioEl: HTMLAudioElement | null = null;
  private activeSource: AudioBufferSourceNode | null = null;
  private activeElementPlaying = false;
  private unlockListenersInstalled = false;
  private elUnlocked = false;
  private ctxUnlocked = false;

  private queueMgr = new VoiceQueueManager<VoicePlaybackItem>();
  private blockedItem: VoicePlaybackItem | null = null;
  private progress = 0;
  private progressTimer: number | null = null;
  private gapTimer: number | null = null;
  private playbackToken = 0;
  private listeners = new Set<SnapshotListener>();

  public subscribe(listener: SnapshotListener): () => void {
    this.listeners.add(listener);
    listener(this.getSnapshot());
    return () => {
      this.listeners.delete(listener);
    };
  }

  public getSnapshot(): VoicePlayerSnapshot {
    const cur = this.queueMgr.getCurrent();
    return {
      playingId: cur?.id ?? null,
      activeItem: cur,
      speakingPlayerId: cur?.senderId ?? this.blockedItem?.senderId ?? null,
      progress: this.progress,
      blockedItem: this.blockedItem,
      queueLength: this.queueMgr.size(),
    };
  }

  private emit(): void {
    const snap = this.getSnapshot();
    this.listeners.forEach((fn) => fn(snap));
  }

  private ensureAudioContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    try {
      const Ctx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctx) return null;
      if (!this.ctx) {
        this.ctx = new Ctx();
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  private ensureAudioElement(): HTMLAudioElement | null {
    if (typeof window === 'undefined' || typeof document === 'undefined') return null;
    if (!this.audioEl) {
      const el = document.createElement('audio');
      (el as HTMLAudioElement & { playsInline?: boolean }).playsInline = true;
      el.setAttribute('playsinline', '');
      el.setAttribute('webkit-playsinline', 'true');
      el.preload = 'auto';
      this.audioEl = el;
    }
    return this.audioEl;
  }

  /**
   * Unlocks both the global AudioContext and singleton <audio playsInline> element
   * synchronously during a user touch/click gesture.
   */
  public unlockAudio(): void {
    const ctx = this.ensureAudioContext();
    if (ctx) {
      try {
        if (ctx.state === 'suspended') {
          void ctx.resume().then(() => {
            if (ctx.state === 'running') {
              this.ctxUnlocked = true;
              this.maybeTeardownUnlockListeners();
            }
          });
        }
        const silentBuf = ctx.createBuffer(1, 1, 22050);
        const src = ctx.createBufferSource();
        src.buffer = silentBuf;
        src.connect(ctx.destination);
        src.start(0);
        if (ctx.state === 'running') {
          this.ctxUnlocked = true;
        }
      } catch {
        // Ignore AudioContext unlock errors
      }
    }

    const el = this.ensureAudioElement();
    if (el && !this.elUnlocked && !this.activeElementPlaying) {
      try {
        const prevVol = el.volume;
        el.volume = 0;
        el.src = SILENT_WAV_DATA_URI;
        const p = el.play();
        if (p && typeof p.then === 'function') {
          p.then(() => {
            try {
              el.pause();
              el.currentTime = 0;
            } catch {
              // ignore
            }
            el.volume = prevVol || 1;
            this.elUnlocked = true;
            this.maybeTeardownUnlockListeners();
          }).catch(() => {
            el.volume = prevVol || 1;
          });
        } else {
          el.volume = prevVol || 1;
          this.elUnlocked = true;
        }
      } catch {
        // Ignore HTMLAudioElement unlock error
      }
    }

    this.maybeTeardownUnlockListeners();
  }

  private onFirstGesture = (): void => {
    this.unlockAudio();
  };

  private maybeTeardownUnlockListeners(): void {
    if (!this.unlockListenersInstalled || typeof window === 'undefined') return;
    if (this.ctxUnlocked && this.elUnlocked) {
      window.removeEventListener('touchstart', this.onFirstGesture, true);
      window.removeEventListener('pointerdown', this.onFirstGesture, true);
      window.removeEventListener('click', this.onFirstGesture, true);
      this.unlockListenersInstalled = false;
    }
  }

  public installGlobalUnlock(): void {
    if (typeof window === 'undefined' || this.unlockListenersInstalled) return;
    this.unlockListenersInstalled = true;
    window.addEventListener('touchstart', this.onFirstGesture, { capture: true, passive: true });
    window.addEventListener('pointerdown', this.onFirstGesture, { capture: true, passive: true });
    window.addEventListener('click', this.onFirstGesture, { capture: true, passive: true });
  }

  public enqueueAutoPlay(item: VoicePlaybackItem): void {
    const added = this.queueMgr.enqueue(item);
    if (!added) return;

    if (!this.queueMgr.getCurrent() && !this.blockedItem && this.gapTimer === null) {
      void this.playNextFromQueue();
    } else {
      this.emit();
    }
  }

  public showBlockedPill(item: VoicePlaybackItem): void {
    this.queueMgr.enqueue(item);
    if (!this.blockedItem && !this.queueMgr.getCurrent()) {
      const next = this.queueMgr.shiftNext();
      if (next) {
        this.queueMgr.prependFront(next);
        this.blockedItem = next;
      }
    }
    this.emit();
  }

  public toggleManualPlay(item: VoicePlaybackItem): void {
    this.unlockAudio();
    const cur = this.queueMgr.getCurrent();
    if (cur && cur.id === item.id) {
      this.stopCurrentOnly();
      if (this.queueMgr.size() > 0) {
        this.scheduleNextGap();
      } else {
        this.emit();
      }
      return;
    }

    this.stopCurrentOnly();
    this.blockedItem = null;
    this.queueMgr.prependFront(item);
    void this.playNextFromQueue();
  }

  public unlockAndResumeQueue(): void {
    this.unlockAudio();
    if (this.blockedItem) {
      this.queueMgr.prependFront(this.blockedItem);
      this.blockedItem = null;
    }
    if (!this.queueMgr.getCurrent()) {
      void this.playNextFromQueue();
    } else {
      this.emit();
    }
  }

  public stopAll(): void {
    this.playbackToken += 1;
    this.clearTimers();
    this.stopActiveAudioNodes();
    this.queueMgr.clear();
    this.blockedItem = null;
    this.progress = 0;
    this.emit();
  }

  private stopCurrentOnly(): void {
    this.playbackToken += 1;
    this.clearTimers();
    this.stopActiveAudioNodes();
    this.queueMgr.finishCurrent();
    this.progress = 0;
  }

  private clearTimers(): void {
    if (this.progressTimer !== null) {
      window.clearInterval(this.progressTimer);
      this.progressTimer = null;
    }
    if (this.gapTimer !== null) {
      window.clearTimeout(this.gapTimer);
      this.gapTimer = null;
    }
  }

  private stopActiveAudioNodes(): void {
    if (this.activeSource) {
      try {
        this.activeSource.onended = null;
        this.activeSource.stop();
        this.activeSource.disconnect();
      } catch {
        // ignore
      }
      this.activeSource = null;
    }
    if (this.audioEl && this.activeElementPlaying) {
      try {
        this.audioEl.onended = null;
        this.audioEl.onerror = null;
        this.audioEl.ontimeupdate = null;
        this.audioEl.pause();
        this.audioEl.currentTime = 0;
      } catch {
        // ignore
      }
      this.activeElementPlaying = false;
    }
  }

  private scheduleNextGap(): void {
    if (this.gapTimer !== null) window.clearTimeout(this.gapTimer);
    this.gapTimer = window.setTimeout(() => {
      this.gapTimer = null;
      void this.playNextFromQueue();
    }, VOICE_QUEUE_GAP_MS);
  }

  private async playNextFromQueue(): Promise<void> {
    if (this.queueMgr.getCurrent()) return;
    const item = this.queueMgr.shiftNext();
    if (!item) {
      this.progress = 0;
      this.emit();
      return;
    }

    const token = ++this.playbackToken;
    this.blockedItem = null;
    this.progress = 0;
    this.emit();

    const outcome = await this.playItemTwoLayer(item, token);
    if (token !== this.playbackToken) return;

    if (outcome === 'blocked') {
      // Preserve item at head of FIFO queue until user taps "Ketuk untuk Aktifkan & Putar Suara"
      this.queueMgr.prependFront(item);
      this.blockedItem = item;
      this.progress = 0;
      this.emit();
      return;
    }

    // Completed or errored cleanly -> advance to next queued item after ~150ms gap
    this.queueMgr.finishCurrent();
    this.progress = 0;
    this.emit();
    if (this.queueMgr.size() > 0) {
      this.scheduleNextGap();
    }
  }

  private async playItemTwoLayer(
    item: VoicePlaybackItem,
    token: number
  ): Promise<'ended' | 'blocked' | 'error'> {
    // Layer 1: Global AudioContext.decodeAudioData -> BufferSource
    const ctxResult = await this.tryPlayWithAudioContext(item, token);
    if (token !== this.playbackToken) return 'ended';
    if (ctxResult === 'ended') return 'ended';

    // Layer 2: Singleton <audio playsInline> element
    const elResult = await this.tryPlayWithSingletonElement(item, token);
    if (token !== this.playbackToken) return 'ended';
    return elResult;
  }

  private async tryPlayWithAudioContext(
    item: VoicePlaybackItem,
    token: number
  ): Promise<'ended' | 'fallback'> {
    const ctx = this.ensureAudioContext();
    if (!ctx) return 'fallback';

    try {
      if (ctx.state === 'suspended') {
        await ctx.resume();
      }
    } catch {
      return 'fallback';
    }

    if (token !== this.playbackToken) return 'ended';
    if (ctx.state !== 'running') {
      return 'fallback';
    }

    let decoded: AudioBuffer;
    try {
      const arrayBuf = await audioDataToArrayBuffer(item.audioData);
      if (token !== this.playbackToken) return 'ended';
      decoded = await decodeAudioBufferCompat(ctx, arrayBuf);
    } catch {
      return 'fallback';
    }

    if (token !== this.playbackToken) return 'ended';
    if (ctx.state !== 'running') {
      return 'fallback';
    }

    return new Promise<'ended' | 'fallback'>((resolve) => {
      try {
        const source = ctx.createBufferSource();
        source.buffer = decoded;
        source.connect(ctx.destination);
        this.activeSource = source;

        const durationSec = Math.max(0.15, decoded.duration || (item.durationMs ?? 1000) / 1000);
        const startCtxTime = ctx.currentTime;

        if (this.progressTimer !== null) window.clearInterval(this.progressTimer);
        this.progressTimer = window.setInterval(() => {
          if (token !== this.playbackToken) return;
          const elapsedSec = Math.max(0, ctx.currentTime - startCtxTime);
          this.progress = Math.min(1, elapsedSec / durationSec);
          this.emit();
        }, 65);

        source.onended = () => {
          if (this.progressTimer !== null) {
            window.clearInterval(this.progressTimer);
            this.progressTimer = null;
          }
          if (this.activeSource === source) {
            this.activeSource = null;
          }
          this.progress = 1;
          resolve('ended');
        };

        source.start(0);
        this.ctxUnlocked = true;
      } catch {
        if (this.progressTimer !== null) {
          window.clearInterval(this.progressTimer);
          this.progressTimer = null;
        }
        this.activeSource = null;
        resolve('fallback');
      }
    });
  }

  private async tryPlayWithSingletonElement(
    item: VoicePlaybackItem,
    token: number
  ): Promise<'ended' | 'blocked' | 'error'> {
    const el = this.ensureAudioElement();
    if (!el) return 'error';

    return new Promise<'ended' | 'blocked' | 'error'>((resolve) => {
      let settled = false;
      const finish = (status: 'ended' | 'blocked' | 'error') => {
        if (settled) return;
        settled = true;
        this.activeElementPlaying = false;
        el.onended = null;
        el.onerror = null;
        el.ontimeupdate = null;
        resolve(status);
      };

      el.ontimeupdate = () => {
        if (token !== this.playbackToken) return;
        if (el.duration && Number.isFinite(el.duration) && el.duration > 0) {
          this.progress = Math.min(1, el.currentTime / el.duration);
          this.emit();
        }
      };

      el.onended = () => {
        this.progress = 1;
        finish('ended');
      };

      el.onerror = () => {
        finish('error');
      };

      try {
        this.activeElementPlaying = true;
        el.volume = 1;
        el.src = item.audioData;
        el.load();
        const playPromise = el.play();
        if (playPromise && typeof playPromise.then === 'function') {
          playPromise
            .then(() => {
              this.elUnlocked = true;
            })
            .catch((err) => {
              const name = err instanceof Error ? err.name : '';
              if (name === 'NotAllowedError' || name === 'AbortError') {
                finish('blocked');
              } else {
                finish('error');
              }
            });
        }
      } catch {
        finish('blocked');
      }
    });
  }
}

export const voicePlayer = new UniversalVoicePlayer();
if (typeof window !== 'undefined') {
  voicePlayer.installGlobalUnlock();
}
