import { useEffect, useRef } from 'react';
import {
  BookOpen,
  Mic,
  MicOff,
  RotateCcw,
  Square,
  Trash2,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { LANGUAGE_OPTIONS, VOICE_OPTIONS } from '../services/voiceService';
import type {
  HeyBrainItem,
  VoiceLanguage,
  VoiceMessage,
  VoicePersona,
  VoicePhase,
} from '../types';

interface VoiceAssistantPanelProps {
  open: boolean;
  onClose: () => void;
  phase: VoicePhase;
  handsFree: boolean;
  onToggleHandsFree: () => void;
  autoSpeak: boolean;
  onToggleAutoSpeak: () => void;
  voicePersona: VoicePersona;
  onChangePersona: (voice: VoicePersona) => void;
  languageHint: VoiceLanguage;
  onChangeLanguage: (lang: VoiceLanguage) => void;
  messages: VoiceMessage[];
  heyBrainItems: HeyBrainItem[];
  onOpenBrainItem: (brainId: string) => void;
  onStartListening: () => void;
  onStopListening: () => void;
  onStopSpeaking: () => void;
  onReplayMessage: (msg: VoiceMessage) => void;
  onRunPrompt: (prompt: string) => void;
  onClearHistory: () => void;
  error: string | null;
  onClearError: () => void;
  levelSubscribe: (cb: (level: number) => void) => () => void;
}

const PHASE_LABEL: Record<VoicePhase, string> = {
  idle: 'Ready for voice command',
  listening: 'Listening… tap Stop when done',
  transcribing: 'Transcribing your voice…',
  thinking: 'Consulting HeyBrain & 7 departments…',
  speaking: 'Jarvis speaking… tap Stop to interrupt',
};

const QUICK_VOICE_PROMPTS = [
  'Brief me on all 7 departments right now',
  'HeyBrain bata fiber cut playbook sunau',
  'Pending HITL approvals kati chha?',
];

const BAR_WEIGHTS = [0.42, 0.72, 0.95, 0.65, 1.0, 0.78, 0.56, 0.88, 0.62, 0.92, 0.7, 0.45];

export function VoiceAssistantPanel({
  open,
  onClose,
  phase,
  handsFree,
  onToggleHandsFree,
  autoSpeak,
  onToggleAutoSpeak,
  voicePersona,
  onChangePersona,
  languageHint,
  onChangeLanguage,
  messages,
  heyBrainItems,
  onOpenBrainItem,
  onStartListening,
  onStopListening,
  onStopSpeaking,
  onReplayMessage,
  onRunPrompt,
  onClearHistory,
  error,
  onClearError,
  levelSubscribe,
}: VoiceAssistantPanelProps) {
  const barRefs = useRef<Array<HTMLDivElement | null>>([]);
  const transcriptEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    transcriptEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, open]);

  // Direct DOM amplitude updates so waveform stays silky smooth with zero React re-renders
  useEffect(() => {
    if (!open) return;
    if (phase === 'idle') {
      barRefs.current.forEach((el) => {
        if (el) el.style.height = '14%';
      });
      return;
    }

    let thinkingRaf = 0;
    if (phase === 'thinking' || phase === 'transcribing') {
      const animateBusy = () => {
        const t = performance.now() * 0.008;
        BAR_WEIGHTS.forEach((w, idx) => {
          const el = barRefs.current[idx];
          if (!el) return;
          const wave = 0.5 + 0.5 * Math.sin(t + idx * 0.65);
          el.style.height = `${Math.round(16 + wave * w * 46)}%`;
        });
        thinkingRaf = requestAnimationFrame(animateBusy);
      };
      thinkingRaf = requestAnimationFrame(animateBusy);
      return () => cancelAnimationFrame(thinkingRaf);
    }

    return levelSubscribe((level) => {
      const clamped = Math.max(0, Math.min(1, level));
      const t = performance.now() * 0.014;
      BAR_WEIGHTS.forEach((w, idx) => {
        const el = barRefs.current[idx];
        if (!el) return;
        const ripple = 0.68 + 0.32 * Math.sin(t + idx * 0.75);
        const h = Math.round(14 + Math.max(clamped, 0.06) * w * ripple * 86);
        el.style.height = `${Math.min(100, h)}%`;
      });
    });
  }, [open, levelSubscribe, phase]);

  if (!open) return null;

  const isBusy = phase === 'transcribing' || phase === 'thinking';

  const handlePrimaryAction = () => {
    if (phase === 'listening') {
      onStopListening();
    } else if (phase === 'speaking') {
      onStopSpeaking();
    } else if (phase === 'idle') {
      onStartListening();
    }
  };

  return (
    <aside
      aria-label="Jarvis Voice Assistant"
      className="fixed top-[68px] left-4 bottom-28 z-30 flex w-[min(372px,calc(100vw-32px))] flex-col overflow-hidden rounded-xl border border-cyan-400/25 bg-[#080f1d]/95 text-slate-100 shadow-2xl"
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-3 border-b border-slate-400/15 px-4 py-3.5">
        <div className="min-w-0">
          <h2 className="font-display text-sm font-semibold tracking-wide text-slate-50">
            Jarvis Voice Assistant
          </h2>
          <p className="mt-0.5 text-[11px] text-cyan-300 truncate">{PHASE_LABEL[phase]}</p>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          {messages.length > 0 && (
            <button
              type="button"
              onClick={onClearHistory}
              aria-label="Clear voice conversation"
              title="Clear conversation"
              className="flex h-7 w-7 items-center justify-center rounded-md border border-slate-400/15 text-slate-400 transition-colors hover:border-slate-300/40 hover:text-white"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close voice assistant"
            className="flex h-7 w-7 items-center justify-center rounded-md border border-slate-400/15 text-slate-300 transition-colors hover:border-cyan-400/50 hover:text-white"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Waveform + Primary Voice Control */}
      <div className="border-b border-slate-400/15 bg-[#050a14]/70 px-4 py-4">
        <div className="flex items-center justify-between gap-4">
          <button
            type="button"
            disabled={isBusy}
            onClick={handlePrimaryAction}
            aria-label={
              phase === 'listening'
                ? 'Stop listening and send'
                : phase === 'speaking'
                  ? 'Stop speaking'
                  : 'Start speaking'
            }
            className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-full border-2 transition-colors focus-visible:outline-2 focus-visible:outline-cyan-400 disabled:opacity-50 ${
              phase === 'listening'
                ? 'border-red-400 bg-red-500/20 text-red-200 hover:bg-red-500/30'
                : phase === 'speaking'
                  ? 'border-amber-400 bg-amber-500/20 text-amber-200 hover:bg-amber-500/30'
                  : 'border-cyan-400 bg-cyan-500/15 text-cyan-200 hover:bg-cyan-500/25'
            }`}
          >
            {phase === 'listening' ? (
              <MicOff className="h-6 w-6" />
            ) : phase === 'speaking' ? (
              <Square className="h-5 w-5" />
            ) : (
              <Mic className="h-6 w-6" />
            )}
          </button>

          <div
            className="flex h-12 flex-1 items-center justify-center gap-1.5"
            aria-hidden="true"
          >
            {BAR_WEIGHTS.map((_, idx) => (
              <div
                key={idx}
                ref={(el) => {
                  barRefs.current[idx] = el;
                }}
                className={`w-1.5 rounded-full transition-colors ${
                  phase === 'listening'
                    ? 'bg-red-400'
                    : phase === 'speaking'
                      ? 'bg-cyan-300'
                      : phase === 'thinking' || phase === 'transcribing'
                        ? 'bg-amber-300'
                        : 'bg-slate-600/80'
                }`}
                style={{ height: '14%' }}
              />
            ))}
          </div>
        </div>

        {/* Mode Toggles & Voice Settings */}
        <div className="mt-3.5 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={onToggleHandsFree}
            className={`rounded-lg border px-2.5 py-1.5 text-[11px] font-medium transition-colors whitespace-nowrap ${
              handsFree
                ? 'border-cyan-400/60 bg-cyan-500/15 text-cyan-200'
                : 'border-slate-400/20 bg-slate-900/60 text-slate-300 hover:text-white'
            }`}
          >
            Hands-Free: {handsFree ? 'On' : 'Off'}
          </button>

          <button
            type="button"
            onClick={onToggleAutoSpeak}
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-medium transition-colors whitespace-nowrap ${
              autoSpeak
                ? 'border-cyan-400/60 bg-cyan-500/15 text-cyan-200'
                : 'border-slate-400/20 bg-slate-900/60 text-slate-300 hover:text-white'
            }`}
          >
            {autoSpeak ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
            Voice Reply: {autoSpeak ? 'On' : 'Muted'}
          </button>
        </div>

        <div className="mt-2 grid grid-cols-2 gap-2">
          <label className="flex flex-col gap-1 text-[10px] text-slate-400">
            Voice Persona
            <select
              value={voicePersona}
              onChange={(e) => onChangePersona(e.target.value as VoicePersona)}
              className="rounded-md border border-slate-400/20 bg-slate-900/85 px-2 py-1 text-[11px] text-slate-100 focus:border-cyan-400/60 focus:outline-none"
            >
              {VOICE_OPTIONS.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.label} · {v.tone.split(' ')[0]}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1 text-[10px] text-slate-400">
            Language
            <select
              value={languageHint}
              onChange={(e) => onChangeLanguage(e.target.value as VoiceLanguage)}
              className="rounded-md border border-slate-400/20 bg-slate-900/85 px-2 py-1 text-[11px] text-slate-100 focus:border-cyan-400/60 focus:outline-none"
            >
              {LANGUAGE_OPTIONS.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.label}
                </option>
              ))}
            </select>
          </label>
        </div>

        {error && (
          <div className="mt-2.5 flex items-start justify-between gap-2 rounded-lg border border-red-500/40 bg-red-950/50 px-2.5 py-2 text-[11px] text-red-200">
            <span className="leading-snug">{error}</span>
            <button
              type="button"
              onClick={onClearError}
              aria-label="Dismiss voice error"
              className="shrink-0 text-red-300 hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </div>

      {/* Conversation Transcript */}
      <div className="hud-scroll flex-1 overflow-y-auto px-4 py-3 space-y-3">
        {messages.length === 0 ? (
          <div className="space-y-3 py-2">
            <p className="text-xs leading-relaxed text-slate-400">
              Tap the microphone to speak naturally in English or Nepali-English. Jarvis
              transcribes your voice, checks HeyBrain and all 7 departments, and answers
              aloud.
            </p>
            <div className="space-y-1.5">
              <div className="text-[11px] font-medium text-slate-300">Try asking:</div>
              {QUICK_VOICE_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  disabled={isBusy}
                  onClick={() => onRunPrompt(prompt)}
                  className="block w-full rounded-lg border border-slate-400/15 bg-slate-900/55 px-3 py-2 text-left text-xs text-slate-200 transition-colors hover:border-cyan-400/50 hover:text-cyan-100 disabled:opacity-50"
                >
                  &ldquo;{prompt}&rdquo;
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((msg) => {
            const citations = (msg.citedBrainIds ?? [])
              .map((id) => heyBrainItems.find((b) => b.id === id))
              .filter((b): b is HeyBrainItem => Boolean(b));

            return (
              <div
                key={msg.id}
                className={`rounded-lg border px-3 py-2 text-xs leading-relaxed ${
                  msg.role === 'user'
                    ? 'ml-5 border-slate-400/20 bg-slate-800/70 text-slate-100'
                    : 'mr-3 border-cyan-500/25 bg-cyan-950/25 text-slate-100'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-[10px]">
                  <span
                    className={
                      msg.role === 'user'
                        ? 'font-medium text-slate-300'
                        : 'font-display font-semibold text-cyan-300'
                    }
                  >
                    {msg.role === 'user'
                      ? 'You'
                      : `Jarvis · ${(msg.chiefId ?? 'ceo').toUpperCase()}`}
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="font-mono tabular-nums text-slate-400">
                      {msg.timestamp}
                    </span>
                    {msg.role === 'assistant' && (
                      <button
                        type="button"
                        onClick={() => onReplayMessage(msg)}
                        title="Replay spoken reply"
                        aria-label="Replay spoken reply"
                        className="text-cyan-300 hover:text-white"
                      >
                        <RotateCcw className="h-3 w-3" />
                      </button>
                    )}
                  </div>
                </div>
                <p className="mt-1 text-slate-100">{msg.text}</p>
                {msg.audioError && (
                  <p className="mt-1 text-[10px] text-amber-300">{msg.audioError}</p>
                )}
                {citations.length > 0 && (
                  <div className="mt-1.5 flex flex-wrap gap-1">
                    {citations.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => onOpenBrainItem(c.id)}
                        className="inline-flex items-center gap-1 rounded border border-cyan-400/30 bg-cyan-500/10 px-1.5 py-0.5 font-mono text-[10px] text-cyan-200 hover:bg-cyan-500/20"
                      >
                        <BookOpen className="h-2.5 w-2.5" />
                        {c.id}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          })
        )}
        <div ref={transcriptEndRef} />
      </div>
    </aside>
  );
}
