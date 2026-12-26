import {
  BookOpen,
  ChevronDown,
  ChevronUp,
  Headphones,
  Mic,
  MicOff,
  Send,
  Square,
  X,
} from 'lucide-react';
import { DEPT_QUICK_COMMANDS } from '../data/heyBrainData';
import type { Department, DepartmentId, DepartmentRuntimeState, VoicePhase } from '../types';

interface BottomDockProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  departments: Department[];
  runtime: DepartmentRuntimeState[];
  selectedDeptId: DepartmentId | null;
  onFocusDept: (deptId: DepartmentId | null) => void;
  command: string;
  onCommandChange: (val: string) => void;
  onSubmitCommand: (text?: string) => void;
  loading: boolean;
  lastReply: string | null;
  citedBrainItems: Array<{ id: string; title: string }>;
  onOpenBrainItem: (brainId: string) => void;
  error: string | null;
  onClearMessage: () => void;
  voicePhase: VoicePhase;
  voiceOpen: boolean;
  onToggleVoicePanel: () => void;
  onVoiceMicPress: () => void;
}

export function BottomDock({
  collapsed,
  onToggleCollapse,
  departments,
  runtime,
  selectedDeptId,
  onFocusDept,
  command,
  onCommandChange,
  onSubmitCommand,
  loading,
  lastReply,
  citedBrainItems,
  onOpenBrainItem,
  error,
  onClearMessage,
  voicePhase,
  voiceOpen,
  onToggleVoicePanel,
  onVoiceMicPress,
}: BottomDockProps) {
  const isListening = voicePhase === 'listening';
  const isSpeaking = voicePhase === 'speaking';
  const isTranscribing = voicePhase === 'transcribing';

  return (
    <div
      className="fixed bottom-4 left-1/2 z-30 flex w-[min(920px,calc(100vw-24px))] flex-col items-center transition-transform duration-200"
      style={{
        transform: collapsed ? 'translate(-50%, calc(100% - 34px))' : 'translate(-50%, 0)',
      }}
    >
      {/* Collapse / Expand Handle */}
      <button
        type="button"
        onClick={onToggleCollapse}
        className="mb-1 inline-flex items-center gap-1.5 rounded-t-lg border border-b-0 border-slate-400/20 bg-[#080f1d]/92 px-3.5 py-1 text-[11px] font-medium text-slate-300 transition-colors hover:text-cyan-300 whitespace-nowrap"
      >
        {collapsed ? (
          <>
            <ChevronUp className="h-3.5 w-3.5" />
            Show Controls
          </>
        ) : (
          <>
            <ChevronDown className="h-3.5 w-3.5" />
            Hide Controls
          </>
        )}
      </button>

      {/* Main Dock Container */}
      <div className="w-full rounded-xl border border-slate-400/20 bg-[#080f1d]/94 p-3 shadow-2xl">
        {/* Jarvis Core / HeyBrain Response Banner */}
        {(lastReply || error) && !collapsed && (
          <div
            className={`mb-2.5 flex items-start justify-between gap-3 rounded-lg border px-3 py-2 text-xs leading-relaxed ${
              error
                ? 'border-red-500/40 bg-red-950/50 text-red-200'
                : 'border-cyan-500/30 bg-cyan-950/30 text-slate-100'
            }`}
          >
            <div className="min-w-0">
              <div>
                <span className="font-display font-semibold mr-2">
                  {error ? 'Error' : 'Jarvis · HeyBrain'}
                </span>
                <span>{error || lastReply}</span>
              </div>
              {!error && citedBrainItems.length > 0 && (
                <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                  <span className="inline-flex items-center gap-1 text-[10px] text-slate-400">
                    <BookOpen className="h-3 w-3 text-cyan-300" />
                    Sources:
                  </span>
                  {citedBrainItems.map((cite) => (
                    <button
                      key={cite.id}
                      type="button"
                      onClick={() => onOpenBrainItem(cite.id)}
                      className="rounded border border-cyan-400/35 bg-cyan-500/10 px-1.5 py-0.5 font-mono text-[10px] text-cyan-200 transition-colors hover:bg-cyan-500/20 whitespace-nowrap"
                    >
                      {cite.id} · {cite.title}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <button
              type="button"
              onClick={onClearMessage}
              aria-label="Dismiss message"
              className="shrink-0 text-slate-400 hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {/* Command Input Bar */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!loading && command.trim()) onSubmitCommand();
          }}
          className="flex items-center gap-2"
        >
          <button
            type="button"
            onClick={onVoiceMicPress}
            disabled={isTranscribing}
            aria-label={
              isListening
                ? 'Stop listening and send voice command'
                : isSpeaking
                  ? 'Stop Jarvis speaking'
                  : 'Start voice command'
            }
            title={
              isListening
                ? 'Stop & send'
                : isSpeaking
                  ? 'Stop speaking'
                  : 'Speak to Jarvis (Gemini Voice)'
            }
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border transition-colors focus-visible:outline-2 focus-visible:outline-cyan-400 disabled:opacity-50 ${
              isListening
                ? 'border-red-400 bg-red-500/20 text-red-200'
                : isSpeaking
                  ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                  : 'border-cyan-400/40 bg-cyan-500/10 text-cyan-200 hover:border-cyan-300 hover:bg-cyan-500/20'
            }`}
          >
            {isListening ? (
              <MicOff className="h-4 w-4" />
            ) : isSpeaking ? (
              <Square className="h-3.5 w-3.5" />
            ) : (
              <Mic className="h-4 w-4" />
            )}
          </button>

          <button
            type="button"
            onClick={onToggleVoicePanel}
            aria-label={voiceOpen ? 'Close voice assistant panel' : 'Open voice assistant panel'}
            title="Voice Assistant Panel"
            className={`hidden sm:inline-flex h-10 shrink-0 items-center gap-1.5 rounded-lg border px-2.5 text-[11px] font-medium transition-colors whitespace-nowrap ${
              voiceOpen
                ? 'border-cyan-400/70 bg-cyan-500/20 text-cyan-100'
                : 'border-slate-400/20 bg-slate-900/70 text-slate-300 hover:border-cyan-400/50 hover:text-white'
            }`}
          >
            <Headphones className="h-3.5 w-3.5" />
            Assistant
          </button>

          <input
            type="text"
            value={command}
            onChange={(e) => onCommandChange(e.target.value)}
            placeholder={
              isListening
                ? 'Listening… tap Mic again when finished speaking'
                : isTranscribing
                  ? 'Transcribing voice with Gemini…'
                  : isSpeaking
                    ? 'Jarvis is speaking… tap Stop to interrupt'
                    : 'Type or speak to Jarvis (e.g. "HeyBrain bata fiber cut playbook sunau")'
            }
            className="h-10 min-w-0 flex-1 rounded-lg border border-slate-400/20 bg-slate-900/70 px-3.5 text-sm text-slate-100 placeholder:text-slate-400 focus:border-cyan-400/60 focus:outline-none"
          />

          <button
            type="submit"
            disabled={loading || !command.trim()}
            className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-lg bg-cyan-500 px-4 text-xs font-semibold text-slate-950 transition-colors hover:bg-cyan-400 disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap"
          >
            <Send className="h-3.5 w-3.5" />
            {loading ? 'Routing…' : 'Send'}
          </button>
        </form>

        {/* 7-Department Focus & Quick Scenario Strip */}
        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-400/15 pt-2.5">
          <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
            <button
              type="button"
              onClick={() => onFocusDept(null)}
              className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                selectedDeptId === null
                  ? 'bg-cyan-500/20 text-cyan-200'
                  : 'text-slate-400 hover:bg-slate-800/70 hover:text-slate-100'
              }`}
            >
              All 7 Depts
            </button>
            {departments.map((d) => {
              const rt = runtime.find((r) => r.id === d.id);
              return (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => onFocusDept(d.id)}
                  className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                    selectedDeptId === d.id
                      ? 'bg-cyan-500/20 text-cyan-200'
                      : rt?.status === 'critical'
                        ? 'text-red-300 hover:bg-red-950/50'
                        : 'text-slate-400 hover:bg-slate-800/70 hover:text-slate-100'
                  }`}
                >
                  {d.shortName}
                </button>
              );
            })}
          </div>

          <div className="hidden lg:flex items-center gap-1.5">
            {DEPT_QUICK_COMMANDS.slice(0, 2).map((q) => (
              <button
                key={q.label}
                type="button"
                disabled={loading}
                onClick={() => {
                  onCommandChange(q.prompt);
                  onSubmitCommand(q.prompt);
                }}
                className="rounded-md border border-slate-400/15 bg-slate-900/60 px-2.5 py-1 text-[11px] text-slate-300 transition-colors hover:border-cyan-400/50 hover:text-cyan-200 disabled:opacity-50 whitespace-nowrap shrink-0"
              >
                {q.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
