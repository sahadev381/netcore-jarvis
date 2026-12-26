import type { VoiceLanguage, VoicePersona } from '../types';

export interface VoiceOption {
  id: VoicePersona;
  label: string;
  tone: string;
}

export const VOICE_OPTIONS: VoiceOption[] = [
  { id: 'Charon', label: 'Charon', tone: 'Calm deep executive (Jarvis)' },
  { id: 'Kore', label: 'Kore', tone: 'Crisp & articulate' },
  { id: 'Zephyr', label: 'Zephyr', tone: 'Warm & conversational' },
  { id: 'Puck', label: 'Puck', tone: 'Bright & energetic' },
  { id: 'Fenrir', label: 'Fenrir', tone: 'Bold & authoritative' },
];

export const LANGUAGE_OPTIONS: Array<{ id: VoiceLanguage; label: string }> = [
  { id: 'auto', label: 'Auto (NE / EN)' },
  { id: 'en-US', label: 'English' },
  { id: 'ne-NP', label: 'Nepali mix' },
];

export function cleanTextForSpeech(raw: string): string {
  return raw
    .replace(/^\s*\[(CEO|CTO|COO|CMO|CFO)\]\s*/i, '')
    .replace(/[`*_#>-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read recorded audio.'));
    reader.onloadend = () => {
      const result = String(reader.result ?? '');
      const comma = result.indexOf(',');
      resolve(comma >= 0 ? result.slice(comma + 1) : result);
    };
    reader.readAsDataURL(blob);
  });
}

export async function transcribeAudioBlob(
  blob: Blob,
  languageHint: VoiceLanguage
): Promise<string> {
  const audioBase64 = await blobToBase64(blob);
  const res = await fetch('/api/voice/transcribe', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      audioBase64,
      mimeType: blob.type || 'audio/webm',
      languageHint,
    }),
  });
  const data = (await res.json().catch(() => ({}))) as {
    transcript?: string;
    error?: string;
  };
  if (!res.ok) {
    throw new Error(data.error || `Transcription failed (${res.status}).`);
  }
  return (data.transcript ?? '').trim();
}

export async function synthesizeSpeechUrl(
  text: string,
  voice: VoicePersona,
  languageHint: VoiceLanguage
): Promise<string> {
  const spoken = cleanTextForSpeech(text);
  if (!spoken) {
    throw new Error('No text available to speak.');
  }
  const res = await fetch('/api/voice/speak', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text: spoken, voice, languageHint }),
  });
  const data = (await res.json().catch(() => ({}))) as {
    audioBase64?: string;
    mimeType?: string;
    error?: string;
  };
  if (!res.ok || !data.audioBase64) {
    throw new Error(data.error || `Voice synthesis failed (${res.status}).`);
  }
  const binary = atob(data.audioBase64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  const blob = new Blob([bytes], { type: data.mimeType || 'audio/wav' });
  return URL.createObjectURL(blob);
}

export function pickRecorderMimeType(): string {
  if (typeof MediaRecorder === 'undefined') return '';
  const candidates = [
    'audio/webm;codecs=opus',
    'audio/webm',
    'audio/mp4',
    'audio/ogg;codecs=opus',
    'audio/ogg',
  ];
  for (const type of candidates) {
    if (MediaRecorder.isTypeSupported(type)) return type;
  }
  return '';
}

export interface MicSessionHandle {
  stop: () => Promise<Blob | null>;
  cancel: () => void;
}

/**
 * Starts real microphone capture with AnalyserNode RMS level monitoring
 * and optional hands-free silence detection (auto-stops after the user speaks
 * and then pauses).
 */
export async function startMicSession(opts: {
  autoStopOnSilence: boolean;
  onLevel: (level: number) => void;
  onSilenceDetected?: () => void;
  maxDurationMs?: number;
}): Promise<MicSessionHandle> {
  if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
    throw new Error('Microphone recording is not supported in this browser.');
  }

  const stream = await navigator.mediaDevices.getUserMedia({
    audio: {
      echoCancellation: true,
      noiseSuppression: true,
      autoGainControl: true,
    },
  });

  const mimeType = pickRecorderMimeType();
  const recorder = mimeType
    ? new MediaRecorder(stream, { mimeType })
    : new MediaRecorder(stream);

  const chunks: BlobPart[] = [];
  recorder.ondataavailable = (ev) => {
    if (ev.data && ev.data.size > 0) {
      chunks.push(ev.data);
    }
  };

  // Web Audio RMS amplitude meter for real waveform + orb reactivity
  let audioCtx: AudioContext | null = null;
  let rafId = 0;
  let stopped = false;
  let spokeOnce = false;
  let silenceStartMs = 0;
  const startedAt = performance.now();
  const maxDurationMs = opts.maxDurationMs ?? 20_000;

  try {
    const AudioCtxCtor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    audioCtx = new AudioCtxCtor();
    const source = audioCtx.createMediaStreamSource(stream);
    const analyser = audioCtx.createAnalyser();
    analyser.fftSize = 256;
    source.connect(analyser);
    const samples = new Uint8Array(analyser.fftSize);

    const tick = () => {
      if (stopped) return;
      analyser.getByteTimeDomainData(samples);
      let sum = 0;
      for (let i = 0; i < samples.length; i++) {
        const v = (samples[i] - 128) / 128;
        sum += v * v;
      }
      const rms = Math.sqrt(sum / samples.length);
      const level = Math.min(1, Math.max(0, (rms - 0.01) * 6.5));
      opts.onLevel(level);

      const now = performance.now();
      if (opts.autoStopOnSilence) {
        if (level > 0.14) {
          spokeOnce = true;
          silenceStartMs = 0;
        } else if (spokeOnce) {
          if (silenceStartMs === 0) {
            silenceStartMs = now;
          } else if (now - silenceStartMs > 1350) {
            opts.onSilenceDetected?.();
            return;
          }
        }
      }

      if (now - startedAt > maxDurationMs) {
        opts.onSilenceDetected?.();
        return;
      }

      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
  } catch {
    // Recording still works even if AnalyserNode fails to initialize
  }

  const cleanup = () => {
    stopped = true;
    if (rafId) cancelAnimationFrame(rafId);
    opts.onLevel(0);
    stream.getTracks().forEach((t) => t.stop());
    if (audioCtx && audioCtx.state !== 'closed') {
      void audioCtx.close().catch(() => undefined);
    }
  };

  recorder.start(150);

  return {
    stop: () =>
      new Promise<Blob | null>((resolve) => {
        if (stopped && recorder.state === 'inactive') {
          resolve(chunks.length ? new Blob(chunks, { type: recorder.mimeType || 'audio/webm' }) : null);
          return;
        }
        recorder.onstop = () => {
          const blob =
            chunks.length > 0
              ? new Blob(chunks, { type: recorder.mimeType || 'audio/webm' })
              : null;
          cleanup();
          resolve(blob);
        };
        if (recorder.state !== 'inactive') {
          recorder.stop();
        } else {
          cleanup();
          resolve(null);
        }
      }),
    cancel: () => {
      recorder.onstop = null;
      if (recorder.state !== 'inactive') {
        try {
          recorder.stop();
        } catch {
          // ignore
        }
      }
      cleanup();
    },
  };
}
