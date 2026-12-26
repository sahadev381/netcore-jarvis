import { useMemo, useState } from 'react';
import { Plus, ShieldCheck, Trash2, Search, Play } from 'lucide-react';
import { DEPARTMENTS } from '../data/businessOsData';
import type {
  DepartmentId,
  HeyBrainAuditEntry,
  HeyBrainClassification,
  HeyBrainItem,
} from '../types';

interface HeyBrainViewProps {
  items: HeyBrainItem[];
  audit: HeyBrainAuditEntry[];
  endpoint: string;
  highlightedBrainId?: string | null;
  onAddItem: (item: HeyBrainItem) => void;
  onUpdateItem: (id: string, patch: Partial<HeyBrainItem>) => void;
  onDeleteItem: (id: string) => void;
  onSaveEndpoint: (url: string) => void;
  onLogExposureFix: (item: HeyBrainItem) => void;
}

type BrainTab = 'vault' | 'audit' | 'bridge';

const CLASS_COLOR: Record<HeyBrainClassification, string> = {
  public: 'text-cyan-300',
  internal: 'text-slate-300',
  restricted: 'text-amber-300',
};

export function HeyBrainView({
  items,
  audit,
  endpoint,
  highlightedBrainId,
  onAddItem,
  onUpdateItem,
  onDeleteItem,
  onSaveEndpoint,
  onLogExposureFix,
}: HeyBrainViewProps) {
  const [tab, setTab] = useState<BrainTab>('vault');
  const [query, setQuery] = useState('');
  const [deptFilter, setDeptFilter] = useState<DepartmentId | 'all'>('all');
  const [sweepNotice, setSweepNotice] = useState<string | null>(null);

  // Add context form
  const [title, setTitle] = useState('');
  const [source, setSource] = useState<HeyBrainItem['source']>('Policy');
  const [classification, setClassification] = useState<HeyBrainClassification>('internal');
  const [summary, setSummary] = useState('');
  const [content, setContent] = useState('');
  const [allowedDepts, setAllowedDepts] = useState<DepartmentId[]>([
    'network_noc',
    'field_support',
  ]);

  // External HeyBrain API / MCP Bridge
  const [endpointInput, setEndpointInput] = useState(endpoint);
  const [testingBridge, setTestingBridge] = useState(false);
  const [bridgeResult, setBridgeResult] = useState<{ ok: boolean; text: string } | null>(null);

  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((item) => {
      if (deptFilter !== 'all' && !item.allowedDepartments.includes(deptFilter)) {
        return false;
      }
      if (q) {
        return (
          item.id.toLowerCase().includes(q) ||
          item.title.toLowerCase().includes(q) ||
          item.summary.toLowerCase().includes(q) ||
          item.content.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [items, query, deptFilter]);

  // Exposure Sweep detects restricted items shared with > 3 departments
  const exposedItems = useMemo(
    () =>
      items.filter(
        (i) => i.classification === 'restricted' && i.allowedDepartments.length > 3
      ),
    [items]
  );

  const toggleDeptOnItem = (item: HeyBrainItem, deptId: DepartmentId) => {
    const next = item.allowedDepartments.includes(deptId)
      ? item.allowedDepartments.filter((d) => d !== deptId)
      : [...item.allowedDepartments, deptId];
    onUpdateItem(item.id, { allowedDepartments: next });
  };

  const runExposureSweep = () => {
    if (exposedItems.length === 0) {
      setSweepNotice('Exposure sweep clean: no restricted documents are over-shared.');
      return;
    }
    setSweepNotice(
      `Found ${exposedItems.length} restricted source(s) accessible by more than 3 departments. Review below to tighten access.`
    );
  };

  const tightenAccess = (item: HeyBrainItem) => {
    const keep: DepartmentId[] =
      item.source === 'Billing'
        ? ['finance_erp', 'legal_compliance']
        : ['legal_compliance', 'it_devops', 'network_noc'];
    onUpdateItem(item.id, { allowedDepartments: keep });
    onLogExposureFix(item);
    setSweepNotice(`Restricted "${item.title}" to least-privilege departments.`);
  };

  const testExternalBridge = async () => {
    if (!endpointInput.trim()) return;
    setTestingBridge(true);
    setBridgeResult(null);
    try {
      const res = await fetch('/api/connector/execute', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: endpointInput.trim(), method: 'GET' }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Bridge test failed.');
      onSaveEndpoint(endpointInput.trim());
      setBridgeResult({
        ok: Boolean(data.ok),
        text: `${data.status} ${data.statusText || ''} — ${String(data.bodyPreview || '').slice(0, 320)}`,
      });
    } catch (err) {
      setBridgeResult({
        ok: false,
        text: err instanceof Error ? err.message : 'Unable to reach HeyBrain endpoint.',
      });
    } finally {
      setTestingBridge(false);
    }
  };

  return (
    <div className="fixed inset-0 top-[56px] z-10 overflow-y-auto bg-[#050A14] pb-44 hud-scroll">
      <div className="mx-auto max-w-[1280px] px-5 py-6 md:px-8">
        {/* Header */}
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-400/15 pb-5">
          <div>
            <h1 className="font-display text-2xl font-bold tracking-tight text-slate-50">
              HeyBrain Shared Context
            </h1>
            <p className="mt-1 text-sm text-slate-400">
              Permission-aware knowledge layer powering cited answers across all 5 chiefs & 99 agents
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={runExposureSweep}
              className="inline-flex items-center gap-1.5 rounded-lg border border-amber-400/40 bg-amber-500/10 px-3 py-1.5 text-xs font-medium text-amber-200 hover:bg-amber-500/20 whitespace-nowrap"
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              Exposure Sweep ({exposedItems.length})
            </button>
            <div className="flex items-center gap-1 rounded-lg border border-slate-400/15 bg-[#080f1d] p-1">
              {(
                [
                  ['vault', `Vault (${items.length})`],
                  ['audit', `Citations (${audit.length})`],
                  ['bridge', 'MCP Bridge'],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setTab(id)}
                  className={`rounded-md px-3 py-1 text-xs font-medium whitespace-nowrap ${
                    tab === id
                      ? 'bg-cyan-500/20 text-cyan-200'
                      : 'text-slate-400 hover:text-slate-100'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {sweepNotice && (
          <div className="mt-4 rounded-lg border border-amber-400/40 bg-amber-950/30 px-4 py-2.5 text-xs text-amber-100">
            {sweepNotice}
          </div>
        )}

        {/* TAB 1: CONTEXT VAULT */}
        {tab === 'vault' && (
          <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
            <div className="lg:col-span-8 space-y-4">
              {/* Search & Dept Filter */}
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative flex-1 min-w-[220px]">
                  <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search HeyBrain IDs (HB-001), SOPs, or policy text…"
                    className="h-9 w-full rounded-lg border border-slate-400/20 bg-[#080f1d] pl-9 pr-3 text-xs text-slate-100 placeholder:text-slate-400"
                  />
                </div>
                <select
                  value={deptFilter}
                  onChange={(e) => setDeptFilter(e.target.value as DepartmentId | 'all')}
                  className="h-9 rounded-lg border border-slate-400/20 bg-[#080f1d] px-3 text-xs text-slate-100"
                >
                  <option value="all">All 7 Departments</option>
                  {DEPARTMENTS.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.number}. {d.shortName}
                    </option>
                  ))}
                </select>
              </div>

              {filteredItems.map((item) => {
                const isExposed =
                  item.classification === 'restricted' && item.allowedDepartments.length > 3;
                const isHighlighted = highlightedBrainId === item.id;

                return (
                  <div
                    key={item.id}
                    className={`rounded-lg border p-4 transition-colors ${
                      isHighlighted
                        ? 'border-cyan-400/70 bg-cyan-950/25'
                        : isExposed
                          ? 'border-amber-400/50 bg-[#0f131f]'
                          : 'border-slate-400/15 bg-[#080f1d]'
                    }`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-400">
                          <span className="font-mono text-cyan-300">{item.id}</span>
                          <span aria-hidden="true">·</span>
                          <span>{item.source}</span>
                          <span aria-hidden="true">·</span>
                          <span className={`capitalize ${CLASS_COLOR[item.classification]}`}>
                            {item.classification}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums">
                            {item.citationsCount} citations
                          </span>
                        </div>
                        <h2 className="mt-1 font-display text-sm font-semibold text-slate-50">
                          {item.title}
                        </h2>
                      </div>
                      <div className="flex items-center gap-1.5">
                        {isExposed && (
                          <button
                            type="button"
                            onClick={() => tightenAccess(item)}
                            className="rounded border border-amber-400/50 bg-amber-500/15 px-2.5 py-1 text-[11px] font-medium text-amber-200 hover:bg-amber-500/25"
                          >
                            Tighten Access
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onDeleteItem(item.id)}
                          aria-label={`Delete ${item.title}`}
                          className="rounded border border-slate-400/20 p-1 text-slate-400 hover:border-red-400/50 hover:text-red-300"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    <p className="mt-2 text-xs leading-relaxed text-slate-300">{item.content}</p>

                    <div className="mt-3 pt-2.5 border-t border-slate-400/10 flex flex-wrap items-center gap-1.5">
                      <span className="text-[11px] text-slate-500 mr-1">Authorized:</span>
                      {DEPARTMENTS.map((d) => {
                        const allowed = item.allowedDepartments.includes(d.id);
                        return (
                          <button
                            key={d.id}
                            type="button"
                            onClick={() => toggleDeptOnItem(item, d.id)}
                            className={`rounded border px-2 py-0.5 text-[10px] font-medium transition-colors ${
                              allowed
                                ? 'border-cyan-400/45 bg-cyan-500/12 text-cyan-200'
                                : 'border-slate-400/15 text-slate-500 hover:text-slate-300'
                            }`}
                          >
                            {d.shortName}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Add Knowledge Source Form */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!title.trim() || !content.trim()) return;
                const nextNum = String(items.length + 1).padStart(3, '0');
                onAddItem({
                  id: `HB-${nextNum}`,
                  title: title.trim(),
                  source,
                  classification,
                  summary: summary.trim() || content.trim().slice(0, 88),
                  content: content.trim(),
                  allowedDepartments: allowedDepts,
                  citationsCount: 0,
                  updatedAt: `Today · ${new Date().toTimeString().slice(0, 5)}`,
                  lastAccessedBy: 'Operator',
                });
                setTitle('');
                setSummary('');
                setContent('');
              }}
              className="lg:col-span-4 rounded-lg border border-slate-400/15 bg-[#080f1d] p-5 space-y-3 sticky top-4"
            >
              <h2 className="font-display text-sm font-semibold text-slate-100">
                Add HeyBrain Context
              </h2>
              <p className="text-xs text-slate-400">
                Add governed policies, SOPs, or department notes with explicit access permissions.
              </p>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Document title"
                className="h-9 w-full rounded border border-slate-400/20 bg-slate-900/70 px-3 text-xs text-slate-100"
              />
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={source}
                  onChange={(e) => setSource(e.target.value as HeyBrainItem['source'])}
                  className="h-9 rounded border border-slate-400/20 bg-slate-900/70 px-2.5 text-xs text-slate-100"
                >
                  <option value="Policy">Policy</option>
                  <option value="Playbook">Playbook</option>
                  <option value="CMS">CMS</option>
                  <option value="ERP">ERP</option>
                  <option value="Billing">Billing</option>
                  <option value="NTA">NTA</option>
                  <option value="Google Drive">Google Drive</option>
                </select>
                <select
                  value={classification}
                  onChange={(e) => setClassification(e.target.value as HeyBrainClassification)}
                  className="h-9 rounded border border-slate-400/20 bg-slate-900/70 px-2.5 text-xs text-slate-100"
                >
                  <option value="public">Public</option>
                  <option value="internal">Internal</option>
                  <option value="restricted">Restricted</option>
                </select>
              </div>
              <input
                type="text"
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                placeholder="Short 1-line summary (optional)"
                className="h-9 w-full rounded border border-slate-400/20 bg-slate-900/70 px-3 text-xs text-slate-100"
              />
              <textarea
                value={content}
                onChange={(e) => setContent(e.target.value)}
                rows={4}
                placeholder="Authoritative knowledge agents can cite…"
                className="w-full rounded border border-slate-400/20 bg-slate-900/70 p-2.5 text-xs text-slate-100"
              />
              <div>
                <div className="text-[11px] text-slate-400 mb-1.5">Allowed Departments</div>
                <div className="flex flex-wrap gap-1.5">
                  {DEPARTMENTS.map((d) => {
                    const active = allowedDepts.includes(d.id);
                    return (
                      <button
                        key={d.id}
                        type="button"
                        onClick={() =>
                          setAllowedDepts((prev) =>
                            prev.includes(d.id)
                              ? prev.filter((x) => x !== d.id)
                              : [...prev, d.id]
                          )
                        }
                        className={`rounded border px-2 py-1 text-[10px] ${
                          active
                            ? 'border-cyan-400/50 bg-cyan-500/15 text-cyan-200'
                            : 'border-slate-400/15 text-slate-400'
                        }`}
                      >
                        {d.shortName}
                      </button>
                    );
                  })}
                </div>
              </div>
              <button
                type="submit"
                disabled={!title.trim() || !content.trim()}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-md bg-cyan-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-cyan-400 disabled:opacity-50"
              >
                <Plus className="h-3.5 w-3.5" />
                Save to HeyBrain
              </button>
            </form>
          </div>
        )}

        {/* TAB 2: CITATION AUDIT LOG */}
        {tab === 'audit' && (
          <div className="mt-6 overflow-x-auto rounded-lg border border-slate-400/15 bg-[#080f1d]">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-400/15 text-[11px] text-slate-400">
                  <th className="py-3 px-4 font-medium">Time</th>
                  <th className="py-3 px-4 font-medium">Source</th>
                  <th className="py-3 px-4 font-medium">Actor</th>
                  <th className="py-3 px-4 font-medium">Event</th>
                  <th className="py-3 px-4 font-medium">Detail</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-400/10">
                {audit.map((entry) => (
                  <tr key={entry.id} className="hover:bg-slate-800/40">
                    <td className="py-3 px-4 font-mono tabular-nums text-slate-400 whitespace-nowrap">
                      {entry.timestamp}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span className="font-mono text-cyan-300 mr-1.5">{entry.brainId}</span>
                      <span className="text-slate-100">{entry.brainTitle}</span>
                    </td>
                    <td className="py-3 px-4 text-slate-300 whitespace-nowrap">{entry.actor}</td>
                    <td
                      className={`py-3 px-4 capitalize font-medium whitespace-nowrap ${
                        entry.action === 'exposure_fix'
                          ? 'text-amber-300'
                          : entry.action === 'blocked'
                            ? 'text-red-300'
                            : 'text-cyan-300'
                      }`}
                    >
                      {entry.action.replace('_', ' ')}
                    </td>
                    <td className="py-3 px-4 text-slate-400">{entry.detail}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* TAB 3: EXTERNAL HEYBRAIN MCP / API BRIDGE */}
        {tab === 'bridge' && (
          <div className="mt-6 max-w-2xl rounded-lg border border-slate-400/15 bg-[#080f1d] p-6 space-y-4">
            <h2 className="font-display text-base font-semibold text-slate-50">
              External HeyBrain MCP / Context Endpoint
            </h2>
            <p className="text-xs leading-relaxed text-slate-400">
              Built-in permission-aware HeyBrain storage is already active locally and feeds
              cited context into every C-suite prompt. If you host an external HeyBrain API or
              MCP gateway, enter its HTTPS endpoint below to test connectivity via the server
              proxy.
            </p>
            <div className="flex flex-wrap gap-2">
              <input
                type="url"
                value={endpointInput}
                onChange={(e) => setEndpointInput(e.target.value)}
                placeholder="https://your-heybrain-gateway.example.com/health"
                className="h-9 min-w-[260px] flex-1 rounded border border-slate-400/20 bg-slate-900/70 px-3 font-mono text-xs text-slate-100"
              />
              <button
                type="button"
                onClick={testExternalBridge}
                disabled={testingBridge || !endpointInput.trim()}
                className="inline-flex h-9 items-center gap-1.5 rounded bg-cyan-500 px-4 text-xs font-semibold text-slate-950 hover:bg-cyan-400 disabled:opacity-50"
              >
                <Play className="h-3.5 w-3.5" />
                {testingBridge ? 'Testing…' : 'Test & Save'}
              </button>
            </div>
            {bridgeResult && (
              <pre
                className={`overflow-x-auto rounded border p-3 font-mono text-[11px] ${
                  bridgeResult.ok
                    ? 'border-cyan-500/30 bg-cyan-950/25 text-cyan-100'
                    : 'border-red-500/30 bg-red-950/30 text-red-200'
                }`}
              >
                {bridgeResult.text}
              </pre>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
