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
 * 1. audio/mp4;codecs=mp4a.40.2 (iOS Safari AAC-LC)
 * 2. audio/mp4 (iOS Safari + modern Android/Web)
 * 3. audio/webm;codecs=opus (Android Chrome + Desktop Chrome/Firefox; converted to WAV for iOS)
 * 4. audio/webm
 * 5. '' (browser default)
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

function writeAscii(view: DataView, offset: number, str: string): void {
  for (let i = 0; i < str.length; i++) {
    view.setUint8(offset + i, str.charCodeAt(i));
  }
}

/**
 * Encodes mono Float32 PCM samples (-1..1) into a standard RIFF/WAVE PCM ArrayBuffer.
 */
export function encodePcmToWavBuffer(
  samples: Float32Array,
  sampleRate: number,
  bitDepth: 8 | 16 = 16
): ArrayBuffer {
  const bytesPerSample = bitDepth === 16 ? 2 : 1;
  const dataByteLength = samples.length * bytesPerSample;
  const buffer = new ArrayBuffer(44 + dataByteLength);
  const view = new DataView(buffer);

  writeAscii(view, 0, 'RIFF');
  view.setUint32(4, 36 + dataByteLength, true);
  writeAscii(view, 8, 'WAVE');
  writeAscii(view, 12, 'fmt ');
  view.setUint32(16, 16, true); // PCM chunk size
  view.setUint16(20, 1, true); // PCM format
  view.setUint16(22, 1, true); // Mono
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * bytesPerSample, true); // Byte rate
  view.setUint16(32, bytesPerSample, true); // Block align
  view.setUint16(34, bitDepth, true);
  writeAscii(view, 36, 'data');
  view.setUint32(40, dataByteLength, true);

  let offset = 44;
  if (bitDepth === 16) {
    for (let i = 0; i < samples.length; i++) {
      const clamped = Math.max(-1, Math.min(1, samples[i]));
      view.setInt16(offset, clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff, true);
      offset += 2;
    }
  } else {
    for (let i = 0; i < samples.length; i++) {
      const clamped = Math.max(-1, Math.min(1, samples[i]));
      const u8 = Math.max(0, Math.min(255, Math.round((clamped + 1) * 127.5)));
      view.setUint8(offset, u8);
      offset += 1;
    }
  }

  return buffer;
}

/**
 * Picks optimal mono WAV quality that fits safely inside the Base64 size cap (< 200 KB).
 */
export function chooseWavEncodingParams(
  durationSec: number,
  maxDataUrlBytes: number = VOICE_CONSTANTS.MAX_DATA_URL_BYTES
): { sampleRate: number; bitDepth: 8 | 16 } {
  const safeSec = Math.max(0.25, durationSec);
  const dataPrefixLen = 'data:audio/wav;base64,'.length;
  const fits = (sr: number, bits: 8 | 16) => {
    const rawBytes = 44 + Math.ceil(safeSec * sr) * (bits === 16 ? 2 : 1);
    const estDataUrlBytes = dataPrefixLen + Math.ceil(rawBytes / 3) * 4;
    return estDataUrlBytes <= maxDataUrlBytes;
  };

  if (fits(16000, 16)) return { sampleRate: 16000, bitDepth: 16 };
  if (fits(12000, 16)) return { sampleRate: 12000, bitDepth: 16 };
  return { sampleRate: 12000, bitDepth: 8 };
}

