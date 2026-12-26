import { ShieldAlert, Check, X } from 'lucide-react';
import type { ApprovalRequest } from '../types';

interface ApprovalModalProps {
  request: ApprovalRequest | null;
  agentName: string;
  onApprove: () => void;
  onDeny: () => void;
}

export function ApprovalModal({
  request,
  agentName,
  onApprove,
  onDeny,
}: ApprovalModalProps) {
  if (!request) return null;

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#02060e]/75 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="approval-title"
    >
      <div className="w-full max-w-md rounded-xl border border-amber-400/40 bg-[#091224] p-6 text-slate-100 shadow-2xl">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-amber-500/15 text-amber-300">
            <ShieldAlert className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <div className="text-xs font-medium text-amber-300">
              Approval required · {agentName} · {request.riskLevel === 'high' ? 'High impact' : 'Medium impact'}
            </div>
            <h2
              id="approval-title"
              className="mt-1 font-display text-lg font-semibold leading-snug text-slate-50"
            >
              {request.title}
            </h2>
          </div>
        </div>

        <p className="mt-4 text-sm leading-relaxed text-slate-300">
          {request.description}
        </p>

        <div className="mt-4 rounded-lg border border-slate-400/15 bg-slate-900/60 p-3 text-xs text-slate-300">
          <span className="font-medium text-slate-100">Expected impact: </span>
          {request.impact}
        </div>

        <div className="mt-6 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onDeny}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-400/25 bg-slate-800/70 px-4 py-2 text-xs font-medium text-slate-200 transition-colors hover:bg-slate-700 whitespace-nowrap"
          >
            <X className="h-3.5 w-3.5" />
            Deny
          </button>
          <button
            type="button"
            onClick={onApprove}
            className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-500 px-4 py-2 text-xs font-semibold text-slate-950 transition-colors hover:bg-cyan-400 whitespace-nowrap"
          >
            <Check className="h-3.5 w-3.5" />
            Approve
          </button>
        </div>
      </div>
    </div>
  );
}
