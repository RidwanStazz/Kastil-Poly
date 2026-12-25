import { VOICE_CONSTANTS } from '../data/socialData';

export type VoiceRecordStatus =
  | 'ok'
  | 'too_short'
  | 'cancelled'
  | 'permission_denied'
  | 'unsupported'
  | 'too_large'
  | 'error';

export interface VoiceRecordResult {
  status: VoiceRecordStatus;
  audioData?: string;
  durationMs?: number;
  mimeType?: string;
}

/**
 * Selects the best supported MediaRecorder MIME type in strict cross-device priority:
 * 1. audio/mp4 (iOS Safari + modern Android/Web)
 * 2. audio/webm;codecs=opus (Android Chrome + Desktop Chrome/Firefox)
 * 3. audio/webm
 * 4. '' (browser default)
 */
export function selectSupportedAudioMime(
  isTypeSupported?: (mime: string) => boolean
): string {
  const checker =
    isTypeSupported ??
    (typeof MediaRecorder !== 'undefined' && typeof MediaRecorder.isTypeSupported === 'function'
      ? (m: string) => MediaRecorder.isTypeSupported(m)
      : () => false);

  for (const mime of VOICE_CONSTANTS.MIME_PRIORITY) {
    if (!mime) return '';
    try {
      if (checker(mime)) return mime;
    } catch {
      // Skip unsupported MIME query error
    }
  }
  return '';
}

/** Format milliseconds as compact voice duration string (e.g., 4200 -> "0:04"). */
export function formatVoiceDuration(ms: number): string {
  const clamped = Math.max(0, Math.round(ms / 1000));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

/** Format epoch timestamp as HH:mm in local device time. */
export function formatTimeHHMM(timestamp: number): string {
  const d = new Date(timestamp);
  const hh = d.getHours().toString().padStart(2, '0');
  const mm = d.getMinutes().toString().padStart(2, '0');
  return `${hh}:${mm}`;
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Failed to encode audio'));
      }
    };
    reader.onerror = () => reject(reader.error ?? new Error('FileReader error'));
    reader.readAsDataURL(blob);
  });
}

function stopMediaStream(stream: MediaStream | null): void {
  if (!stream) return;
  try {
    stream.getTracks().forEach((track) => {
      try {
        track.stop();
      } catch {
        // Ignore individual track stop error
      }
    });
  } catch {
    // Ignore stream cleanup error
  }
}

/**
 * Push-to-Talk audio recorder controller.
 * Always stops all microphone tracks immediately on stop, cancel, or error.
 */
export class VoiceRecorderController {
  private stream: MediaStream | null = null;
  private recorder: MediaRecorder | null = null;
  private chunks: BlobPart[] = [];
  private startedAt = 0;
  private cancelled = false;
  private active = false;
  private mimeType = '';
  private maxTimer: number | null = null;
  private stopResolver: ((res: VoiceRecordResult) => void) | null = null;
  private onAutoStop: ((res: VoiceRecordResult) => void) | null = null;

  public isRecording(): boolean {
    return this.active;
  }

  public getElapsedMs(): number {
    if (!this.active || this.startedAt <= 0) return 0;
    return Math.min(VOICE_CONSTANTS.MAX_DURATION_MS, Math.max(0, Date.now() - this.startedAt));
  }

  public async start(onAutoStop?: (res: VoiceRecordResult) => void): Promise<VoiceRecordStatus> {
    if (this.active) return 'ok';
    if (
      typeof window === 'undefined' ||
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices ||
      typeof navigator.mediaDevices.getUserMedia !== 'function' ||
      typeof MediaRecorder === 'undefined'
    ) {
      return 'unsupported';
    }

    this.onAutoStop = onAutoStop ?? null;
    this.cancelled = false;
    this.chunks = [];

    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch (err) {
      const name = err instanceof Error ? err.name : '';
      if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
        return 'permission_denied';
      }
      return 'error';
    }

    // Abort if cancelled while waiting for permission dialog
    if (this.cancelled) {
      stopMediaStream(stream);
      return 'cancelled';
    }