function decodeBufferCompat(ctx: BaseAudioContext, arrayBuf: ArrayBuffer): Promise<AudioBuffer> {
  return new Promise((resolve, reject) => {
    try {
      const copy = arrayBuf.slice(0);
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

async function convertBlobToLightweightWav(blob: Blob): Promise<Blob | null> {
  if (typeof window === 'undefined') return null;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  const OfflineCtx =
    window.OfflineAudioContext ||
    (window as unknown as { webkitOfflineAudioContext?: typeof OfflineAudioContext })
      .webkitOfflineAudioContext;
  if (!Ctx || !OfflineCtx) return null;

  let tempCtx: AudioContext | null = null;
  try {
    tempCtx = new Ctx();
    const rawBuf = await blob.arrayBuffer();
    const decoded = await decodeBufferCompat(tempCtx, rawBuf);
    const { sampleRate, bitDepth } = chooseWavEncodingParams(decoded.duration);
    const frameCount = Math.max(1, Math.ceil(decoded.duration * sampleRate));

    const offline = new OfflineCtx(1, frameCount, sampleRate);
    const source = offline.createBufferSource();
    source.buffer = decoded;
    source.connect(offline.destination);
    source.start(0);

    const rendered = await offline.startRendering();
    const monoSamples = rendered.getChannelData(0);
    const wavBuffer = encodePcmToWavBuffer(monoSamples, sampleRate, bitDepth);
    return new Blob([wavBuffer], { type: 'audio/wav' });
  } catch {
    return null;
  } finally {
    if (tempCtx) {
      try {
        await tempCtx.close();
      } catch {
        // Ignore close error
      }
    }
  }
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
 * Push-to-Talk audio recorder controller (iOS Safari + Android Chrome compatible):
 * - Calls mediaRecorder.start() WITHOUT timeslice (prevents iOS MP4 chunk corruption)
 * - Delays stop() by 280ms tail buffer on release so final word is never clipped
 * - Converts non-MP4 (e.g. Android WebM/Opus) to lightweight Mono WAV for 100% iOS playback
 * - Always stops all microphone tracks inside onstop/cancel/error
 */
export class VoiceRecorderController {
  private stream: MediaStream | null = null;
  private recorder: MediaRecorder | null = null;
  private chunks: BlobPart[] = [];
  private startedAt = 0;
  private cancelled = false;
  private active = false;
  private stopping = false;
  private mimeType = '';
  private maxTimer: number | null = null;
  private tailTimer: number | null = null;
  private stopResolver: ((res: VoiceRecordResult) => void) | null = null;
  private onAutoStop: ((res: VoiceRecordResult) => void) | null = null;

  public isRecording(): boolean {
    return this.active;
  }

  public isStopping(): boolean {
    return this.stopping;
  }

  public getStartedAt(): number {
    return this.startedAt;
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
    this.stopping = false;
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

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          this.chunks.push(ev.data);
        }
      };

      recorder.onstop = () => {
        const elapsed = this.startedAt > 0 ? Date.now() - this.startedAt : 0;
        const wasCancelled = this.cancelled;
        const chosenMime = this.mimeType || recorder.mimeType || 'audio/webm';
        const capturedChunks = this.chunks.slice();

        this.cleanupTracksAndTimers();

        const finalize = async (): Promise<VoiceRecordResult> => {
          if (wasCancelled) return { status: 'cancelled' };
          if (elapsed < VOICE_CONSTANTS.MIN_DURATION_MS) return { status: 'too_short' };

          let finalBlob = new Blob(capturedChunks, { type: chosenMime });
          if (finalBlob.size === 0) return { status: 'too_short' };

          let finalMime = chosenMime;
          const isNativeIosMp4 = chosenMime.toLowerCase().includes('mp4');
          if (!isNativeIosMp4) {
            const wavBlob = await convertBlobToLightweightWav(finalBlob);
            if (wavBlob && wavBlob.size > 44) {
              finalBlob = wavBlob;
              finalMime = 'audio/wav';
            }
          }

          try {
            const dataUrl = await blobToDataUrl(finalBlob);
            if (dataUrl.length > VOICE_CONSTANTS.MAX_DATA_URL_BYTES) {
              return { status: 'too_large' };
            }
            return {
              status: 'ok',
              audioData: dataUrl,
              durationMs: Math.min(VOICE_CONSTANTS.MAX_DURATION_MS, Math.max(350, elapsed)),
              mimeType: finalMime,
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

      // IMPORTANT for iOS WebKit: call start() WITHOUT timeslice interval
      this.startedAt = Date.now();
      recorder.start();

      this.maxTimer = window.setTimeout(() => {
        if (this.active && this.recorder && this.recorder.state !== 'inactive') {
          this.stopping = true;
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
    if (this.stopping && this.stopResolver) {
      return new Promise<VoiceRecordResult>((resolve) => {
        const prev = this.stopResolver;
        this.stopResolver = (res) => {
          prev?.(res);
          resolve(res);
        };
      });
    }
    if (this.recorder.state === 'inactive') {
      this.cleanupTracksAndTimers();
      return Promise.resolve({ status: 'too_short' });
    }

    this.stopping = true;
    return new Promise<VoiceRecordResult>((resolve) => {
      this.stopResolver = resolve;

      const triggerStop = () => {
        this.tailTimer = null;
        if (this.cancelled) {
          if (this.stopResolver) {
            const r = this.stopResolver;
            this.stopResolver = null;
            r({ status: 'cancelled' });
          }
          return;
        }
        if (!this.recorder || this.recorder.state === 'inactive') {
          this.cleanupTracksAndTimers();
          if (this.stopResolver) {
            const r = this.stopResolver;
            this.stopResolver = null;
            r({ status: 'too_short' });
          }
          return;
        }
        try {
          this.recorder.stop();
        } catch {
          this.stopResolver = null;
          this.cleanupTracksAndTimers();
          resolve({ status: 'error' });
        }
      };

      // 280ms tail buffer captures final syllables before stopping MediaRecorder
      if (this.tailTimer !== null) window.clearTimeout(this.tailTimer);
      this.tailTimer = window.setTimeout(triggerStop, VOICE_CONSTANTS.TAIL_BUFFER_MS);
    });
  }

  public cancel(): void {
    this.cancelled = true;
    this.stopping = false;
    this.onAutoStop = null;
    if (this.tailTimer !== null) {
      window.clearTimeout(this.tailTimer);
      this.tailTimer = null;
    }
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
    this.stopping = false;
    this.startedAt = 0;
    if (this.maxTimer !== null) {
      window.clearTimeout(this.maxTimer);
      this.maxTimer = null;
    }
    if (this.tailTimer !== null) {
      window.clearTimeout(this.tailTimer);
      this.tailTimer = null;
    }
    stopMediaStream(this.stream);
    this.stream = null;
    this.recorder = null;
    this.chunks = [];
  }
}
