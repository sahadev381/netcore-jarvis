import { useState } from 'react';
import { Check, X, ShieldAlert } from 'lucide-react';
import { TOOL_LABELS } from '../data/businessOsData';
import type { ApprovalRequest } from '../types';

interface ApprovalsViewProps {
  approvals: ApprovalRequest[];
  onApprove: (id: string, note: string) => void;
  onDeny: (id: string, note: string) => void;
}

export function ApprovalsView({ approvals, onApprove, onDeny }: ApprovalsViewProps) {
  const [filter, setFilter] = useState<'pending' | 'approved' | 'denied' | 'all'>('pending');
  const [notes, setNotes] = useState<Record<string, string>>({});

  const visible = approvals.filter((a) => (filter === 'all' ? true : a.status === filter));
  const pendingCount = approvals.filter((a) => a.status === 'pending').length;

  return (
    <div className="fixed inset-0 top-[56px] z-10 overflow-y-auto bg-[#050A14] pb-44 hud-scroll">
      <div className="mx-auto max-w-[1120px] px-5 py-6 md:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-400/15 pb-5">
          <div>
            <h1 className="font-display text-2xl font-bold tracking-tight text-slate-50">
              Human-in-the-Loop Approvals
            </h1>
            <p className="mt-1 text-sm text-slate-400">
              Review and authorize mutating actions before agents touch live tools ·{' '}
              <span className="font-mono text-amber-300">{pendingCount} pending</span>
            </p>
          </div>

          <div className="flex items-center gap-1 rounded-lg border border-slate-400/15 bg-[#080f1d] p-1">
            {(['pending', 'approved', 'denied', 'all'] as const).map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => setFilter(status)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium capitalize transition-colors ${
                  filter === status
                    ? 'bg-cyan-500/20 text-cyan-200'
                    : 'text-slate-400 hover:text-slate-100'
                }`}
              >
                {status}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-6 space-y-4">
          {visible.length === 0 ? (
            <div className="rounded-xl border border-slate-400/15 bg-[#080f1d] p-10 text-center text-sm text-slate-400">
              No {filter === 'all' ? '' : filter} approval items right now.
            </div>
          ) : (
            visible.map((item) => (
              <div
                key={item.id}
                className="rounded-xl border border-slate-400/20 bg-[#080f1d] p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <div
                      className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
                        item.status === 'pending'
                          ? 'bg-amber-500/15 text-amber-300'
                          : item.status === 'approved'
                            ? 'bg-emerald-500/15 text-emerald-300'
                            : 'bg-red-500/15 text-red-300'
                      }`}
                    >
                      <ShieldAlert className="h-4 w-4" />
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-400">
                        <span className="font-mono uppercase text-slate-300">
                          {item.chiefId ?? 'ceo'} · {item.agentId}
                        </span>
                        {item.tool && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-cyan-300">{TOOL_LABELS[item.tool]}</span>
                          </>
                        )}
                        <span aria-hidden="true">·</span>
                        <span
                          className={
                            item.riskLevel === 'high' ? 'text-red-300' : 'text-amber-300'
                          }
                        >
                          {item.riskLevel === 'high' ? 'High impact' : 'Medium impact'}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono">{item.createdAt}</span>
                      </div>
                      <h2 className="mt-1 font-display text-base font-semibold text-slate-50">
                        {item.title}
                      </h2>
                    </div>
                  </div>
                  <span
                    className={`text-xs font-medium capitalize ${
                      item.status === 'pending'
                        ? 'text-amber-300'
                        : item.status === 'approved'
                          ? 'text-emerald-300'
                          : 'text-red-300'
                    }`}
                  >
                    {item.status}
                  </span>
                </div>

                <p className="mt-3 text-sm leading-relaxed text-slate-300">
                  {item.description}
                </p>
                <p className="mt-1.5 text-xs text-slate-400">
                  <strong className="text-slate-200">Impact:</strong> {item.impact}
                </p>

                {item.payload && Object.keys(item.payload).length > 0 && (
                  <pre className="mt-3 overflow-x-auto rounded-lg border border-slate-400/15 bg-slate-950/70 p-3 font-mono text-[11px] text-slate-300">
                    {JSON.stringify(item.payload, null, 2)}
                  </pre>
                )}

                {item.status === 'pending' ? (
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-400/15 pt-4">
                    <input
                      type="text"
                      value={notes[item.id] ?? ''}
                      onChange={(e) =>
                        setNotes((prev) => ({ ...prev, [item.id]: e.target.value }))
                      }
                      placeholder="Optional operator audit note…"
                      className="h-9 min-w-[220px] flex-1 rounded-md border border-slate-400/20 bg-slate-900/70 px-3 text-xs text-slate-100 placeholder:text-slate-500"
                    />
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onDeny(item.id, notes[item.id] ?? '')}
                        className="inline-flex items-center gap-1.5 rounded-md border border-slate-400/25 bg-slate-800 px-3.5 py-2 text-xs font-medium text-slate-200 hover:bg-slate-700"
                      >
                        <X className="h-3.5 w-3.5" />
                        Deny
                      </button>
                      <button
                        type="button"
                        onClick={() => onApprove(item.id, notes[item.id] ?? '')}
                        className="inline-flex items-center gap-1.5 rounded-md bg-cyan-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-cyan-400"
                      >
                        <Check className="h-3.5 w-3.5" />
                        Approve & Execute
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="mt-3 text-xs text-slate-400">
                    Resolved at <span className="font-mono">{item.resolvedAt}</span>
                    {item.operatorNote ? ` · Note: "${item.operatorNote}"` : ''}
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