    this.stream = stream;
    this.mimeType = selectSupportedAudioMime();

    try {
      const options: MediaRecorderOptions = {
        audioBitsPerSecond: VOICE_CONSTANTS.AUDIO_BITS_PER_SECOND,
      };
      if (this.mimeType) options.mimeType = this.mimeType;
      const recorder = new MediaRecorder(stream, options);
      this.recorder = recorder;
      this.active = true;
      this.startedAt = Date.now();

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          this.chunks.push(ev.data);
        }
      };

      recorder.onstop = () => {
        const elapsed = Date.now() - this.startedAt;
        const wasCancelled = this.cancelled;
        const chosenMime = this.mimeType || recorder.mimeType || 'audio/webm';
        const capturedChunks = this.chunks.slice();

        this.cleanupTracksAndTimers();

        const finalize = async (): Promise<VoiceRecordResult> => {
          if (wasCancelled) return { status: 'cancelled' };
          if (elapsed < VOICE_CONSTANTS.MIN_DURATION_MS) return { status: 'too_short' };
          const blob = new Blob(capturedChunks, { type: chosenMime });
          if (blob.size === 0) return { status: 'too_short' };
          try {
            const dataUrl = await blobToDataUrl(blob);
            if (dataUrl.length > VOICE_CONSTANTS.MAX_DATA_URL_BYTES) {
              return { status: 'too_large' };
            }
            return {
              status: 'ok',
              audioData: dataUrl,
              durationMs: Math.min(VOICE_CONSTANTS.MAX_DURATION_MS, Math.max(400, elapsed)),
              mimeType: chosenMime,
            };
          } catch {
            return { status: 'error' };
          }
        };

        void finalize().then((res) => {
          if (this.stopResolver) {
            const resolver = this.stopResolver;
            this.stopResolver = null;
            resolver(res);
          } else if (this.onAutoStop) {
            const cb = this.onAutoStop;
            this.onAutoStop = null;
            cb(res);
          }
        });
      };

      recorder.onerror = () => {
        this.cleanupTracksAndTimers();
        if (this.stopResolver) {
          const resolver = this.stopResolver;
          this.stopResolver = null;
          resolver({ status: 'error' });
        }
      };

      recorder.start(150);

      this.maxTimer = window.setTimeout(() => {
        if (this.active && this.recorder && this.recorder.state !== 'inactive') {
          try {
            this.recorder.stop();
          } catch {
            this.cleanupTracksAndTimers();
          }
        }
      }, VOICE_CONSTANTS.MAX_DURATION_MS);

      return 'ok';
    } catch {
      this.cleanupTracksAndTimers();
      return 'error';
    }
  }

  public stop(): Promise<VoiceRecordResult> {
    if (!this.active || !this.recorder) {
      this.cleanupTracksAndTimers();
      return Promise.resolve({ status: 'cancelled' });
    }
    if (this.recorder.state === 'inactive') {
      this.cleanupTracksAndTimers();
      return Promise.resolve({ status: 'too_short' });
    }
    return new Promise<VoiceRecordResult>((resolve) => {
      this.stopResolver = resolve;
      try {
        this.recorder?.stop();
      } catch {
        this.stopResolver = null;
        this.cleanupTracksAndTimers();
        resolve({ status: 'error' });
      }
    });
  }

  public cancel(): void {
    this.cancelled = true;
    this.onAutoStop = null;
    if (this.recorder && this.recorder.state !== 'inactive') {
      try {
        this.recorder.stop();
        return;
      } catch {
        // Fall through to hard cleanup
      }
    }
    this.cleanupTracksAndTimers();
  }

  private cleanupTracksAndTimers(): void {
    this.active = false;
    this.startedAt = 0;
    if (this.maxTimer !== null) {
      window.clearTimeout(this.maxTimer);
      this.maxTimer = null;
    }
    stopMediaStream(this.stream);
    this.stream = null;
    this.recorder = null;
    this.chunks = [];
  }
}
