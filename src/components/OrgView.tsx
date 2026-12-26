import { useMemo, useState } from 'react';
import { Search, SlidersHorizontal, Send, X } from 'lucide-react';
import { DEPARTMENTS, TOOL_LABELS } from '../data/businessOsData';
import type {
  AutonomyTier,
  ChiefId,
  DepartmentId,
  ExecutiveChief,
  SubAgent,
  ToolKey,
} from '../types';

interface OrgViewProps {
  chiefs: ExecutiveChief[];
  subAgents: SubAgent[];
  highlightedSubAgentIds: string[];
  onUpdateSubAgent: (agentId: string, patch: Partial<SubAgent>) => void;
  onRunAgentCommand: (prompt: string) => void;
}

const ALL_TOOLS: ToolKey[] = [
  'olt',
  'radius',
  'tr069',
  'cms',
  'erp',
  'billing',
  'gmail',
  'sheets',
  'drive',
  'webhook',
  'rest',
];

const AUTONOMY_LABEL: Record<AutonomyTier, string> = {
  auto: 'Auto-Execute',
  notify: 'Notify & Log',
  approval: 'Require Approval',
};

const AUTONOMY_COLOR: Record<AutonomyTier, string> = {
  auto: 'text-cyan-300',
  notify: 'text-slate-300',
  approval: 'text-amber-300',
};

