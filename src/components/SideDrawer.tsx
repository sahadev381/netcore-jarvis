import { X, ArrowUpRight, ShieldAlert, RotateCcw, BookOpen } from 'lucide-react';
import { RadialGauge } from './RadialGauge';
import { TOOL_LABELS } from '../data/businessOsData';
import { REVENUE_SERIES } from '../data/ispData';
import type {
  ActiveDrawer,
  ActivityEntry,
  Department,
  DepartmentId,
  DepartmentRuntimeState,
  ExecutiveChief,
  HeyBrainItem,
  IspTelemetry,
  SubAgent,
} from '../types';

interface SideDrawerProps {
  activeDrawer: ActiveDrawer;
  onClose: () => void;
  departments: Department[];
  runtime: DepartmentRuntimeState[];
  chiefs: ExecutiveChief[];
  subAgents: SubAgent[];
  heyBrainItems: HeyBrainItem[];
  activity: ActivityEntry[];
  telemetry: IspTelemetry;
  selectedDept: Department | null;
  onSelectDept: (deptId: DepartmentId) => void;
  onOpenOrg: () => void;
  onOpenBrainItem: (brainId: string) => void;
  onSimulateIncident: (deptId: DepartmentId) => void;
  onRestoreAll: () => void;
  onRequestRerouteApproval: (deptId: DepartmentId) => void;
  onRequestRebootApproval: (deptId: DepartmentId) => void;
}

const STATUS_LABEL: Record<DepartmentRuntimeState['status'], string> = {
  healthy: 'Healthy',
  degraded: 'Active Alert',
  critical: 'Incident',
};

const STATUS_COLOR: Record<DepartmentRuntimeState['status'], string> = {
  healthy: 'text-cyan-300',
  degraded: 'text-amber-300',
  critical: 'text-red-300',
};

const SEVERITY_COLOR: Record<ActivityEntry['severity'], string> = {
  info: 'text-cyan-300',
  warning: 'text-amber-300',
  critical: 'text-red-300',
  resolved: 'text-emerald-300',
};

const CHIEF_STATE_LABEL: Record<ExecutiveChief['status'], string> = {
  active: 'Active',
  coordinating: 'Coordinating',
  awaiting_approval: 'Awaiting Approval',
};

const CLASS_COLOR: Record<HeyBrainItem['classification'], string> = {
  public: 'text-cyan-300',
  internal: 'text-slate-300',
  restricted: 'text-amber-300',
};

