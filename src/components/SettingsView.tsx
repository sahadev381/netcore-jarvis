import { useMemo, useState } from 'react';
import {
  Copy,
  Check,
  ExternalLink,
  Link2,
  MapPin,
  Play,
  Plus,
  RotateCcw,
  Search,
  ShieldAlert,
  Trash2,
  X,
} from 'lucide-react';
import { DEPARTMENTS } from '../data/businessOsData';
import {
  ACCESS_LEVEL_LABEL,
  CONNECTOR_TYPE_LABEL,
  CONNECTOR_TYPE_LIST,
  createSafeDepartmentAccess,
} from '../data/settingsData';
import type {
  ApprovalRequest,
  ConnectorAccessLevel,
  ConnectorDeviceType,
  DepartmentId,
  FieldJob,
  FieldStaffMember,
  InfrastructureConnector,
} from '../types';

interface SettingsViewProps {
  connectors: InfrastructureConnector[];
  onAddConnector: (connector: InfrastructureConnector) => void;
  onUpdateConnector: (id: string, patch: Partial<InfrastructureConnector>) => void;
  onDeleteConnector: (id: string) => void;
  onResetAccessMatrix: () => void;
  onQueueApproval: (req: Omit<ApprovalRequest, 'id' | 'status' | 'createdAt'>) => void;
  fieldStaff: FieldStaffMember[];
  fieldJobs: FieldJob[];
  fieldSyncConnected: boolean;
  onRefreshField: () => void;
  onAddFieldStaff: (payload: {
    unitCode: string;
    name: string;
    phone: string;
    assignedZone: string;
    spareFiberMeters: number;
    spareOnuCount: number;
    spareSplitters: number;
  }) => Promise<void>;
  onAssignFieldJob: (payload: {
    staffId: string;
    title: string;
    location: string;
    priority: 'normal' | 'high' | 'critical';
  }) => Promise<void>;
  onIssueFieldLink: (
    staffId: string,
    expiryHours: number
  ) => Promise<{ rawToken: string; expiresAt: string } | null>;
  onRevokeFieldLink: (staffId: string) => Promise<void>;
}

type SettingsTab = 'connectors' | 'access' | 'field';

const ACCESS_ORDER: ConnectorAccessLevel[] = ['none', 'read', 'approval'];

const ACCESS_STYLE: Record<ConnectorAccessLevel, string> = {
  none: 'border-slate-400/15 bg-slate-900/40 text-slate-500 hover:text-slate-300',
  read: 'border-cyan-400/40 bg-cyan-500/10 text-cyan-200 hover:bg-cyan-500/20',
  approval: 'border-amber-400/45 bg-amber-500/10 text-amber-200 hover:bg-amber-500/20',
};

const STAFF_STATUS_COLOR: Record<FieldStaffMember['status'], string> = {
  on_site: 'text-emerald-300',
  en_route: 'text-amber-300',
  standby: 'text-cyan-300',
  offline: 'text-slate-400',
};

const STAFF_STATUS_LABEL: Record<FieldStaffMember['status'], string> = {
  on_site: 'On Site',
  en_route: 'En Route',
  standby: 'Standby',
  offline: 'Offline',
};