export function OrgView({
  chiefs,
  subAgents,
  highlightedSubAgentIds,
  onUpdateSubAgent,
  onRunAgentCommand,
}: OrgViewProps) {
  const [chiefFilter, setChiefFilter] = useState<ChiefId | 'all'>('all');
  const [deptFilter, setDeptFilter] = useState<DepartmentId | 'all'>('all');
  const [autonomyFilter, setAutonomyFilter] = useState<AutonomyTier | 'all'>('all');
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [taskPrompt, setTaskPrompt] = useState('');

  const deptById = useMemo(
    () => Object.fromEntries(DEPARTMENTS.map((d) => [d.id, d])),
    []
  );

  const filteredAgents = useMemo(() => {
    const q = query.trim().toLowerCase();
    return subAgents.filter((a) => {
      if (chiefFilter !== 'all' && a.chiefId !== chiefFilter) return false;
      if (deptFilter !== 'all' && a.departmentId !== deptFilter) return false;
      if (autonomyFilter !== 'all' && a.autonomy !== autonomyFilter) return false;
      if (q) {
        const deptName = deptById[a.departmentId]?.name.toLowerCase() ?? '';
        return (
          a.id.toLowerCase().includes(q) ||
          a.name.toLowerCase().includes(q) ||
          a.role.toLowerCase().includes(q) ||
          deptName.includes(q)
        );
      }
      return true;
    });
  }, [subAgents, chiefFilter, deptFilter, autonomyFilter, query, deptById]);

  const selectedAgent = useMemo(
    () => subAgents.find((a) => a.id === selectedId) ?? null,
    [subAgents, selectedId]
  );

  const toggleTool = (agent: SubAgent, tool: ToolKey) => {
    const next = agent.tools.includes(tool)
      ? agent.tools.filter((t) => t !== tool)
      : [...agent.tools, tool];
    onUpdateSubAgent(agent.id, { tools: next });
  };

  return (
    <div className="fixed inset-0 top-[56px] z-10 overflow-y-auto bg-[#050A14] pb-44 hud-scroll">
      <div className="mx-auto max-w-[1280px] px-5 py-6 md:px-8">
        {/* Header */}
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-400/15 pb-5">
          <div>
            <h1 className="font-display text-2xl font-bold tracking-tight text-slate-50">
              Executive Org & 99 Agents
            </h1>
            <p className="mt-1 text-sm text-slate-400">
              5 C-suite main agents · 7 departments · {subAgents.length} specialized sub-agents
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4 text-xs text-slate-300 tabular-nums">
            <span>
              Enabled{' '}
              <strong className="font-mono text-cyan-300">
                {subAgents.filter((a) => a.enabled).length}
              </strong>
            </span>
            <span aria-hidden="true" className="text-slate-600">·</span>
            <span>
              Approval-gated{' '}
              <strong className="font-mono text-amber-300">
                {subAgents.filter((a) => a.autonomy === 'approval').length}
              </strong>
            </span>
          </div>
        </div>

        {/* 5 C-Suite Main Agents Row */}
        <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {chiefs.map((chief) => {
            const active = chiefFilter === chief.id;
            const count =
              chief.id === 'ceo'
                ? subAgents.length
                : subAgents.filter((a) => a.chiefId === chief.id).length;
            return (
              <button
                key={chief.id}
                type="button"
                onClick={() => {
                  setChiefFilter(active || chief.id === 'ceo' ? 'all' : chief.id);
                  setDeptFilter('all');
                }}
                className={`flex flex-col rounded-lg border p-4 text-left transition-colors ${
                  active
                    ? 'border-cyan-400/70 bg-cyan-950/25'
                    : 'border-slate-400/15 bg-[#080f1d] hover:border-slate-400/35'
                }`}
              >
                <div className="flex items-baseline justify-between gap-2">
                  <span className="font-display text-base font-bold text-slate-50">
                    {chief.title}
                  </span>
                  <span className="font-mono text-[11px] tabular-nums text-cyan-300">
                    {count} agents
                  </span>
                </div>
                <div className="mt-1 text-xs font-medium text-slate-200">{chief.name}</div>
                <p className="mt-2 line-clamp-2 text-[11px] leading-relaxed text-slate-400">
                  {chief.mandate}
                </p>
                <div className="mt-3 pt-2 border-t border-slate-400/10 text-[11px] text-slate-300 truncate">
                  {chief.lastDirective}
                </div>
              </button>
            );
          })}
        </div>

        {/* 7 Departments Filter Strip */}
        <div className="mt-6 flex flex-wrap items-center gap-1.5 border-b border-slate-400/15 pb-4">
          <button
            type="button"
            onClick={() => setDeptFilter('all')}
            className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
              deptFilter === 'all'
                ? 'bg-cyan-500/20 text-cyan-200'
                : 'text-slate-400 hover:bg-slate-800/70 hover:text-slate-100'
            }`}
          >
            All 7 Departments
          </button>
          {DEPARTMENTS.map((dept) => (
            <button
              key={dept.id}
              type="button"
              onClick={() => {
                setDeptFilter(dept.id);
                setChiefFilter('all');
              }}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                deptFilter === dept.id
                  ? 'bg-cyan-500/20 text-cyan-200'
                  : 'text-slate-400 hover:bg-slate-800/70 hover:text-slate-100'
              }`}
            >
              {dept.number}. {dept.shortName} ({dept.headcount})
            </button>
          ))}
        </div>

        {/* Search & Autonomy Filter Toolbar */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <div className="relative flex-1 min-w-[240px] max-w-md">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by agent ID (AG-07), name, role, or department…"
              className="h-9 w-full rounded-lg border border-slate-400/20 bg-[#080f1d] pl-9 pr-3 text-xs text-slate-100 placeholder:text-slate-400 focus:border-cyan-400/60 focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-1 rounded-lg border border-slate-400/15 bg-[#080f1d] p-1">
            {(['all', 'auto', 'notify', 'approval'] as const).map((tier) => (
              <button
                key={tier}
                type="button"
                onClick={() => setAutonomyFilter(tier)}
                className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors whitespace-nowrap ${
                  autonomyFilter === tier
                    ? 'bg-cyan-500/20 text-cyan-200'
                    : 'text-slate-400 hover:text-slate-100'
                }`}
              >
                {tier === 'all' ? 'All Modes' : AUTONOMY_LABEL[tier]}
              </button>
            ))}
          </div>
        </div>

        {/* 99-Agent Table + Optional Side Inspector */}
        <div className="mt-4 grid grid-cols-1 gap-5 lg:grid-cols-12 items-start">
          <div className={selectedAgent ? 'lg:col-span-8' : 'lg:col-span-12'}>
            <div className="overflow-x-auto rounded-lg border border-slate-400/15 bg-[#080f1d]">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-400/15 text-[11px] text-slate-400">
                    <th className="py-2.5 px-3 font-medium">ID</th>
                    <th className="py-2.5 px-3 font-medium">Sub-Agent</th>
                    <th className="py-2.5 px-3 font-medium">Department · Chief</th>
                    <th className="py-2.5 px-3 font-medium">Tools</th>
                    <th className="py-2.5 px-3 font-medium">Policy</th>
                    <th className="py-2.5 px-3 text-right font-medium">Runs</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-400/10">
                  {filteredAgents.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-10 text-center text-slate-400">
                        No sub-agents match your current filters.
                      </td>
                    </tr>
                  ) : (
                    filteredAgents.map((agent) => {
                      const isHighlighted = highlightedSubAgentIds.includes(agent.id);
                      const isSelected = selectedId === agent.id;
                      return (
                        <tr
                          key={agent.id}
                          onClick={() => setSelectedId(agent.id)}
                          className={`cursor-pointer transition-colors ${
                            isSelected
                              ? 'bg-cyan-950/35'
                              : isHighlighted
                                ? 'bg-cyan-950/20'
                                : 'hover:bg-slate-800/45'
                          } ${!agent.enabled ? 'opacity-50' : ''}`}
                        >
                          <td className="py-2.5 px-3 font-mono tabular-nums text-slate-400 whitespace-nowrap">
                            {agent.id}
                          </td>
                          <td className="py-2.5 px-3">
                            <div className="font-medium text-slate-100">{agent.name}</div>
                            <div className="mt-0.5 text-[11px] text-slate-400 line-clamp-1">
                              {agent.role}
                            </div>
                          </td>
                          <td className="py-2.5 px-3 text-slate-300 whitespace-nowrap">
                            {deptById[agent.departmentId]?.shortName}{' '}
                            <span className="text-slate-500">·</span>{' '}
                            <span className="font-mono text-[11px] uppercase text-slate-400">
                              {agent.chiefId}
                            </span>
                          </td>
                          <td className="py-2.5 px-3 text-[11px] text-slate-400 whitespace-nowrap">
                            {agent.tools.map((t) => TOOL_LABELS[t]).join(' · ') || 'None'}
                          </td>
                          <td
                            className={`py-2.5 px-3 font-medium whitespace-nowrap ${AUTONOMY_COLOR[agent.autonomy]}`}
                          >
                            {agent.enabled ? AUTONOMY_LABEL[agent.autonomy] : 'Paused'}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-300">
                            {agent.tasksToday}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
            <p className="mt-2 text-[11px] text-slate-400 tabular-nums">
              Showing {filteredAgents.length} of {subAgents.length} sub-agents
            </p>
          </div>

          {/* Sub-Agent Inspector & Permission Editor */}
          {selectedAgent && (
            <div className="lg:col-span-4 rounded-lg border border-slate-400/20 bg-[#080f1d] p-5 sticky top-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="font-mono text-[11px] text-cyan-300">
                    {selectedAgent.id} · Reports to {selectedAgent.chiefId.toUpperCase()}
                  </div>
                  <h2 className="mt-1 font-display text-base font-semibold text-slate-50">
                    {selectedAgent.name}
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-400">
                    {deptById[selectedAgent.departmentId]?.name}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedId(null)}
                  aria-label="Close inspector"
                  className="flex h-7 w-7 items-center justify-center rounded border border-slate-400/20 text-slate-300 hover:text-white"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>

              <p className="mt-3 text-xs leading-relaxed text-slate-200">
                {selectedAgent.role}
              </p>

              {/* Enable Toggle */}
              <div className="mt-4 flex items-center justify-between border-t border-slate-400/15 pt-4 text-xs">
                <span className="text-slate-300">Agent active status</span>
                <button
                  type="button"
                  onClick={() =>
                    onUpdateSubAgent(selectedAgent.id, { enabled: !selectedAgent.enabled })
                  }
                  className={`rounded-md border px-3 py-1 font-medium transition-colors ${
                    selectedAgent.enabled
                      ? 'border-cyan-400/50 bg-cyan-500/15 text-cyan-200'
                      : 'border-slate-400/25 bg-slate-800 text-slate-300'
                  }`}
                >
                  {selectedAgent.enabled ? 'Enabled' : 'Paused'}
                </button>
              </div>

              {/* Autonomy Tier */}
              <div className="mt-4">
                <div className="flex items-center gap-1.5 text-xs font-medium text-slate-200">
                  <SlidersHorizontal className="h-3.5 w-3.5 text-slate-400" />
                  Autonomy Policy
                </div>
                <div className="mt-2 grid grid-cols-3 gap-1.5">
                  {(['auto', 'notify', 'approval'] as const).map((tier) => (
                    <button
                      key={tier}
                      type="button"
                      onClick={() => onUpdateSubAgent(selectedAgent.id, { autonomy: tier })}
                      className={`rounded-md border px-2 py-1.5 text-[11px] font-medium transition-colors ${
                        selectedAgent.autonomy === tier
                          ? 'border-cyan-400/60 bg-cyan-500/15 text-cyan-100'
                          : 'border-slate-400/15 bg-slate-900/60 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {tier === 'auto' ? 'Auto' : tier === 'notify' ? 'Notify' : 'Approve'}
                    </button>
                  ))}
                </div>
              </div>

              {/* Tool Permissions */}
              <div className="mt-4">
                <div className="text-xs font-medium text-slate-200">Allowed System Tools</div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {ALL_TOOLS.map((tool) => {
                    const allowed = selectedAgent.tools.includes(tool);
                    return (
                      <button
                        key={tool}
                        type="button"
                        onClick={() => toggleTool(selectedAgent, tool)}
                        className={`rounded-md border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                          allowed
                            ? 'border-cyan-400/50 bg-cyan-500/15 text-cyan-200'
                            : 'border-slate-400/15 bg-slate-900/50 text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        {TOOL_LABELS[tool]}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Direct Task Runner */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const msg = taskPrompt.trim();
                  if (!msg) return;
                  onRunAgentCommand(
                    `Direct task for ${selectedAgent.id} (${selectedAgent.name}, under ${selectedAgent.chiefId.toUpperCase()}): ${msg}`
                  );
                  setTaskPrompt('');
                }}
                className="mt-5 border-t border-slate-400/15 pt-4"
              >
                <label className="block text-xs font-medium text-slate-200">
                  Assign task to {selectedAgent.name}
                </label>
                <div className="mt-2 flex gap-2">
                  <input
                    type="text"
                    value={taskPrompt}
                    onChange={(e) => setTaskPrompt(e.target.value)}
                    placeholder="e.g. Audit Lalitpur trunk & draft summary"
                    className="h-9 min-w-0 flex-1 rounded-md border border-slate-400/20 bg-slate-900/70 px-3 text-xs text-slate-100 placeholder:text-slate-500 focus:border-cyan-400/60 focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={!taskPrompt.trim()}
                    className="inline-flex h-9 shrink-0 items-center gap-1 rounded-md bg-cyan-500 px-3 text-xs font-semibold text-slate-950 hover:bg-cyan-400 disabled:opacity-50"
                  >
                    <Send className="h-3.5 w-3.5" />
                    Run
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