export function SideDrawer({
  activeDrawer,
  onClose,
  departments,
  runtime,
  chiefs,
  subAgents,
  heyBrainItems,
  activity,
  telemetry,
  selectedDept,
  onSelectDept,
  onOpenOrg,
  onOpenBrainItem,
  onSimulateIncident,
  onRestoreAll,
  onRequestRerouteApproval,
  onRequestRebootApproval,
}: SideDrawerProps) {
  if (activeDrawer === 'none') return null;

  const title =
    activeDrawer === 'agents'
      ? 'Executive Chiefs'
      : activeDrawer === 'metrics'
        ? 'Business OS Telemetry'
        : activeDrawer === 'activity'
          ? 'Multi-Agent Activity'
          : selectedDept
            ? selectedDept.name
            : 'Department Inspector';

  const subtitle =
    activeDrawer === 'agents'
      ? '5 C-suite agents · 7 departments · 99 sub-agents'
      : activeDrawer === 'metrics'
        ? 'Live operational snapshot across all 7 hubs'
        : activeDrawer === 'activity'
          ? `${activity.length} logged multi-agent events`
          : selectedDept
            ? `Dept ${selectedDept.number} · ${selectedDept.chiefId.toUpperCase()} · ${selectedDept.headcount} sub-agents`
            : 'Select a department on the 3D hub';

  const selectedRt = selectedDept
    ? runtime.find((r) => r.id === selectedDept.id) ?? null
    : null;
  const deptAgents = selectedDept
    ? subAgents.filter((sa) => sa.departmentId === selectedDept.id)
    : [];
  const deptBrainDocs = selectedDept
    ? heyBrainItems.filter((doc) => doc.allowedDepartments.includes(selectedDept.id))
    : [];
  const reportingChief = selectedDept
    ? chiefs.find((c) => c.id === selectedDept.chiefId) ?? null
    : null;

  const maxRevenue = Math.max(...REVENUE_SERIES.map((r) => Math.max(r.actual, r.forecast)));

  return (
    <aside
      aria-label={title}
      className="fixed top-[68px] right-4 bottom-24 z-20 flex w-[min(410px,calc(100vw-32px))] flex-col overflow-hidden rounded-xl border border-slate-400/20 bg-[#080f1d]/95 text-slate-100 shadow-2xl"
    >
      {/* Drawer Header */}
      <div className="flex items-start justify-between gap-4 border-b border-slate-400/15 px-5 py-4">
        <div className="min-w-0">
          <h2 className="font-display text-base font-semibold tracking-wide text-slate-50 truncate">
            {title}
          </h2>
          <p className="mt-0.5 text-xs text-slate-400 truncate">{subtitle}</p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close panel"
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-slate-400/15 text-slate-300 transition-colors hover:border-cyan-400/50 hover:text-white focus-visible:outline-2 focus-visible:outline-cyan-400"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Scrollable Body */}
      <div className="hud-scroll flex-1 overflow-y-auto px-5 py-4">
        {activeDrawer === 'agents' && (
          <div className="space-y-4">
            <div className="divide-y divide-slate-400/10">
              {chiefs.map((chief) => {
                const count = subAgents.filter((s) => s.chiefId === chief.id).length;
                const firstDeptId = chief.departmentIds[0];
                return (
                  <div key={chief.id} className="py-4 first:pt-1 last:pb-1">
                    <div className="flex items-baseline justify-between gap-2">
                      <div className="min-w-0">
                        <span className="font-mono text-xs text-cyan-300 mr-2">
                          {chief.title}
                        </span>
                        <span className="font-display text-sm font-semibold text-slate-100">
                          {chief.name}
                        </span>
                      </div>
                      <span
                        className={`text-[11px] font-medium whitespace-nowrap ${
                          chief.status === 'awaiting_approval'
                            ? 'text-amber-300'
                            : chief.status === 'coordinating'
                              ? 'text-cyan-300'
                              : 'text-slate-400'
                        }`}
                      >
                        {CHIEF_STATE_LABEL[chief.status]}
                      </span>
                    </div>
                    <p className="mt-1.5 text-[13px] leading-relaxed text-slate-300">
                      {chief.mandate}
                    </p>
                    <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-slate-400">
                      <span>{chief.departmentIds.length} departments</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums text-slate-300">
                        {count} sub-agents
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {chief.primaryTools
                          .slice(0, 3)
                          .map((t) => TOOL_LABELS[t])
                          .join(', ')}
                      </span>
                    </div>
                    <div className="mt-2.5 flex items-center justify-between gap-3 rounded-md bg-slate-900/70 px-3 py-2 text-xs text-slate-300">
                      <span className="line-clamp-2">{chief.lastDirective}</span>
                      {firstDeptId && (
                        <button
                          type="button"
                          onClick={() => onSelectDept(firstDeptId)}
                          className="shrink-0 inline-flex items-center gap-1 text-[11px] font-medium text-cyan-300 hover:text-cyan-200 whitespace-nowrap"
                        >
                          Focus
                          <ArrowUpRight className="h-3 w-3" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            <button
              type="button"
              onClick={onOpenOrg}
              className="w-full rounded-lg border border-cyan-400/40 bg-cyan-500/10 px-3 py-2 text-xs font-medium text-cyan-200 transition-colors hover:bg-cyan-500/20"
            >
              Open Full 99-Agent Org Directory
            </button>
          </div>
        )}

        {activeDrawer === 'metrics' && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 gap-3">
              <RadialGauge
                label="Total Bandwidth"
                valueText={`${telemetry.totalBandwidthGbps.toFixed(0)}`}
                subText={`of ${telemetry.capacityGbps} Gbps`}
                ratio={telemetry.totalBandwidthGbps / telemetry.capacityGbps}
                tone="cyan"
              />
              <RadialGauge
                label="Active Users"
                valueText={`${Math.round(telemetry.activeUsers / 1000)}k`}
                subText={`${telemetry.activeUsers.toLocaleString()} online`}
                ratio={telemetry.activeUsers / telemetry.totalSubscribers}
                tone={telemetry.activeUsers / telemetry.totalSubscribers < 0.9 ? 'amber' : 'cyan'}
              />
              <RadialGauge
                label="Revenue Today"
                valueText={`${(telemetry.revenueTodayNpr / 1000000).toFixed(2)}M`}
                subText={`NPR · Goal ${(telemetry.revenueForecastNpr / 1000000).toFixed(2)}M`}
                ratio={telemetry.revenueTodayNpr / telemetry.revenueForecastNpr}
                tone="cyan"
              />
              <RadialGauge
                label="Open Tickets"
                valueText={`${telemetry.openTickets}`}
                subText={`${telemetry.churnRiskAccounts} churn risk`}
                ratio={Math.min(1, telemetry.openTickets / 220)}
                tone={
                  telemetry.openTickets > 120
                    ? 'red'
                    : telemetry.openTickets > 70
                      ? 'amber'
                      : 'cyan'
                }
              />
            </div>

            {/* Revenue Forecast Bars */}
            <div>
              <div className="flex items-baseline justify-between">
                <h3 className="font-display text-xs font-semibold tracking-wide text-slate-200">
                  Intraday Revenue Pace (NPR &apos;000)
                </h3>
                <span className="text-[11px] font-mono tabular-nums text-cyan-300">
                  Forecast {(telemetry.revenueForecastNpr / 1000000).toFixed(2)}M
                </span>
              </div>
              <div className="mt-3 flex h-28 items-end gap-2 border-b border-slate-400/15 pb-2">
                {REVENUE_SERIES.map((pt) => {
                  const fHeight = Math.round((pt.forecast / maxRevenue) * 100);
                  const aHeight = pt.actual > 0 ? Math.round((pt.actual / maxRevenue) * 100) : 0;
                  return (
                    <div
                      key={pt.hour}
                      className="flex flex-1 flex-col items-center gap-1 h-full justify-end"
                    >
                      <div className="relative flex w-full items-end justify-center h-[88px]">
                        <div
                          className="w-3 rounded-t bg-slate-600/40"
                          style={{ height: `${fHeight}%` }}
                          title={`Forecast: NPR ${pt.forecast}k`}
                        />
                        {aHeight > 0 && (
                          <div
                            className="absolute bottom-0 w-3 rounded-t bg-cyan-400"
                            style={{ height: `${aHeight}%` }}
                            title={`Actual: NPR ${pt.actual}k`}
                          />
                        )}
                      </div>
                      <span className="font-mono text-[10px] text-slate-400">{pt.hour}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* 7 Department Load Table */}
            <div>
              <h3 className="font-display text-xs font-semibold tracking-wide text-slate-200 mb-2">
                7-Department Load &amp; Status
              </h3>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-400/15 text-[11px] text-slate-400">
                      <th className="py-2 font-medium">Department</th>
                      <th className="py-2 text-right font-medium">Load</th>
                      <th className="py-2 text-right font-medium">Queue</th>
                      <th className="py-2 text-right font-medium">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-400/10">
                    {departments.map((d) => {
                      const rt = runtime.find((r) => r.id === d.id);
                      const status = rt?.status ?? 'healthy';
                      return (
                        <tr
                          key={d.id}
                          onClick={() => onSelectDept(d.id)}
                          className="cursor-pointer transition-colors hover:bg-slate-800/50"
                        >
                          <td className="py-2.5 font-medium text-slate-100">{d.shortName}</td>
                          <td className="py-2.5 text-right font-mono tabular-nums text-slate-300">
                            {rt?.activeLoadPct ?? 45}%
                          </td>
                          <td className="py-2.5 text-right font-mono tabular-nums text-slate-300">
                            {rt?.openItems ?? 0}
                          </td>
                          <td className={`py-2.5 text-right font-medium ${STATUS_COLOR[status]}`}>
                            {STATUS_LABEL[status]}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {activeDrawer === 'activity' && (
          <div className="divide-y divide-slate-400/10">
            {activity.map((entry) => (
              <div key={entry.id} className="py-3.5 first:pt-1 last:pb-1">
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <span className={`font-medium ${SEVERITY_COLOR[entry.severity]}`}>
                    {entry.agentName}
                  </span>
                  <span className="font-mono tabular-nums text-slate-400">
                    {entry.timestamp}
                  </span>
                </div>
                <div className="mt-1 text-[13px] font-medium text-slate-100">
                  {entry.summary}
                </div>
                <p className="mt-1 text-xs leading-relaxed text-slate-400">{entry.detail}</p>
                {entry.zoneId &&
                  departments.some((d) => d.id === entry.zoneId) && (
                    <button
                      type="button"
                      onClick={() => onSelectDept(entry.zoneId as DepartmentId)}
                      className="mt-2 inline-flex items-center gap-1 text-[11px] font-medium text-cyan-300 hover:text-cyan-200"
                    >
                      Focus department
                      <ArrowUpRight className="h-3 w-3" />
                    </button>
                  )}
              </div>
            ))}
          </div>
        )}

        {activeDrawer === 'zone' && selectedDept && selectedRt && (
          <div className="space-y-5">
            <div className="flex items-center justify-between border-b border-slate-400/15 pb-3">
              <div className="text-xs text-slate-400">
                Current state ·{' '}
                <span className={`font-semibold ${STATUS_COLOR[selectedRt.status]}`}>
                  {STATUS_LABEL[selectedRt.status]}
                </span>
              </div>
              <div className="font-mono text-xs tabular-nums text-slate-300">
                {selectedDept.headcount} agents
              </div>
            </div>

            <p className="text-[13px] leading-relaxed text-slate-300">
              {selectedDept.description}
            </p>

            {/* Department Runtime Key Numbers */}
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="rounded-lg border border-slate-400/15 bg-slate-900/50 p-3">
                <div className="text-slate-400">Active Load</div>
                <div className="mt-1 font-mono text-base font-semibold tabular-nums text-slate-100">
                  {selectedRt.activeLoadPct}%
                </div>
                <div className="mt-0.5 text-[11px] text-slate-400">
                  {reportingChief ? reportingChief.title : selectedDept.chiefId.toUpperCase()} lead
                  {selectedDept.coReportChiefId
                    ? ` · ${selectedDept.coReportChiefId.toUpperCase()} co-report`
                    : ''}
                </div>
              </div>
              <div className="rounded-lg border border-slate-400/15 bg-slate-900/50 p-3">
                <div className="text-slate-400">Open Queue</div>
                <div
                  className={`mt-1 font-mono text-base font-semibold tabular-nums ${
                    selectedRt.openItems > 10 ? 'text-amber-300' : 'text-cyan-300'
                  }`}
                >
                  {selectedRt.openItems} items
                </div>
                <div className="mt-0.5 text-[11px] text-slate-400">
                  {deptAgents.filter((a) => a.enabled).length} agents online
                </div>
              </div>
            </div>

            <div className="rounded-lg border border-slate-400/15 bg-slate-900/50 p-3 text-xs">
              <div className="text-[11px] text-slate-400">Latest Department Event</div>
              <p className="mt-1 text-slate-200 leading-relaxed">{selectedRt.lastEvent}</p>
            </div>

            {/* Allowed Tools */}
            <div>
              <h3 className="font-display text-xs font-semibold tracking-wide text-slate-200 mb-2">
                Authorized Tools
              </h3>
              <div className="flex flex-wrap gap-1.5">
                {selectedDept.allowedTools.map((t) => (
                  <span
                    key={t}
                    className="rounded border border-slate-400/20 bg-slate-900/70 px-2 py-0.5 text-[11px] text-slate-200"
                  >
                    {TOOL_LABELS[t]}
                  </span>
                ))}
              </div>
            </div>

            {/* Authorized HeyBrain Shared Context */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <h3 className="font-display text-xs font-semibold tracking-wide text-slate-200">
                  HeyBrain Context ({deptBrainDocs.length})
                </h3>
                <BookOpen className="h-3.5 w-3.5 text-cyan-300" />
              </div>
              {deptBrainDocs.length === 0 ? (
                <p className="text-xs text-slate-400">
                  No HeyBrain documents currently grant access to this department.
                </p>
              ) : (
                <div className="divide-y divide-slate-400/10 rounded-lg border border-slate-400/15 bg-slate-900/40">
                  {deptBrainDocs.map((doc) => (
                    <button
                      key={doc.id}
                      type="button"
                      onClick={() => onOpenBrainItem(doc.id)}
                      className="flex w-full items-start justify-between gap-2 p-2.5 text-left transition-colors hover:bg-slate-800/60"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 text-[11px]">
                          <span className="font-mono text-slate-400">{doc.id}</span>
                          <span className={`capitalize ${CLASS_COLOR[doc.classification]}`}>
                            {doc.classification}
                          </span>
                        </div>
                        <div className="mt-0.5 text-xs font-medium text-slate-100 truncate">
                          {doc.title}
                        </div>
                      </div>
                      <ArrowUpRight className="mt-1 h-3.5 w-3.5 shrink-0 text-cyan-300" />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Key Sub-Agents in this Department */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <h3 className="font-display text-xs font-semibold tracking-wide text-slate-200">
                  Sub-Agents ({deptAgents.length})
                </h3>
                <button
                  type="button"
                  onClick={onOpenOrg}
                  className="text-[11px] font-medium text-cyan-300 hover:text-cyan-200"
                >
                  View all
                </button>
              </div>
              <div className="divide-y divide-slate-400/10">
                {deptAgents.slice(0, 5).map((sa) => (
                  <div
                    key={sa.id}
                    className="flex items-center justify-between gap-2 py-2 text-xs"
                  >
                    <div className="min-w-0">
                      <span className="font-mono text-[11px] text-cyan-300 mr-1.5">{sa.id}</span>
                      <span className="font-medium text-slate-100">{sa.name}</span>
                    </div>
                    <span className="shrink-0 text-[11px] capitalize text-slate-400">
                      {sa.autonomy}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Actions */}
            <div className="grid grid-cols-2 gap-2.5 pt-1">
              {selectedRt.status === 'critical' ? (
                <>
                  <button
                    type="button"
                    onClick={onRestoreAll}
                    className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-cyan-500 px-3 py-2 text-xs font-semibold text-slate-950 transition-colors hover:bg-cyan-400 whitespace-nowrap"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Restore All
                  </button>
                  <button
                    type="button"
                    onClick={() => onRequestRerouteApproval(selectedDept.id)}
                    className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-amber-400/50 bg-amber-500/10 px-3 py-2 text-xs font-medium text-amber-200 transition-colors hover:bg-amber-500/20 whitespace-nowrap"
                  >
                    Approve Reroute
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => onSimulateIncident(selectedDept.id)}
                    className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-red-400/50 bg-red-500/10 px-3 py-2 text-xs font-medium text-red-200 transition-colors hover:bg-red-500/20 whitespace-nowrap"
                  >
                    <ShieldAlert className="h-3.5 w-3.5" />
                    Test Cascade
                  </button>
                  <button
                    type="button"
                    onClick={onOpenOrg}
                    className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-400/25 bg-slate-800/70 px-3 py-2 text-xs font-medium text-slate-100 transition-colors hover:border-cyan-400/50 whitespace-nowrap"
                  >
                    Manage Agents
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={() => onRequestRebootApproval(selectedDept.id)}
                className="col-span-2 rounded-lg border border-slate-400/20 bg-slate-900/70 px-3 py-2 text-xs font-medium text-slate-200 transition-colors hover:border-amber-400/50 hover:text-amber-200 whitespace-nowrap"
              >
                Request Action Approval (HITL Gate)
              </button>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