export function SettingsView({
  connectors,
  onAddConnector,
  onUpdateConnector,
  onDeleteConnector,
  onResetAccessMatrix,
  onQueueApproval,
  fieldStaff,
  fieldJobs,
  fieldSyncConnected,
  onRefreshField,
  onAddFieldStaff,
  onAssignFieldJob,
  onIssueFieldLink,
  onRevokeFieldLink,
}: SettingsViewProps) {
  const [tab, setTab] = useState<SettingsTab>('connectors');

  // Connector registry state
  const [typeFilter, setTypeFilter] = useState<ConnectorDeviceType | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formType, setFormType] = useState<ConnectorDeviceType>('olt');
  const [formName, setFormName] = useState('');
  const [formVendor, setFormVendor] = useState('Huawei MA5800');
  const [formBaseUrl, setFormBaseUrl] = useState('https://');
  const [formHealthPath, setFormHealthPath] = useState('/api/v1/ont/status');
  const [formMethod, setFormMethod] = useState<'GET' | 'POST' | 'PUT'>('GET');
  const [formAuthType, setFormAuthType] = useState<'none' | 'bearer' | 'x_api_key'>('bearer');
  const [formSecretEnv, setFormSecretEnv] = useState('');
  const [formPayload, setFormPayload] = useState(CONNECTOR_TYPE_LIST[0].defaultPayload);
  const [formError, setFormError] = useState<string | null>(null);

  const [testingId, setTestingId] = useState<string | null>(null);
  const [testNotice, setTestNotice] = useState<{
    id: string;
    ok: boolean;
    message: string;
  } | null>(null);
  const [actionNotice, setActionNotice] = useState<string | null>(null);
  const [testDept, setTestDept] = useState<DepartmentId>('network_noc');

  // Field Staff state
  const [showAddStaff, setShowAddStaff] = useState(false);
  const [staffUnit, setStaffUnit] = useState('');
  const [staffName, setStaffName] = useState('');
  const [staffPhone, setStaffPhone] = useState('');
  const [staffZone, setStaffZone] = useState('Kathmandu Central');
  const [staffFiber, setStaffFiber] = useState(350);
  const [staffOnus, setStaffOnus] = useState(12);
  const [staffSplitters, setStaffSplitters] = useState(6);

  const [assigningStaffId, setAssigningStaffId] = useState<string | null>(null);
  const [jobTitle, setJobTitle] = useState('');
  const [jobLocation, setJobLocation] = useState('');
  const [jobPriority, setJobPriority] = useState<'normal' | 'high' | 'critical'>('high');

  const [expiryHours, setExpiryHours] = useState(24);
  const [issuedUrls, setIssuedUrls] = useState<Record<string, string>>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [fieldBusyId, setFieldBusyId] = useState<string | null>(null);

  const filteredConnectors = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return connectors.filter((c) => {
      if (typeFilter !== 'all' && c.type !== typeFilter) return false;
      if (q) {
        return (
          c.name.toLowerCase().includes(q) ||
          c.vendor.toLowerCase().includes(q) ||
          c.baseUrl.toLowerCase().includes(q) ||
          c.type.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [connectors, typeFilter, searchQuery]);

  const applyTypePreset = (nextType: ConnectorDeviceType) => {
    const meta = CONNECTOR_TYPE_LIST.find((m) => m.id === nextType) ?? CONNECTOR_TYPE_LIST[0];
    setFormType(nextType);
    setFormVendor(meta.vendorPresets[0]);
    setFormHealthPath(meta.defaultPath);
    setFormMethod(meta.defaultMethod);
    setFormPayload(meta.defaultPayload);
  };

  const resetConnectorForm = () => {
    setEditingId(null);
    setFormName('');
    setFormBaseUrl('https://');
    setFormSecretEnv('');
    setFormAuthType('bearer');
    setFormError(null);
    applyTypePreset('olt');
  };

  const startEditConnector = (conn: InfrastructureConnector) => {
    setEditingId(conn.id);
    setFormType(conn.type);
    setFormName(conn.name);
    setFormVendor(conn.vendor);
    setFormBaseUrl(conn.baseUrl);
    setFormHealthPath(conn.healthPath);
    setFormMethod(conn.method);
    setFormAuthType(conn.authHeaderType);
    setFormSecretEnv(conn.secretEnvName ?? '');
    setFormPayload(conn.samplePayload);
    setFormError(null);
    setShowAddForm(true);
  };

  const handleSaveConnector = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!formName.trim()) {
      setFormError('Connector name is required.');
      return;
    }
    let parsed: URL;
    try {
      parsed = new URL(formBaseUrl.trim());
    } catch {
      setFormError('Enter a valid HTTPS base URL (e.g. https://nms-gateway.yourdomain.com).');
      return;
    }
    if (parsed.protocol !== 'https:') {
      setFormError('Only HTTPS endpoints are allowed.');
      return;
    }
    const secretClean = formSecretEnv.trim().toUpperCase();
    if (secretClean && !/^[A-Z][A-Z0-9_]{1,63}$/.test(secretClean)) {
      setFormError('Secret variable name must be UPPER_SNAKE_CASE (e.g. OLT_API_TOKEN).');
      return;
    }

    const normalizedPath = formHealthPath.trim()
      ? formHealthPath.trim().startsWith('/')
        ? formHealthPath.trim()
        : `/${formHealthPath.trim()}`
      : '';

    if (editingId) {
      onUpdateConnector(editingId, {
        name: formName.trim(),
        type: formType,
        vendor: formVendor.trim() || CONNECTOR_TYPE_LABEL[formType],
        baseUrl: formBaseUrl.trim().replace(/\/+$/, ''),
        healthPath: normalizedPath,
        method: formMethod,
        authHeaderType: formAuthType,
        secretEnvName: secretClean || undefined,
        samplePayload: formPayload,
      });
      setActionNotice(`Updated connector "${formName.trim()}".`);
    } else {
      onAddConnector({
        id: `conn-${formType}-${Date.now()}`,
        name: formName.trim(),
        type: formType,
        vendor: formVendor.trim() || CONNECTOR_TYPE_LABEL[formType],
        baseUrl: formBaseUrl.trim().replace(/\/+$/, ''),
        healthPath: normalizedPath,
        method: formMethod,
        authHeaderType: formAuthType,
        secretEnvName: secretClean || undefined,
        samplePayload: formPayload,
        enabled: true,
        departmentAccess: createSafeDepartmentAccess(formType),
      });
      setActionNotice(`Added ${CONNECTOR_TYPE_LABEL[formType]} connector "${formName.trim()}".`);
    }
    setShowAddForm(false);
    resetConnectorForm();
  };

  const handleTestConnector = async (conn: InfrastructureConnector) => {
    setTestingId(conn.id);
    setTestNotice(null);
    const accessLevel = conn.departmentAccess[testDept] ?? 'none';
    const fullUrl = `${conn.baseUrl.replace(/\/+$/, '')}${conn.healthPath || ''}`;

    try {
      const res = await fetch('/api/connector/execute', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          url: fullUrl,
          method: 'GET',
          secretEnvName: conn.secretEnvName,
          authHeaderType: conn.authHeaderType,
          departmentAccessLevel: accessLevel,
          isWriteAction: false,
        }),
      });
      const data = await res.json();
      const testedAt = new Date().toTimeString().slice(0, 8);
      if (!res.ok) {
        onUpdateConnector(conn.id, {
          lastStatus: `Error ${res.status}`,
          lastTestedAt: testedAt,
        });
        setTestNotice({
          id: conn.id,
          ok: false,
          message: data?.error || `Health check failed (${res.status}).`,
        });
      } else {
        const statusLabel = `${data.status} ${data.statusText || ''}`.trim();
        onUpdateConnector(conn.id, {
          lastStatus: statusLabel,
          lastLatencyMs: data.latencyMs,
          lastTestedAt: testedAt,
        });
        setTestNotice({
          id: conn.id,
          ok: Boolean(data.ok),
          message: `${statusLabel} in ${data.latencyMs}ms${data.authAttached ? ' · Server secret attached' : ''}`,
        });
      }
    } catch (err) {
      setTestNotice({
        id: conn.id,
        ok: false,
        message: err instanceof Error ? err.message : 'Network error running health check.',
      });
    } finally {
      setTestingId(null);
    }
  };

  const handleQueueWriteAction = (conn: InfrastructureConnector) => {
    const level = conn.departmentAccess[testDept] ?? 'none';
    if (level !== 'approval') {
      setActionNotice(
        `Set ${DEPARTMENTS.find((d) => d.id === testDept)?.shortName ?? testDept} to Approval tier in Access Matrix before queuing write actions.`
      );
      return;
    }
    const fullUrl = `${conn.baseUrl.replace(/\/+$/, '')}${conn.healthPath || ''}`;
    let parsedBody: unknown = conn.samplePayload;
    try {
      parsedBody = JSON.parse(conn.samplePayload);
    } catch {
      // Send string payload as-is
    }
    const dept = DEPARTMENTS.find((d) => d.id === testDept);
    onQueueApproval({
      title: `Execute ${conn.name} (${conn.method})`,
      agentId: dept?.shortName ?? 'NOC',
      chiefId: dept?.chiefId ?? 'cto',
      tool: conn.type === 'erp' ? 'erp' : conn.type === 'olt' ? 'olt' : 'rest',
      riskLevel: conn.type === 'olt' || conn.type === 'mikrotik' || conn.type === 'router' ? 'high' : 'medium',
      description: `Approval-gated ${CONNECTOR_TYPE_LABEL[conn.type]} action sent via server HTTPS proxy to ${fullUrl}.`,
      impact: `Triggers external ${conn.method} command authorized for ${dept?.name ?? testDept}.`,
      actionType: 'execute_webhook',
      payload: {
        url: fullUrl,
        method: conn.method === 'GET' ? 'POST' : conn.method,
        body: parsedBody,
        secretEnvName: conn.secretEnvName,
        authHeaderType: conn.authHeaderType,
        departmentAccessLevel: level,
        isWriteAction: true,
      },
    });
    setActionNotice(`Queued "${conn.name}" into the Approvals Inbox.`);
  };

  const cycleCellAccess = (conn: InfrastructureConnector, deptId: DepartmentId) => {
    const current = conn.departmentAccess[deptId] ?? 'none';
    const next = ACCESS_ORDER[(ACCESS_ORDER.indexOf(current) + 1) % ACCESS_ORDER.length];
    onUpdateConnector(conn.id, {
      departmentAccess: {
        ...conn.departmentAccess,
        [deptId]: next,
      },
    });
  };

  const handleGenerateLink = async (staffId: string) => {
    setFieldError(null);
    setFieldBusyId(staffId);
    try {
      const result = await onIssueFieldLink(staffId, expiryHours);
      if (result) {
        const url = `${window.location.origin}/?field_token=${encodeURIComponent(result.rawToken)}`;
        setIssuedUrls((prev) => ({ ...prev, [staffId]: url }));
      }
    } catch (err) {
      setFieldError(err instanceof Error ? err.message : 'Unable to generate mobile link.');
    } finally {
      setFieldBusyId(null);
    }
  };

  const handleCopyUrl = async (staffId: string, url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(staffId);
      window.setTimeout(() => setCopiedId((prev) => (prev === staffId ? null : prev)), 2000);
    } catch {
      setFieldError('Clipboard copy was blocked. Select and copy the link manually.');
    }
  };

  const handleCreateStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    setFieldError(null);
    try {
      await onAddFieldStaff({
        unitCode: staffUnit,
        name: staffName,
        phone: staffPhone,
        assignedZone: staffZone,
        spareFiberMeters: staffFiber,
        spareOnuCount: staffOnus,
        spareSplitters: staffSplitters,
      });
      setStaffUnit('');
      setStaffName('');
      setStaffPhone('');
      setShowAddStaff(false);
    } catch (err) {
      setFieldError(err instanceof Error ? err.message : 'Unable to add technician.');
    }
  };

  const handleCreateJob = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!assigningStaffId) return;
    setFieldError(null);
    try {
      await onAssignFieldJob({
        staffId: assigningStaffId,
        title: jobTitle,
        location: jobLocation,
        priority: jobPriority,
      });
      setAssigningStaffId(null);
      setJobTitle('');
      setJobLocation('');
    } catch (err) {
      setFieldError(err instanceof Error ? err.message : 'Unable to assign job.');
    }
  };

  const activePresetMeta =
    CONNECTOR_TYPE_LIST.find((m) => m.id === formType) ?? CONNECTOR_TYPE_LIST[0];

  return (
    <div className="fixed inset-0 top-[56px] z-10 overflow-y-auto bg-[#050A14] pb-44 hud-scroll">
      <div className="mx-auto max-w-[1280px] px-5 py-6 md:px-8">
        {/* Header */}
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-400/15 pb-5">
          <div>
            <h1 className="font-display text-2xl font-bold tracking-tight text-slate-50">
              System Settings
            </h1>
            <p className="mt-1 text-sm text-slate-400">
              Manage OLT, MikroTik, router, server, ERP &amp; CRM connectors, department permissions, and live field staff mobile links
            </p>
          </div>

          <div className="flex items-center gap-1 rounded-lg border border-slate-400/15 bg-[#080f1d] p-1">
            {(
              [
                ['connectors', `Connectors (${connectors.length})`],
                ['access', 'Access Matrix'],
                ['field', `Field Staff (${fieldStaff.length})`],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap ${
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

        {/* Shared Action Notice */}
        {actionNotice && (
          <div className="mt-4 flex items-center justify-between gap-3 rounded-lg border border-cyan-500/35 bg-cyan-950/30 px-4 py-2.5 text-xs text-cyan-100">
            <span>{actionNotice}</span>
            <button
              type="button"
              onClick={() => setActionNotice(null)}
              className="text-cyan-300 hover:text-white"
              aria-label="Dismiss notice"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {/* TAB 1: MULTI-DEVICE CONNECTORS */}
        {tab === 'connectors' && (
          <div className="mt-6 space-y-5">
            <div className="rounded-lg border border-slate-400/15 bg-[#080f1d] px-4 py-3 text-xs leading-relaxed text-slate-300">
              <strong className="font-medium text-slate-100">Security &amp; local hardware note:</strong>{' '}
              Connector calls run through the HTTPS server proxy and block private LAN IPs. Expose on-premise OLTs, MikroTik routers, or RADIUS servers through a secure HTTPS tunnel, and reference secrets by server environment variable name rather than saving passwords in the browser.
            </div>

            {/* Filter & Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-1 rounded-lg border border-slate-400/15 bg-[#080f1d] p-1">
                <button
                  type="button"
                  onClick={() => setTypeFilter('all')}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium whitespace-nowrap ${
                    typeFilter === 'all'
                      ? 'bg-cyan-500/20 text-cyan-200'
                      : 'text-slate-400 hover:text-slate-100'
                  }`}
                >
                  All
                </button>
                {CONNECTOR_TYPE_LIST.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setTypeFilter(m.id)}
                    className={`rounded-md px-2.5 py-1 text-xs font-medium whitespace-nowrap ${
                      typeFilter === m.id
                        ? 'bg-cyan-500/20 text-cyan-200'
                        : 'text-slate-400 hover:text-slate-100'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <Search className="pointer-events-none absolute top-2.5 left-2.5 h-3.5 w-3.5 text-slate-400" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Filter connectors…"
                    className="h-8 rounded-lg border border-slate-400/20 bg-[#080f1d] pl-8 pr-3 text-xs text-slate-100 placeholder:text-slate-500 focus:border-cyan-400/60 focus:outline-none"
                  />
                </div>
                <label className="flex items-center gap-1.5 text-[11px] text-slate-400">
                  Simulate Dept
                  <select
                    value={testDept}
                    onChange={(e) => setTestDept(e.target.value as DepartmentId)}
                    className="h-8 rounded-lg border border-slate-400/20 bg-[#080f1d] px-2 text-xs text-slate-100 focus:border-cyan-400/60 focus:outline-none"
                  >
                    {DEPARTMENTS.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.shortName}
                      </option>
                    ))}
                  </select>
                </label>
                <button
                  type="button"
                  onClick={() => {
                    if (showAddForm) {
                      setShowAddForm(false);
                      resetConnectorForm();
                    } else {
                      resetConnectorForm();
                      setShowAddForm(true);
                    }
                  }}
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-cyan-500 px-3 text-xs font-semibold text-slate-950 hover:bg-cyan-400 whitespace-nowrap"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add Connector
                </button>
              </div>
            </div>

            {/* Add / Edit Connector Form */}
            {showAddForm && (
              <form
                onSubmit={handleSaveConnector}
                className="rounded-xl border border-cyan-400/30 bg-[#080f1d] p-5 space-y-4"
              >
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-sm font-semibold text-slate-100">
                    {editingId ? 'Edit Connector' : 'Add Infrastructure Connector'}
                  </h2>
                  <button
                    type="button"
                    onClick={() => {
                      setShowAddForm(false);
                      resetConnectorForm();
                    }}
                    className="text-slate-400 hover:text-white"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <label className="flex flex-col gap-1 text-xs text-slate-300">
                    Device / Platform Type
                    <select
                      value={formType}
                      onChange={(e) => applyTypePreset(e.target.value as ConnectorDeviceType)}
                      className="rounded-lg border border-slate-400/20 bg-slate-950 px-3 py-2 text-xs text-slate-100 focus:border-cyan-400/60 focus:outline-none"
                    >
                      {CONNECTOR_TYPE_LIST.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.label}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="flex flex-col gap-1 text-xs text-slate-300">
                    Connector Name
                    <input
                      type="text"
                      value={formName}
                      onChange={(e) => setFormName(e.target.value)}
                      placeholder="e.g. Lalitpur OLT-2 Gateway"
                      className="rounded-lg border border-slate-400/20 bg-slate-950 px-3 py-2 text-xs text-slate-100 focus:border-cyan-400/60 focus:outline-none"
                    />
                  </label>
                  <label className="flex flex-col gap-1 text-xs text-slate-300">
                    Vendor / Model
                    <input
                      type="text"
                      value={formVendor}
                      onChange={(e) => setFormVendor(e.target.value)}
                      list="vendor-presets"
                      className="rounded-lg border border-slate-400/20 bg-slate-950 px-3 py-2 text-xs text-slate-100 focus:border-cyan-400/60 focus:outline-none"
                    />
                    <datalist id="vendor-presets">
                      {activePresetMeta.vendorPresets.map((v) => (
                        <option key={v} value={v} />
                      ))}
                    </datalist>
                  </label>
                </div>

                <p className="text-[11px] text-slate-400">{activePresetMeta.hint}</p>

                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                  <label className="sm:col-span-2 flex flex-col gap-1 text-xs text-slate-300">
                    HTTPS Base URL
                    <input
                      type="url"
                      value={formBaseUrl}
                      onChange={(e) => setFormBaseUrl(e.target.value)}
                      placeholder="https://gateway.your-isp.com"
                      className="rounded-lg border border-slate-400/20 bg-slate-950 px-3 py-2 font-mono text-xs text-slate-100 focus:border-cyan-400/60 focus:outline-none"
                    />
                  </label>
                  <label className="flex flex-col gap-1 text-xs text-slate-300">
                    Health / API Path
                    <input
                      type="text"
                      value={formHealthPath}
                      onChange={(e) => setFormHealthPath(e.target.value)}
                      placeholder="/api/v1/status"
                      className="rounded-lg border border-slate-400/20 bg-slate-950 px-3 py-2 font-mono text-xs text-slate-100 focus:border-cyan-400/60 focus:outline-none"
                    />
                  </label>
                  <label className="flex flex-col gap-1 text-xs text-slate-300">
                    Write Method
                    <select
                      value={formMethod}
                      onChange={(e) => setFormMethod(e.target.value as 'GET' | 'POST' | 'PUT')}
                      className="rounded-lg border border-slate-400/20 bg-slate-950 px-3 py-2 text-xs text-slate-100 focus:border-cyan-400/60 focus:outline-none"
                    >
                      <option value="GET">GET</option>
                      <option value="POST">POST</option>
                      <option value="PUT">PUT</option>
                    </select>
                  </label>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <label className="flex flex-col gap-1 text-xs text-slate-300">
                    Auth Header Type
                    <select
                      value={formAuthType}
                      onChange={(e) =>
                        setFormAuthType(e.target.value as 'none' | 'bearer' | 'x_api_key')
                      }
                      className="rounded-lg border border-slate-400/20 bg-slate-950 px-3 py-2 text-xs text-slate-100 focus:border-cyan-400/60 focus:outline-none"
                    >
                      <option value="none">None</option>
                      <option value="bearer">Authorization: Bearer</option>
                      <option value="x_api_key">X-API-Key</option>
                    </select>
                  </label>
                  <label className="sm:col-span-2 flex flex-col gap-1 text-xs text-slate-300">
                    Server Secret Env Name (optional — never store raw keys here)
                    <input
                      type="text"
                      value={formSecretEnv}
                      onChange={(e) => setFormSecretEnv(e.target.value)}
                      placeholder="e.g. MIKROTIK_CORE_TOKEN"
                      className="rounded-lg border border-slate-400/20 bg-slate-950 px-3 py-2 font-mono text-xs text-slate-100 focus:border-cyan-400/60 focus:outline-none"
                    />
                  </label>
                </div>

                <label className="flex flex-col gap-1 text-xs text-slate-300">
                  Sample JSON Payload (used when queuing approval-gated writes)
                  <textarea
                    rows={3}
                    value={formPayload}
                    onChange={(e) => setFormPayload(e.target.value)}
                    className="rounded-lg border border-slate-400/20 bg-slate-950 px-3 py-2 font-mono text-xs text-slate-100 focus:border-cyan-400/60 focus:outline-none"
                  />
                </label>

                {formError && <p className="text-xs text-red-300">{formError}</p>}

                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setShowAddForm(false);
                      resetConnectorForm();
                    }}
                    className="rounded-lg border border-slate-400/20 px-4 py-2 text-xs text-slate-300 hover:text-white"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="rounded-lg bg-cyan-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-cyan-400"
                  >
                    {editingId ? 'Save Changes' : 'Save Connector'}
                  </button>
                </div>
              </form>
            )}

            {/* Connectors Table */}
            <div className="overflow-x-auto rounded-xl border border-slate-400/15 bg-[#080f1d]">
              {filteredConnectors.length === 0 ? (
                <div className="px-6 py-12 text-center">
                  <p className="text-sm text-slate-300">No connectors match this filter.</p>
                  <button
                    type="button"
                    onClick={() => {
                      setTypeFilter('all');
                      setSearchQuery('');
                    }}
                    className="mt-3 text-xs font-medium text-cyan-300 hover:text-cyan-200"
                  >
                    Clear filters
                  </button>
                </div>
              ) : (
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-400/15 text-[11px] text-slate-400">
                      <th className="px-4 py-3 font-medium">Connector</th>
                      <th className="px-3 py-3 font-medium">Endpoint</th>
                      <th className="px-3 py-3 font-medium">Dept Access ({DEPARTMENTS.find((d) => d.id === testDept)?.shortName})</th>
                      <th className="px-3 py-3 font-medium">Last Check</th>
                      <th className="px-4 py-3 text-right font-medium">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-400/10">
                    {filteredConnectors.map((conn) => {
                      const deptLevel = conn.departmentAccess[testDept] ?? 'none';
                      const notice = testNotice?.id === conn.id ? testNotice : null;
                      return (
                        <tr key={conn.id} className="hover:bg-slate-800/30">
                          <td className="px-4 py-3 align-top">
                            <div className="font-medium text-slate-100">{conn.name}</div>
                            <div className="mt-0.5 text-[11px] text-slate-400">
                              {CONNECTOR_TYPE_LABEL[conn.type]} · {conn.vendor}
                              {conn.secretEnvName ? ` · ${conn.secretEnvName}` : ''}
                              {!conn.enabled ? ' · Disabled' : ''}
                            </div>
                          </td>
                          <td className="px-3 py-3 align-top font-mono text-[11px] text-slate-300">
                            <div className="max-w-[260px] truncate">{conn.baseUrl}</div>
                            <div className="text-slate-500">
                              {conn.method} {conn.healthPath || '/'}
                            </div>
                          </td>
                          <td className="px-3 py-3 align-top">
                            <span
                              className={`text-[11px] font-medium ${
                                deptLevel === 'approval'
                                  ? 'text-amber-300'
                                  : deptLevel === 'read'
                                    ? 'text-cyan-300'
                                    : 'text-slate-500'
                              }`}
                            >
                              {ACCESS_LEVEL_LABEL[deptLevel]}
                            </span>
                            <div className="mt-0.5 text-[10px] text-slate-500 tabular-nums">
                              {Object.values(conn.departmentAccess).filter((v) => v !== 'none').length} of 7 depts
                            </div>
                          </td>
                          <td className="px-3 py-3 align-top font-mono text-[11px] tabular-nums">
                            {notice ? (
                              <span className={notice.ok ? 'text-emerald-300' : 'text-red-300'}>
                                {notice.message}
                              </span>
                            ) : conn.lastStatus ? (
                              <div>
                                <div className="text-slate-200">{conn.lastStatus}</div>
                                <div className="text-slate-500">
                                  {conn.lastLatencyMs ? `${conn.lastLatencyMs}ms · ` : ''}
                                  {conn.lastTestedAt}
                                </div>
                              </div>
                            ) : (
                              <span className="text-slate-500">Not tested</span>
                            )}
                          </td>
                          <td className="px-4 py-3 align-top text-right">
                            <div className="inline-flex items-center justify-end gap-1.5">
                              <button
                                type="button"
                                disabled={!conn.enabled || testingId === conn.id}
                                onClick={() => void handleTestConnector(conn)}
                                className="inline-flex items-center gap-1 rounded border border-cyan-400/35 bg-cyan-500/10 px-2.5 py-1 text-[11px] font-medium text-cyan-200 hover:bg-cyan-500/20 disabled:opacity-40 whitespace-nowrap"
                              >
                                <Play className="h-3 w-3" />
                                {testingId === conn.id ? 'Testing…' : 'Test Read'}
                              </button>
                              <button
                                type="button"
                                disabled={!conn.enabled}
                                onClick={() => handleQueueWriteAction(conn)}
                                className="rounded border border-amber-400/35 bg-amber-500/10 px-2.5 py-1 text-[11px] font-medium text-amber-200 hover:bg-amber-500/20 disabled:opacity-40 whitespace-nowrap"
                              >
                                Queue
                              </button>
                              <button
                                type="button"
                                onClick={() => startEditConnector(conn)}
                                className="rounded border border-slate-400/20 px-2 py-1 text-[11px] text-slate-300 hover:text-white whitespace-nowrap"
                              >
                                Edit
                              </button>
                              <button
                                type="button"
                                onClick={() => onUpdateConnector(conn.id, { enabled: !conn.enabled })}
                                className="rounded border border-slate-400/20 px-2 py-1 text-[11px] text-slate-300 hover:text-white whitespace-nowrap"
                              >
                                {conn.enabled ? 'Disable' : 'Enable'}
                              </button>
                              <button
                                type="button"
                                onClick={() => onDeleteConnector(conn.id)}
                                aria-label={`Delete ${conn.name}`}
                                className="rounded border border-slate-400/15 p-1 text-slate-400 hover:border-red-400/50 hover:text-red-300"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        )}

        {/* TAB 2: 7-DEPARTMENT ACCESS MATRIX */}
        {tab === 'access' && (
          <div className="mt-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs text-slate-400">
                Click any cell to cycle access: <span className="text-slate-300">No Access</span> →{' '}
                <span className="text-cyan-300">Read</span> →{' '}
                <span className="text-amber-300">Approval Required</span>. Mutating commands always require Approval tier.
              </p>
              <button
                type="button"
                onClick={() => {
                  onResetAccessMatrix();
                  setActionNotice('Reset department permissions to safe ISP defaults.');
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-400/20 bg-[#080f1d] px-3 py-1.5 text-xs text-slate-200 hover:border-cyan-400/50 whitespace-nowrap"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset Safe Defaults
              </button>
            </div>

            <div className="overflow-x-auto rounded-xl border border-slate-400/15 bg-[#080f1d]">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-400/15 text-[11px] text-slate-400">
                    <th className="px-4 py-3 font-medium">Connector</th>
                    {DEPARTMENTS.map((d) => (
                      <th key={d.id} className="px-2.5 py-3 text-center font-medium whitespace-nowrap">
                        {d.shortName}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-400/10">
                  {connectors.map((conn) => (
                    <tr key={conn.id} className="hover:bg-slate-800/25">
                      <td className="px-4 py-3">
                        <div className="font-medium text-slate-100 whitespace-nowrap">{conn.name}</div>
                        <div className="text-[11px] text-slate-400">
                          {CONNECTOR_TYPE_LABEL[conn.type]} · {conn.vendor}
                        </div>
                      </td>
                      {DEPARTMENTS.map((d) => {
                        const lvl = conn.departmentAccess[d.id] ?? 'none';
                        return (
                          <td key={d.id} className="px-2 py-2.5 text-center">
                            <button
                              type="button"
                              onClick={() => cycleCellAccess(conn, d.id)}
                              className={`min-w-[78px] rounded-md border px-2 py-1 text-[11px] font-medium transition-colors whitespace-nowrap ${ACCESS_STYLE[lvl]}`}
                            >
                              {ACCESS_LEVEL_LABEL[lvl]}
                            </button>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 3: FIELD STAFF MONITOR & MOBILE LINKS */}
        {tab === 'field' && (
          <div className="mt-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="text-xs text-slate-400">
                Server sync:{' '}
                <span className={fieldSyncConnected ? 'font-medium text-emerald-300' : 'text-amber-300'}>
                  {fieldSyncConnected ? 'Live SSE connected' : 'Reconnecting…'}
                </span>
                <span aria-hidden="true" className="mx-2 text-slate-600">·</span>
                <span>{fieldStaff.length} technicians · {fieldJobs.filter((j) => j.status !== 'resolved').length} open jobs</span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <label className="flex items-center gap-1.5 text-[11px] text-slate-400">
                  Link expiry
                  <select
                    value={expiryHours}
                    onChange={(e) => setExpiryHours(Number(e.target.value))}
                    className="h-8 rounded-lg border border-slate-400/20 bg-[#080f1d] px-2 text-xs text-slate-100 focus:border-cyan-400/60 focus:outline-none"
                  >
                    <option value={12}>12 hours</option>
                    <option value={24}>24 hours</option>
                    <option value={168}>7 days</option>
                  </select>
                </label>
                <button
                  type="button"
                  onClick={onRefreshField}
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-400/20 bg-[#080f1d] px-3 text-xs text-slate-200 hover:border-cyan-400/50 whitespace-nowrap"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Refresh
                </button>
                <button
                  type="button"
                  onClick={() => setShowAddStaff((s) => !s)}
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-cyan-500 px-3 text-xs font-semibold text-slate-950 hover:bg-cyan-400 whitespace-nowrap"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add Technician
                </button>
              </div>
            </div>

            {fieldError && (
              <div className="flex items-center justify-between gap-3 rounded-lg border border-red-500/40 bg-red-950/40 px-4 py-2.5 text-xs text-red-200">
                <span>{fieldError}</span>
                <button type="button" onClick={() => setFieldError(null)} className="text-red-300 hover:text-white">
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            )}

            {/* Add Technician Form */}
            {showAddStaff && (
              <form
                onSubmit={handleCreateStaff}
                className="rounded-xl border border-cyan-400/30 bg-[#080f1d] p-5 space-y-3"
              >
                <h2 className="font-display text-sm font-semibold text-slate-100">
                  Add Field Technician
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                  <input
                    required
                    type="text"
                    value={staffUnit}
                    onChange={(e) => setStaffUnit(e.target.value)}
                    placeholder="Unit (e.g. FTTH-14)"
                    className="rounded-lg border border-slate-400/20 bg-slate-950 px-3 py-2 text-xs text-slate-100 focus:border-cyan-400/60 focus:outline-none"
                  />
                  <input
                    required
                    type="text"
                    value={staffName}
                    onChange={(e) => setStaffName(e.target.value)}
                    placeholder="Full name"
                    className="rounded-lg border border-slate-400/20 bg-slate-950 px-3 py-2 text-xs text-slate-100 focus:border-cyan-400/60 focus:outline-none"
                  />
                  <input
                    type="text"
                    value={staffPhone}
                    onChange={(e) => setStaffPhone(e.target.value)}
                    placeholder="Phone (+977-...)"
                    className="rounded-lg border border-slate-400/20 bg-slate-950 px-3 py-2 text-xs text-slate-100 focus:border-cyan-400/60 focus:outline-none"
                  />
                  <input
                    type="text"
                    value={staffZone}
                    onChange={(e) => setStaffZone(e.target.value)}
                    placeholder="Assigned zone"
                    className="rounded-lg border border-slate-400/20 bg-slate-950 px-3 py-2 text-xs text-slate-100 focus:border-cyan-400/60 focus:outline-none"
                  />
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <label className="flex flex-col gap-1 text-[11px] text-slate-400">
                    Spare Fiber (m)
                    <input
                      type="number"
                      min={0}
                      value={staffFiber}
                      onChange={(e) => setStaffFiber(Number(e.target.value))}
                      className="rounded-lg border border-slate-400/20 bg-slate-950 px-3 py-1.5 font-mono text-xs text-slate-100"
                    />
                  </label>
                  <label className="flex flex-col gap-1 text-[11px] text-slate-400">
                    Spare ONUs
                    <input
                      type="number"
                      min={0}
                      value={staffOnus}
                      onChange={(e) => setStaffOnus(Number(e.target.value))}
                      className="rounded-lg border border-slate-400/20 bg-slate-950 px-3 py-1.5 font-mono text-xs text-slate-100"
                    />
                  </label>
                  <label className="flex flex-col gap-1 text-[11px] text-slate-400">
                    Splitters
                    <input
                      type="number"
                      min={0}
                      value={staffSplitters}
                      onChange={(e) => setStaffSplitters(Number(e.target.value))}
                      className="rounded-lg border border-slate-400/20 bg-slate-950 px-3 py-1.5 font-mono text-xs text-slate-100"
                    />
                  </label>
                </div>
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowAddStaff(false)}
                    className="rounded-lg border border-slate-400/20 px-3 py-1.5 text-xs text-slate-300 hover:text-white"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="rounded-lg bg-cyan-500 px-3.5 py-1.5 text-xs font-semibold text-slate-950 hover:bg-cyan-400"
                  >
                    Save Technician
                  </button>
                </div>
              </form>
            )}

            {/* Assign Job Inline Modal */}
            {assigningStaffId && (
              <form
                onSubmit={handleCreateJob}
                className="rounded-xl border border-amber-400/35 bg-[#080f1d] p-4 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-sm font-semibold text-slate-100">
                    Assign Job to{' '}
                    {fieldStaff.find((s) => s.id === assigningStaffId)?.unitCode ?? 'Technician'}
                  </h2>
                  <button type="button" onClick={() => setAssigningStaffId(null)} className="text-slate-400 hover:text-white">
                    <X className="h-4 w-4" />
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <input
                    required
                    type="text"
                    value={jobTitle}
                    onChange={(e) => setJobTitle(e.target.value)}
                    placeholder="Job title (e.g. Splice 24F drop cut)"
                    className="rounded-lg border border-slate-400/20 bg-slate-950 px-3 py-2 text-xs text-slate-100"
                  />
                  <input
                    required
                    type="text"
                    value={jobLocation}
                    onChange={(e) => setJobLocation(e.target.value)}
                    placeholder="Location / pole / cabinet"
                    className="rounded-lg border border-slate-400/20 bg-slate-950 px-3 py-2 text-xs text-slate-100"
                  />
                  <select
                    value={jobPriority}
                    onChange={(e) =>
                      setJobPriority(e.target.value as 'normal' | 'high' | 'critical')
                    }
                    className="rounded-lg border border-slate-400/20 bg-slate-950 px-3 py-2 text-xs text-slate-100"
                  >
                    <option value="normal">Normal priority</option>
                    <option value="high">High priority</option>
                    <option value="critical">Critical outage</option>
                  </select>
                </div>
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setAssigningStaffId(null)}
                    className="rounded-lg border border-slate-400/20 px-3 py-1.5 text-xs text-slate-300"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="rounded-lg bg-amber-400 px-3.5 py-1.5 text-xs font-semibold text-slate-950 hover:bg-amber-300"
                  >
                    Send Job Live
                  </button>
                </div>
              </form>
            )}

            {/* Field Staff Roster */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {fieldStaff.map((member) => {
                const jobs = fieldJobs.filter((j) => j.staffId === member.id);
                const liveUrl = issuedUrls[member.id];
                const hasValidLink =
                  member.activeLink &&
                  !member.activeLink.revoked &&
                  Date.parse(member.activeLink.expiresAt) > Date.now();

                return (
                  <div
                    key={member.id}
                    className="rounded-xl border border-slate-400/15 bg-[#080f1d] p-4 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex items-baseline gap-2">
                          <span className="font-mono text-xs text-cyan-300">{member.unitCode}</span>
                          <span className="font-display text-sm font-semibold text-slate-100 truncate">
                            {member.name}
                          </span>
                        </div>
                        <div className="mt-0.5 text-[11px] text-slate-400">
                          {member.assignedZone}
                          {member.phone ? ` · ${member.phone}` : ''}
                        </div>
                      </div>
                      <span className={`text-xs font-medium shrink-0 ${STAFF_STATUS_COLOR[member.status]}`}>
                        {STAFF_STATUS_LABEL[member.status]}
                      </span>
                    </div>

                    {/* Live GPS + Stock Summary */}
                    <div className="grid grid-cols-2 gap-3 border-y border-slate-400/10 py-2.5 text-xs">
                      <div>
                        <div className="flex items-center gap-1 text-[11px] text-slate-400">
                          <MapPin className="h-3 w-3 text-cyan-300" />
                          Last GPS / Landmark
                        </div>
                        <div className="mt-0.5 text-slate-200 truncate">
                          {member.lastLandmark || 'No check-in yet'}
                        </div>
                        {member.lastLat !== null && member.lastLng !== null && (
                          <div className="font-mono text-[10px] tabular-nums text-slate-400">
                            {member.lastLat.toFixed(4)}, {member.lastLng.toFixed(4)}
                            {member.lastAccuracyM ? ` (±${member.lastAccuracyM}m)` : ''}
                          </div>
                        )}
                      </div>
                      <div>
                        <div className="text-[11px] text-slate-400">Kit Stock</div>
                        <div className="mt-0.5 font-mono text-[11px] tabular-nums text-slate-200">
                          {member.spareFiberMeters}m fiber · {member.spareOnuCount} ONUs · {member.spareSplitters} splitters
                        </div>
                        <div className="text-[10px] text-slate-500 tabular-nums">
                          {member.lastCheckInAt
                            ? `Updated ${new Date(member.lastCheckInAt).toTimeString().slice(0, 8)}`
                            : 'Awaiting mobile check-in'}
                        </div>
                      </div>
                    </div>

                    {/* Latest Note & Jobs */}
                    <div className="space-y-1.5 text-xs">
                      <p className="text-slate-300 leading-relaxed">{member.latestNote}</p>
                      {jobs.length > 0 && (
                        <div className="divide-y divide-slate-400/10 pt-1">
                          {jobs.slice(0, 3).map((j) => (
                            <div key={j.id} className="flex items-center justify-between gap-2 py-1.5 text-[11px]">
                              <span className="truncate text-slate-200">{j.title}</span>
                              <span className="shrink-0 capitalize font-mono text-slate-400">
                                {j.status.replace('_', ' ')}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Shareable Mobile Link Controls */}
                    <div className="space-y-2 border-t border-slate-400/10 pt-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="text-[11px] text-slate-400">
                          {hasValidLink ? (
                            <span className="text-emerald-300">
                              Active link · {member.activeLink?.tokenPreview}
                            </span>
                          ) : member.activeLink?.revoked ? (
                            <span className="inline-flex items-center gap-1 text-red-300">
                              <ShieldAlert className="h-3 w-3" />
                              Link revoked
                            </span>
                          ) : (
                            <span>No active mobile link</span>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setAssigningStaffId(member.id)}
                            className="rounded border border-slate-400/20 px-2.5 py-1 text-[11px] text-slate-200 hover:border-cyan-400/50 whitespace-nowrap"
                          >
                            Assign Job
                          </button>
                          <button
                            type="button"
                            disabled={fieldBusyId === member.id}
                            onClick={() => void handleGenerateLink(member.id)}
                            className="inline-flex items-center gap-1 rounded border border-cyan-400/40 bg-cyan-500/10 px-2.5 py-1 text-[11px] font-medium text-cyan-200 hover:bg-cyan-500/20 disabled:opacity-50 whitespace-nowrap"
                          >
                            <Link2 className="h-3 w-3" />
                            {hasValidLink ? 'Regenerate' : 'Generate Link'}
                          </button>
                          {hasValidLink && (
                            <button
                              type="button"
                              onClick={() => {
                                setIssuedUrls((prev) => {
                                  const next = { ...prev };
                                  delete next[member.id];
                                  return next;
                                });
                                void onRevokeFieldLink(member.id);
                              }}
                              className="rounded border border-red-400/35 bg-red-500/10 px-2.5 py-1 text-[11px] text-red-200 hover:bg-red-500/20 whitespace-nowrap"
                            >
                              Revoke
                            </button>
                          )}
                        </div>
                      </div>

                      {liveUrl && (
                        <div className="flex items-center gap-2 rounded-lg border border-cyan-400/30 bg-slate-950/90 px-2.5 py-1.5">
                          <input
                            type="text"
                            readOnly
                            value={liveUrl}
                            className="min-w-0 flex-1 bg-transparent font-mono text-[11px] text-cyan-200 focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => void handleCopyUrl(member.id, liveUrl)}
                            className="inline-flex shrink-0 items-center gap-1 rounded bg-cyan-500/20 px-2 py-1 text-[11px] font-medium text-cyan-100 hover:bg-cyan-500/30 whitespace-nowrap"
                          >
                            {copiedId === member.id ? (
                              <>
                                <Check className="h-3 w-3" />
                                Copied
                              </>
                            ) : (
                              <>
                                <Copy className="h-3 w-3" />
                                Copy
                              </>
                            )}
                          </button>
                          <a
                            href={liveUrl}
                            target="_blank"
                            rel="noreferrer"
                            title="Open mobile preview"
                            className="inline-flex shrink-0 items-center gap-1 rounded border border-slate-400/20 px-2 py-1 text-[11px] text-slate-200 hover:text-white whitespace-nowrap"
                          >
                            <ExternalLink className="h-3 w-3" />
                            Open
                          </a>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
