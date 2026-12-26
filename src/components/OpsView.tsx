import { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  CheckCircle2,
  Clock,
  MapPin,
  Pause,
  Play,
  Plus,
  RefreshCw,
  Router,
  ShieldCheck,
  Sparkles,
  Wifi,
} from 'lucide-react';
import type {
  ActivityEntry,
  ApprovalRequest,
  BgpPeer,
  ChiefId,
  DepartmentId,
  FieldJob,
  FieldStaffMember,
  GponPonPort,
  MikrotikSession,
  PaymentGatewayId,
  PaymentTransaction,
  RenewalRule,
  ScheduledRoutine,
  Tr069Device,
} from '../types';

type OpsTab = 'noc' | 'field' | 'payments' | 'routines';

interface OpsViewProps {
  gponPorts: GponPonPort[];
  onRefreshGpon: () => void;
  pppoeSessions: MikrotikSession[];
  bgpPeers: BgpPeer[];
  tr069Devices: Tr069Device[];
  onRunTr069Diag: (deviceId: string) => void;
  fieldStaff: FieldStaffMember[];
  fieldJobs: FieldJob[];
  paymentTxns: PaymentTransaction[];
  onVerifyPayment: (txnId: string) => void;
  onSimulatePaymentWebhook: () => void;
  renewalRules: RenewalRule[];
  onUpdateRenewalRule: (id: string, patch: Partial<RenewalRule>) => void;
  scheduledRoutines: ScheduledRoutine[];
  onAddRoutine: (routine: ScheduledRoutine) => void;
  onUpdateRoutine: (id: string, patch: Partial<ScheduledRoutine>) => void;
  onRunRoutine: (routine: ScheduledRoutine) => void;
  onQueueApproval: (req: Omit<ApprovalRequest, 'id' | 'status' | 'createdAt'>) => void;
  onLogActivity: (entries: Omit<ActivityEntry, 'id' | 'timestamp'>[]) => void;
}

const GATEWAY_LABEL: Record<PaymentGatewayId, string> = {
  esewa: 'eSewa',
  khalti: 'Khalti',
  connectips: 'ConnectIPS',
  fonepay: 'Fonepay',
};

const CHANNEL_LABEL: Record<RenewalRule['channel'], string> = {
  sms: 'SMS',
  whatsapp: 'WhatsApp',
  email: 'Email',
};

const CHIEF_COLORS: Record<ChiefId, string> = {
  ceo: 'text-cyan-200',
  cto: 'text-sky-300',
  coo: 'text-emerald-300',
  cmo: 'text-amber-300',
  cfo: 'text-violet-300',
};

// Pure SVG projection for Kathmandu Valley (zero external API keys required)
const MAP_BOUNDS = {
  minLat: 27.652,
  maxLat: 27.72,
  minLng: 85.298,
  maxLng: 85.448,
};
const MAP_W = 680;
const MAP_H = 320;

function projectLatLng(lat: number, lng: number): { x: number; y: number } {
  const xRatio = (lng - MAP_BOUNDS.minLng) / (MAP_BOUNDS.maxLng - MAP_BOUNDS.minLng);
  const yRatio = (MAP_BOUNDS.maxLat - lat) / (MAP_BOUNDS.maxLat - MAP_BOUNDS.minLat);
  return {
    x: Math.max(24, Math.min(MAP_W - 24, xRatio * MAP_W)),
    y: Math.max(24, Math.min(MAP_H - 24, yRatio * MAP_H)),
  };
}

const VALLEY_LANDMARKS = [
  { label: 'Kamaladi POP', lat: 27.7042, lng: 85.324 },
  { label: 'Baneshwor', lat: 27.6938, lng: 85.3372 },
  { label: 'Tinkune', lat: 27.685, lng: 85.349 },
  { label: 'Koteshwor', lat: 27.678, lng: 85.3495 },
  { label: 'Pulchowk', lat: 27.6728, lng: 85.3188 },
  { label: 'Lagankhel', lat: 27.6644, lng: 85.3188 },
  { label: 'Thimi', lat: 27.6788, lng: 85.3885 },
  { label: 'Suryabinayak', lat: 27.671, lng: 85.4298 },
];

const CREW_STROKES = ['#22d3ee', '#34d399', '#fbbf24', '#a78bfa', '#fb7185'];

export function OpsView({
  gponPorts,
  onRefreshGpon,
  pppoeSessions,
  bgpPeers,
  tr069Devices,
  onRunTr069Diag,
  fieldStaff,
  fieldJobs,
  paymentTxns,
  onVerifyPayment,
  onSimulatePaymentWebhook,
  renewalRules,
  onUpdateRenewalRule,
  scheduledRoutines,
  onAddRoutine,
  onUpdateRoutine,
  onRunRoutine,
  onQueueApproval,
  onLogActivity,
}: OpsViewProps) {
  const [subTab, setSubTab] = useState<OpsTab>('noc');
  const [onlyWeakPon, setOnlyWeakPon] = useState(false);
  const [sessionSearch, setSessionSearch] = useState('');
  const [gatewayFilter, setGatewayFilter] = useState<'all' | PaymentGatewayId>('all');
  const [notice, setNotice] = useState<string | null>(null);

  // Trail replay state (#12)
  const [selectedStaffId, setSelectedStaffId] = useState<string>('all');
  const [replayPct, setReplayPct] = useState(100);
  const [replaying, setReplaying] = useState(false);

  // Add routine form (#91)
  const [addingRoutine, setAddingRoutine] = useState(false);
  const [rtnName, setRtnName] = useState('');
  const [rtnSchedule, setRtnSchedule] = useState('Daily · 09:30 NPT');
  const [rtnChief, setRtnChief] = useState<ChiefId>('cto');
  const [rtnAgent, setRtnAgent] = useState('AG-08');
  const [rtnDesc, setRtnDesc] = useState('');
  const [rtnApproval, setRtnApproval] = useState(true);

  useEffect(() => {
    if (!replaying) return;
    const timer = window.setInterval(() => {
      setReplayPct((prev) => {
        if (prev >= 100) {
          setReplaying(false);
          return 100;
        }
        return Math.min(100, prev + 10);
      });
    }, 600);
    return () => window.clearInterval(timer);
  }, [replaying]);

  const filteredPon = useMemo(
    () => (onlyWeakPon ? gponPorts.filter((p) => p.rxWorstDbm <= -25) : gponPorts),
    [gponPorts, onlyWeakPon]
  );

  const filteredSessions = useMemo(() => {
    const q = sessionSearch.trim().toLowerCase();
    if (!q) return pppoeSessions;
    return pppoeSessions.filter(
      (s) =>
        s.username.toLowerCase().includes(q) ||
        s.ipAddress.toLowerCase().includes(q) ||
        s.routerName.toLowerCase().includes(q)
    );
  }, [pppoeSessions, sessionSearch]);

  const weakPonCount = useMemo(
    () => gponPorts.filter((p) => p.rxWorstDbm <= -25).length,
    [gponPorts]
  );

  const filteredTxns = useMemo(
    () =>
      gatewayFilter === 'all'
        ? paymentTxns
        : paymentTxns.filter((t) => t.gateway === gatewayFilter),
    [paymentTxns, gatewayFilter]
  );

  const paymentStats = useMemo(() => {
    let matchedNpr = 0;
    let mismatchCount = 0;
    let unclaimedCount = 0;
    paymentTxns.forEach((t) => {
      if (t.status === 'matched' || t.status === 'verified') matchedNpr += t.amountNpr;
      else if (t.status === 'mismatch') mismatchCount += 1;
      else if (t.status === 'unclaimed') unclaimedCount += 1;
    });
    return { matchedNpr, mismatchCount, unclaimedCount };
  }, [paymentTxns]);

  const handleCreateRoutine = (e: React.FormEvent) => {
    e.preventDefault();
    if (!rtnName.trim()) return;
    const deptByChief: Record<ChiefId, DepartmentId> = {
      ceo: 'legal_compliance',
      cto: 'network_noc',
      coo: 'field_support',
      cmo: 'sales_cms',
      cfo: 'finance_erp',
    };
    const next: ScheduledRoutine = {
      id: `rtn-${Date.now()}`,
      name: rtnName.trim(),
      schedule: rtnSchedule.trim() || 'Daily · 09:00 NPT',
      chiefId: rtnChief,
      agentId: rtnAgent.trim().toUpperCase() || 'AG-01',
      departmentId: deptByChief[rtnChief],
      description: rtnDesc.trim() || 'Automated scheduled check dispatched via Jarvis Core.',
      enabled: true,
      requiresApproval: rtnApproval,
      lastRunAt: 'Never',
      lastStatus: 'idle',
    };
    onAddRoutine(next);
    setAddingRoutine(false);
    setRtnName('');
    setRtnDesc('');
    setNotice(`Scheduled routine "${next.name}" added.`);
  };

  const proofJobs = useMemo(
    () =>
      fieldJobs.filter(
        (j) => j.beforePhotoUrl || j.afterPhotoUrl || j.customerSignatureUrl || j.completionNote
      ),
    [fieldJobs]
  );

  return (
    <div className="pointer-events-auto fixed inset-0 top-[56px] z-20 overflow-y-auto bg-[#050A14]/96 px-4 pb-28 pt-5 sm:px-6">
      <div className="mx-auto max-w-6xl space-y-5">
        {/* Header & Sub-Tabs */}
        <div className="flex flex-col gap-3 border-b border-slate-400/15 pb-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="font-display text-2xl font-bold tracking-tight text-slate-50">
              Operations Hub
            </h1>
            <p className="mt-1 text-xs text-slate-400">
              Optical power monitoring, MikroTik sessions, BGP peers, live field trails, Nepal payment gateways, and autonomous routines.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1 rounded-lg border border-slate-400/15 bg-[#080f1d] p-1">
            {(
              [
                ['noc', 'NOC & Optical'],
                ['field', 'Field Map & Proof'],
                ['payments', 'Billing & Gateways'],
                ['routines', 'Routines'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setSubTab(id)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                  subTab === id
                    ? 'bg-cyan-500/20 text-cyan-200'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {notice && (
          <div className="flex items-center justify-between gap-3 rounded-lg border border-cyan-400/35 bg-cyan-950/35 px-4 py-2.5 text-xs text-cyan-100">
            <span>{notice}</span>
            <button
              type="button"
              onClick={() => setNotice(null)}
              className="text-cyan-300 hover:text-white"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* TAB 1: NOC, GPON Optical, MikroTik, BGP, TR-069 */}
        {subTab === 'noc' && (
          <div className="space-y-6">
            {/* #01 GPON Optical Power Heatmap */}
            <section className="rounded-xl border border-slate-400/15 bg-[#080f1d] p-4 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-sm font-semibold text-slate-100">
                    GPON Optical Power Heatmap (RX / TX dBm)
                  </h2>
                  <p className="text-[11px] text-slate-400">
                    Ports below -25.0 dBm flagged for preventive splicing before customer LOS calls.{' '}
                    <span className="tabular-nums text-amber-300">
                      {weakPonCount} weak port{weakPonCount === 1 ? '' : 's'}
                    </span>
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setOnlyWeakPon((v) => !v)}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-medium ${
                      onlyWeakPon
                        ? 'border-amber-400/50 bg-amber-500/15 text-amber-200'
                        : 'border-slate-400/20 text-slate-300 hover:text-white'
                    }`}
                  >
                    {onlyWeakPon ? 'Showing Weak Only' : 'Filter Weak (< -25 dBm)'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onRefreshGpon();
                      setNotice('Refreshed optical RX/TX power telemetry across all OLTs.');
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-400/20 px-3 py-1.5 text-xs text-slate-200 hover:border-cyan-400/40"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    Poll OLTs
                  </button>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {filteredPon.map((port) => {
                  const severe = port.rxWorstDbm <= -27.5;
                  const weak = port.rxWorstDbm <= -25;
                  return (
                    <div
                      key={port.id}
                      className={`rounded-lg border p-3 space-y-2 ${
                        severe
                          ? 'border-red-500/45 bg-red-950/20'
                          : weak
                            ? 'border-amber-400/40 bg-amber-950/15'
                            : 'border-slate-400/15 bg-slate-950/60'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="font-mono text-xs font-semibold text-slate-100">
                            {port.oltName} · {port.slotPort}
                          </div>
                          <div className="text-[11px] text-slate-400">{port.zone}</div>
                        </div>
                        <span
                          className={`text-[11px] font-medium tabular-nums ${
                            severe ? 'text-red-300' : weak ? 'text-amber-300' : 'text-emerald-300'
                          }`}
                        >
                          {port.rxWorstDbm.toFixed(1)} dBm
                        </span>
                      </div>
                      <div className="grid grid-cols-3 gap-1 font-mono text-[11px] tabular-nums text-slate-300">
                        <div>
                          <div className="text-[10px] text-slate-500">AVG RX</div>
                          {port.rxAvgDbm.toFixed(1)}
                        </div>
                        <div>
                          <div className="text-[10px] text-slate-500">TX</div>
                          +{port.txDbm.toFixed(1)}
                        </div>
                        <div>
                          <div className="text-[10px] text-slate-500">LOS</div>
                          <span className={port.losCount > 0 ? 'text-amber-300' : 'text-slate-300'}>
                            {port.losCount}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center justify-between pt-1 text-[11px] text-slate-400">
                        <span className="tabular-nums">
                          {port.subscribers} ONUs · {port.tempC}°C
                        </span>
                        {weak && (
                          <button
                            type="button"
                            onClick={() => {
                              onQueueApproval({
                                title: `Inspect weak optical port ${port.oltName} ${port.slotPort}`,
                                agentId: 'AG-04',
                                chiefId: 'cto',
                                tool: 'olt',
                                riskLevel: 'medium',
                                description: `Worst RX reached ${port.rxWorstDbm.toFixed(1)} dBm in ${port.zone} (${port.losCount} LOS ONUs). Dispatch field splice check.`,
                                impact: 'Prevents cascade outage affecting active PON subscribers.',
                                actionType: 'dispatch_crew',
                                zoneId: 'field_support',
                              });
                              setNotice(`Queued field inspection approval for ${port.oltName} ${port.slotPort}.`);
                            }}
                            className="text-amber-300 hover:text-amber-200 font-medium"
                          >
                            Queue Dispatch
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* #03 MikroTik PPPoE Live Session Inspector */}
            <section className="rounded-xl border border-slate-400/15 bg-[#080f1d] p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <Router className="h-4 w-4 text-cyan-300" />
                  <h2 className="font-display text-sm font-semibold text-slate-100">
                    MikroTik PPPoE Live Session Inspector
                  </h2>
                </div>
                <input
                  type="search"
                  value={sessionSearch}
                  onChange={(e) => setSessionSearch(e.target.value)}
                  placeholder="Search user, IP, or BNG…"
                  className="h-9 w-full sm:w-64 rounded-lg border border-slate-400/20 bg-slate-950 px-3 text-xs text-slate-100"
                />
              </div>

              <div className="overflow-x-auto">
                <table className="w-full min-w-[680px] text-left text-xs">
                  <thead className="border-b border-slate-400/15 text-[11px] uppercase tracking-wider text-slate-400">
                    <tr>
                      <th className="py-2 pr-3 font-medium">User / Profile</th>
                      <th className="py-2 pr-3 font-medium">BNG / Pool</th>
                      <th className="py-2 pr-3 font-medium">IP Address</th>
                      <th className="py-2 pr-3 font-medium">Uptime</th>
                      <th className="py-2 pr-3 font-medium text-right">RX / TX Mbps</th>
                      <th className="py-2 pr-3 font-medium">Status</th>
                      <th className="py-2 font-medium text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-400/10">
                    {filteredSessions.map((s) => (
                      <tr key={s.id} className="hover:bg-slate-900/40">
                        <td className="py-2.5 pr-3">
                          <div className="font-mono font-medium text-slate-100">{s.username}</div>
                          <div className="text-[11px] text-slate-400">{s.profile}</div>
                        </td>
                        <td className="py-2.5 pr-3 text-slate-300">
                          <div>{s.routerName}</div>
                          <div className="text-[11px] text-slate-500">{s.pool}</div>
                        </td>
                        <td className="py-2.5 pr-3 font-mono tabular-nums text-slate-200">
                          {s.ipAddress}
                        </td>
                        <td className="py-2.5 pr-3 font-mono tabular-nums text-slate-300">
                          {s.uptime}
                        </td>
                        <td className="py-2.5 pr-3 text-right font-mono tabular-nums text-cyan-200">
                          {s.rxMbps.toFixed(1)} / {s.txMbps.toFixed(1)}
                        </td>
                        <td className="py-2.5 pr-3 capitalize">
                          <span
                            className={
                              s.status === 'active'
                                ? 'text-emerald-300'
                                : s.status === 'throttled'
                                  ? 'text-amber-300'
                                  : 'text-red-300'
                            }
                          >
                            {s.status}
                          </span>
                        </td>
                        <td className="py-2.5 text-right">
                          {s.status !== 'disconnected' ? (
                            <button
                              type="button"
                              onClick={() => {
                                onQueueApproval({
                                  title: `Disconnect PPPoE session ${s.username}`,
                                  agentId: 'AG-09',
                                  chiefId: 'cto',
                                  tool: 'radius',
                                  riskLevel: 'medium',
                                  description: `Terminate active MikroTik session on ${s.routerName} (${s.ipAddress}) to clear stale routing state.`,
                                  impact: 'Customer reconnects automatically within 15–30 seconds.',
                                  actionType: 'disconnect_pppoe',
                                  zoneId: 'network_noc',
                                  payload: { sessionId: s.id, username: s.username },
                                });
                                setNotice(`Queued HITL approval to disconnect ${s.username}.`);
                              }}
                              className="rounded border border-amber-400/35 px-2.5 py-1 text-[11px] font-medium text-amber-200 hover:bg-amber-500/15"
                            >
                              Queue Kick
                            </button>
                          ) : (
                            <span className="text-[11px] text-slate-500">Cleared</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            {/* #04 BGP Peers & #23 TR-069 Side-by-Side */}
            <div className="grid gap-4 lg:grid-cols-2">
              <section className="rounded-xl border border-slate-400/15 bg-[#080f1d] p-4 space-y-3">
                <div className="flex items-center gap-2">
                  <Activity className="h-4 w-4 text-cyan-300" />
                  <h2 className="font-display text-sm font-semibold text-slate-100">
                    BGP Peer & Upstream IX Health
                  </h2>
                </div>
                <div className="space-y-2">
                  {bgpPeers.map((peer) => (
                    <div
                      key={peer.id}
                      className="flex items-center justify-between gap-3 rounded-lg border border-slate-400/15 bg-slate-950/60 px-3 py-2.5 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="font-medium text-slate-100 truncate">
                          {peer.peerName}{' '}
                          <span className="font-mono text-[11px] text-slate-400">{peer.asn}</span>
                        </div>
                        <div className="text-[11px] text-slate-400">
                          {peer.routerName} · {peer.prefixesReceived.toLocaleString()} prefixes · Up{' '}
                          {peer.uptime}
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <div
                          className={`text-[11px] font-medium capitalize ${
                            peer.state === 'established'
                              ? 'text-emerald-300'
                              : peer.state === 'degraded'
                                ? 'text-amber-300'
                                : 'text-red-300'
                          }`}
                        >
                          {peer.state}
                        </div>
                        <div className="font-mono text-[11px] tabular-nums text-slate-400">
                          {peer.latencyMs}ms · {peer.packetLossPct}% loss
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              <section className="rounded-xl border border-slate-400/15 bg-[#080f1d] p-4 space-y-3">
                <div className="flex items-center gap-2">
                  <Wifi className="h-4 w-4 text-cyan-300" />
                  <h2 className="font-display text-sm font-semibold text-slate-100">
                    TR-069 / ACS Customer Router Diagnostics
                  </h2>
                </div>
                <div className="space-y-2">
                  {tr069Devices.map((dev) => (
                    <div
                      key={dev.id}
                      className="rounded-lg border border-slate-400/15 bg-slate-950/60 px-3 py-2.5 text-xs space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <span className="font-medium text-slate-100">{dev.customerName}</span>{' '}
                          <span className="font-mono text-[11px] text-slate-400">
                            {dev.accountCode} · {dev.model}
                          </span>
                        </div>
                        <span
                          className={`text-[11px] font-medium shrink-0 ${
                            dev.online ? 'text-emerald-300' : 'text-red-300'
                          }`}
                        >
                          {dev.online ? `${dev.rxDbm.toFixed(1)} dBm` : 'LOS Offline'}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
                        <span>
                          {dev.connectedDevices} devices · {dev.wifiChannel} · {dev.lastDiagnostic}
                        </span>
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              onRunTr069Diag(dev.id);
                              setNotice(`Ran live TR-069 diagnostic poll on ${dev.serial}.`);
                            }}
                            className="text-cyan-300 hover:text-cyan-200 font-medium"
                          >
                            Diagnose
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              onQueueApproval({
                                title: `Remote TR-069 reboot for ${dev.customerName}`,
                                agentId: 'AG-32',
                                chiefId: 'coo',
                                tool: 'tr069',
                                riskLevel: 'medium',
                                description: `Issue remote ACS reboot to ONU ${dev.serial} (${dev.accountCode}).`,
                                impact: 'Customer Wi-Fi drops for ~60 seconds during reboot.',
                                actionType: 'tr069_reboot',
                                zoneId: 'field_support',
                                payload: { deviceId: dev.id, serial: dev.serial },
                              });
                              setNotice(`Queued HITL reboot approval for ${dev.serial}.`);
                            }}
                            className="text-amber-300 hover:text-amber-200 font-medium"
                          >
                            Reboot ONU
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          </div>
        )}

        {/* TAB 2: Live Technician Map with Trail Replay (#12) & Proof Viewer (#13/#14) */}
        {subTab === 'field' && (
          <div className="space-y-5">
            <section className="rounded-xl border border-slate-400/15 bg-[#080f1d] p-4 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-sm font-semibold text-slate-100">
                    Kathmandu Valley Live Crew Map & Trail Replay
                  </h2>
                  <p className="text-[11px] text-slate-400">
                    Real lat/lng check-ins from shareable technician links, synced live over SSE.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={selectedStaffId}
                    onChange={(e) => setSelectedStaffId(e.target.value)}
                    className="h-9 rounded-lg border border-slate-400/20 bg-slate-950 px-2.5 text-xs text-slate-100"
                  >
                    <option value="all">All Field Crews ({fieldStaff.length})</option>
                    {fieldStaff.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.unitCode} · {m.name}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => {
                      if (replayPct >= 100) setReplayPct(10);
                      setReplaying((r) => !r);
                    }}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-cyan-500 px-3 text-xs font-semibold text-slate-950 hover:bg-cyan-400"
                  >
                    {replaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                    {replaying ? 'Pause' : 'Replay Trail'}
                  </button>
                </div>
              </div>

              {/* Vector Coordinate Map */}
              <div className="overflow-hidden rounded-xl border border-slate-400/15 bg-[#040914]">
                <svg viewBox={`0 0 ${MAP_W} ${MAP_H}`} className="h-[300px] w-full">
                  <defs>
                    <pattern id="ncGrid" width="40" height="40" patternUnits="userSpaceOnUse">
                      <path
                        d="M 40 0 L 0 0 0 40"
                        fill="none"
                        stroke="rgba(148,163,184,0.08)"
                        strokeWidth="1"
                      />
                    </pattern>
                  </defs>
                  <rect width={MAP_W} height={MAP_H} fill="url(#ncGrid)" />

                  {/* Subtle Ring Road reference loop */}
                  <ellipse
                    cx={projectLatLng(27.684, 85.329).x}
                    cy={projectLatLng(27.684, 85.329).y}
                    rx="115"
                    ry="92"
                    fill="none"
                    stroke="rgba(34,211,238,0.14)"
                    strokeDasharray="6 5"
                    strokeWidth="1.5"
                  />

                  {/* Landmarks */}
                  {VALLEY_LANDMARKS.map((lm) => {
                    const pt = projectLatLng(lm.lat, lm.lng);
                    return (
                      <g key={lm.label}>
                        <circle cx={pt.x} cy={pt.y} r="2.2" fill="rgba(148,163,184,0.45)" />
                        <text
                          x={pt.x + 6}
                          y={pt.y + 3}
                          fontSize="9"
                          fill="rgba(148,163,184,0.58)"
                          fontFamily="sans-serif"
                        >
                          {lm.label}
                        </text>
                      </g>
                    );
                  })}

                  {/* Technician Trails & Active Replay Pins */}
                  {fieldStaff
                    .filter((m) => selectedStaffId === 'all' || m.id === selectedStaffId)
                    .map((member, idx) => {
                      const stroke = CREW_STROKES[idx % CREW_STROKES.length];
                      const fullTrail =
                        member.trail && member.trail.length > 0
                          ? member.trail
                          : member.lastLat !== null && member.lastLng !== null
                            ? [
                                {
                                  lat: member.lastLat,
                                  lng: member.lastLng,
                                  landmark: member.lastLandmark,
                                  status: member.status,
                                  timestamp: member.lastCheckInAt ?? '',
                                },
                              ]
                            : [];
                      if (fullTrail.length === 0) return null;

                      const visibleCount = Math.max(
                        1,
                        Math.ceil((replayPct / 100) * fullTrail.length)
                      );
                      const visibleTrail = fullTrail.slice(0, visibleCount);
                      const pts = visibleTrail.map((t) => projectLatLng(t.lat, t.lng));
                      const polyline = pts.map((p) => `${p.x},${p.y}`).join(' ');
                      const head = pts[pts.length - 1];
                      const headInfo = visibleTrail[visibleTrail.length - 1];

                      return (
                        <g key={member.id}>
                          {pts.length > 1 && (
                            <polyline
                              points={polyline}
                              fill="none"
                              stroke={stroke}
                              strokeWidth="2.4"
                              strokeOpacity="0.7"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                          )}
                          {pts.slice(0, -1).map((p, pIdx) => (
                            <circle key={pIdx} cx={p.x} cy={p.y} r="3" fill={stroke} fillOpacity="0.45" />
                          ))}
                          <circle cx={head.x} cy={head.y} r="7" fill={stroke} fillOpacity="0.22" />
                          <circle cx={head.x} cy={head.y} r="4" fill={stroke} />
                          <text
                            x={head.x + 10}
                            y={head.y - 4}
                            fontSize="10"
                            fontWeight="600"
                            fill="#f8fafc"
                            fontFamily="sans-serif"
                          >
                            {member.unitCode}
                          </text>
                          <text
                            x={head.x + 10}
                            y={head.y + 8}
                            fontSize="8.5"
                            fill={stroke}
                            fontFamily="sans-serif"
                          >
                            {headInfo.landmark.slice(0, 22)}
                          </text>
                        </g>
                      );
                    })}
                </svg>
              </div>

              {/* Scrubber */}
              <div className="flex items-center gap-3">
                <Clock className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                <input
                  type="range"
                  min={10}
                  max={100}
                  step={5}
                  value={replayPct}
                  onChange={(e) => {
                    setReplaying(false);
                    setReplayPct(Number(e.target.value));
                  }}
                  className="w-full accent-cyan-400"
                />
                <span className="w-16 text-right font-mono text-xs tabular-nums text-cyan-200">
                  {replayPct}%
                </span>
              </div>
            </section>

            {/* #13 Before/After Splice Photos & #14 Customer Digital Signatures */}
            <section className="rounded-xl border border-slate-400/15 bg-[#080f1d] p-4 space-y-3">
              <div className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-cyan-300" />
                <h2 className="font-display text-sm font-semibold text-slate-100">
                  Job Completion Proof & Customer Signatures
                </h2>
              </div>
              {proofJobs.length === 0 ? (
                <p className="text-xs text-slate-400">
                  No completion notes, splice photos, or customer signatures uploaded yet. Share a technician mobile link from Settings to collect proof live.
                </p>
              ) : (
                <div className="grid gap-3 md:grid-cols-2">
                  {proofJobs.map((job) => {
                    const crew = fieldStaff.find((m) => m.id === job.staffId);
                    return (
                      <div
                        key={job.id}
                        className="rounded-lg border border-slate-400/15 bg-slate-950/60 p-3.5 space-y-2.5"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="text-xs font-semibold text-slate-100">{job.title}</div>
                            <div className="text-[11px] text-slate-400">
                              {crew ? `${crew.unitCode} · ${crew.name}` : job.staffId} · {job.location}
                            </div>
                          </div>
                          <span className="text-[11px] font-medium capitalize text-emerald-300">
                            {job.status.replace('_', ' ')}
                          </span>
                        </div>
                        {job.completionNote && (
                          <p className="text-xs text-slate-300">{job.completionNote}</p>
                        )}
                        <div className="flex flex-wrap gap-2 text-[11px] font-mono tabular-nums text-slate-400">
                          <span>Fiber: {job.fiberUsedM}m</span>
                          <span>ONUs: {job.onusUsed}</span>
                          <span>Splitters: {job.splittersUsed}</span>
                        </div>
                        {(job.beforePhotoUrl || job.afterPhotoUrl) && (
                          <div className="grid grid-cols-2 gap-2 pt-1">
                            {job.beforePhotoUrl && (
                              <figure className="space-y-1">
                                <img
                                  src={job.beforePhotoUrl}
                                  alt="Before repair"
                                  className="h-24 w-full rounded border border-slate-400/15 object-cover"
                                />
                                <figcaption className="text-[10px] text-slate-400">Before</figcaption>
                              </figure>
                            )}
                            {job.afterPhotoUrl && (
                              <figure className="space-y-1">
                                <img
                                  src={job.afterPhotoUrl}
                                  alt="After repair"
                                  className="h-24 w-full rounded border border-slate-400/15 object-cover"
                                />
                                <figcaption className="text-[10px] text-slate-400">After</figcaption>
                              </figure>
                            )}
                          </div>
                        )}
                        {job.customerSignatureUrl && (
                          <div className="rounded border border-slate-400/15 bg-[#050a14] p-2">
                            <img
                              src={job.customerSignatureUrl}
                              alt="Customer signature"
                              className="h-12 w-auto"
                            />
                            <div className="mt-1 text-[10px] text-emerald-300">
                              Signed by {job.signedByName || 'Customer'}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </div>
        )}

        {/* TAB 3: Nepal Payment Gateways Reconciliation (#34) & Renewal Cadence (#38) */}
        {subTab === 'payments' && (
          <div className="space-y-5">
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="rounded-xl border border-slate-400/15 bg-[#080f1d] p-4">
                <div className="text-[11px] uppercase tracking-wider text-slate-400">
                  Matched & Verified Today
                </div>
                <div className="mt-1 font-mono text-xl font-bold tabular-nums text-emerald-300">
                  NPR {paymentStats.matchedNpr.toLocaleString()}
                </div>
              </div>
              <div className="rounded-xl border border-slate-400/15 bg-[#080f1d] p-4">
                <div className="text-[11px] uppercase tracking-wider text-slate-400">
                  Amount Mismatches
                </div>
                <div className="mt-1 font-mono text-xl font-bold tabular-nums text-amber-300">
                  {paymentStats.mismatchCount}
                </div>
              </div>
              <div className="rounded-xl border border-slate-400/15 bg-[#080f1d] p-4">
                <div className="text-[11px] uppercase tracking-wider text-slate-400">
                  Unclaimed QR Receipts
                </div>
                <div className="mt-1 font-mono text-xl font-bold tabular-nums text-red-300">
                  {paymentStats.unclaimedCount}
                </div>
              </div>
            </div>

            {/* #34 Gateway Reconciliation */}
            <section className="rounded-xl border border-slate-400/15 bg-[#080f1d] p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-1.5">
                  {(['all', 'esewa', 'khalti', 'connectips', 'fonepay'] as const).map((gw) => (
                    <button
                      key={gw}
                      type="button"
                      onClick={() => setGatewayFilter(gw)}
                      className={`rounded-md border px-2.5 py-1 text-xs font-medium ${
                        gatewayFilter === gw
                          ? 'border-cyan-400/50 bg-cyan-500/15 text-cyan-200'
                          : 'border-slate-400/15 text-slate-300 hover:text-white'
                      }`}
                    >
                      {gw === 'all' ? 'All Gateways' : GATEWAY_LABEL[gw]}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onSimulatePaymentWebhook();
                    setNotice('Simulated incoming Nepal payment gateway callback.');
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-400/40 bg-cyan-500/10 px-3 py-1.5 text-xs font-medium text-cyan-200 hover:bg-cyan-500/20"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Simulate Webhook
                </button>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full min-w-[680px] text-left text-xs">
                  <thead className="border-b border-slate-400/15 text-[11px] uppercase tracking-wider text-slate-400">
                    <tr>
                      <th className="py-2 pr-3 font-medium">Gateway / Ref</th>
                      <th className="py-2 pr-3 font-medium">Subscriber</th>
                      <th className="py-2 pr-3 font-medium text-right">Paid / Expected</th>
                      <th className="py-2 pr-3 font-medium">Status</th>
                      <th className="py-2 pr-3 font-medium">Note</th>
                      <th className="py-2 font-medium text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-400/10">
                    {filteredTxns.map((txn) => (
                      <tr key={txn.id} className="hover:bg-slate-900/40">
                        <td className="py-2.5 pr-3">
                          <div className="font-medium text-slate-100">
                            {GATEWAY_LABEL[txn.gateway]}
                          </div>
                          <div className="font-mono text-[11px] text-slate-400">{txn.refCode}</div>
                        </td>
                        <td className="py-2.5 pr-3">
                          <div className="text-slate-200">{txn.customerName}</div>
                          <div className="font-mono text-[11px] text-slate-400">
                            {txn.accountCode} · {txn.timestamp}
                          </div>
                        </td>
                        <td className="py-2.5 pr-3 text-right font-mono tabular-nums text-slate-100">
                          NPR {txn.amountNpr.toLocaleString()}
                          {txn.expectedNpr > 0 && txn.expectedNpr !== txn.amountNpr && (
                            <div className="text-[10px] text-amber-300">
                              exp. {txn.expectedNpr.toLocaleString()}
                            </div>
                          )}
                        </td>
                        <td className="py-2.5 pr-3 capitalize">
                          <span
                            className={
                              txn.status === 'matched' || txn.status === 'verified'
                                ? 'text-emerald-300'
                                : txn.status === 'mismatch'
                                  ? 'text-amber-300'
                                  : 'text-red-300'
                            }
                          >
                            {txn.status}
                          </span>
                        </td>
                        <td className="py-2.5 pr-3 text-[11px] text-slate-400 max-w-[220px]">
                          {txn.note}
                        </td>
                        <td className="py-2.5 text-right">
                          {txn.status !== 'verified' && txn.status !== 'matched' ? (
                            <button
                              type="button"
                              onClick={() => {
                                onVerifyPayment(txn.id);
                                onLogActivity([
                                  {
                                    agentId: 'finance',
                                    agentName: 'CFO · Gateway Reconciler',
                                    summary: `Manually verified ${GATEWAY_LABEL[txn.gateway]} ${txn.refCode}`,
                                    detail: `NPR ${txn.amountNpr.toLocaleString()} matched for ${txn.customerName}.`,
                                    severity: 'resolved',
                                    zoneId: 'finance_erp',
                                  },
                                ]);
                                setNotice(`Verified receipt ${txn.refCode}.`);
                              }}
                              className="inline-flex items-center gap-1 rounded border border-emerald-400/40 px-2.5 py-1 text-[11px] font-medium text-emerald-200 hover:bg-emerald-500/15"
                            >
                              <CheckCircle2 className="h-3 w-3" />
                              Verify
                            </button>
                          ) : (
                            <span className="text-[11px] text-emerald-300/80">Settled</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            {/* #38 Multi-Channel Renewal Reminder Cadence */}
            <section className="rounded-xl border border-slate-400/15 bg-[#080f1d] p-4 space-y-3">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-cyan-300" />
                <h2 className="font-display text-sm font-semibold text-slate-100">
                  Multi-Channel Renewal Reminder Cadence
                </h2>
              </div>
              <div className="grid gap-3 md:grid-cols-2">
                {renewalRules.map((rule) => (
                  <div
                    key={rule.id}
                    className="rounded-lg border border-slate-400/15 bg-slate-950/60 p-3.5 space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-semibold text-cyan-200">
                          {rule.offsetLabel === 'due' ? 'Due Day' : `Expiry ${rule.offsetLabel}`}
                        </span>
                        <span className="text-[11px] text-slate-400">
                          {CHANNEL_LABEL[rule.channel]} ·{' '}
                          <span className="tabular-nums">{rule.targetCount}</span> due
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => onUpdateRenewalRule(rule.id, { enabled: !rule.enabled })}
                        className={`rounded border px-2.5 py-0.5 text-[11px] font-medium ${
                          rule.enabled
                            ? 'border-emerald-400/45 bg-emerald-500/15 text-emerald-200'
                            : 'border-slate-400/20 text-slate-400'
                        }`}
                      >
                        {rule.enabled ? 'Enabled' : 'Paused'}
                      </button>
                    </div>
                    <textarea
                      rows={2}
                      value={rule.template}
                      onChange={(e) => onUpdateRenewalRule(rule.id, { template: e.target.value })}
                      className="w-full rounded-lg border border-slate-400/15 bg-[#050a14] px-2.5 py-1.5 text-xs text-slate-200"
                    />
                    <div className="flex items-center justify-between text-[11px] text-slate-400">
                      <span>Last sent: {rule.lastSentAt}</span>
                      <button
                        type="button"
                        onClick={() => {
                          onQueueApproval({
                            title: `Send ${CHANNEL_LABEL[rule.channel]} renewal batch (${rule.offsetLabel})`,
                            agentId: 'AG-75',
                            chiefId: 'cfo',
                            tool: 'billing',
                            riskLevel: 'medium',
                            description: `Broadcast reminder template to ${rule.targetCount} subscribers via ${CHANNEL_LABEL[rule.channel]}.`,
                            impact: 'Improves on-time renewals and reduces grace-period disconnects.',
                            actionType: 'send_renewal_batch',
                            zoneId: 'finance_erp',
                            payload: { ruleId: rule.id, targetCount: rule.targetCount },
                          });
                          setNotice(`Queued renewal batch (${rule.offsetLabel}) in Approvals Inbox.`);
                        }}
                        className="font-medium text-amber-300 hover:text-amber-200"
                      >
                        Queue Broadcast
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>
        )}

        {/* TAB 4: Scheduled Autonomous Agent Routines (#91) */}
        {subTab === 'routines' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-sm font-semibold text-slate-100">
                  Scheduled Autonomous Agent Routines
                </h2>
                <p className="text-[11px] text-slate-400">
                  Recurring jobs executed by C-suite chiefs and sub-agents under HITL guardrails.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAddingRoutine((v) => !v)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-500 px-3.5 py-2 text-xs font-semibold text-slate-950 hover:bg-cyan-400"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Routine
              </button>
            </div>

            {addingRoutine && (
              <form
                onSubmit={handleCreateRoutine}
                className="grid gap-3 rounded-xl border border-cyan-400/30 bg-[#080f1d] p-4 sm:grid-cols-2"
              >
                <input
                  type="text"
                  required
                  value={rtnName}
                  onChange={(e) => setRtnName(e.target.value)}
                  placeholder="Routine name (e.g. Nightly BGP Leak Check)"
                  className="h-10 rounded-lg border border-slate-400/20 bg-slate-950 px-3 text-xs text-slate-100"
                />
                <input
                  type="text"
                  value={rtnSchedule}
                  onChange={(e) => setRtnSchedule(e.target.value)}
                  placeholder="Schedule (e.g. Daily · 06:00 NPT)"
                  className="h-10 rounded-lg border border-slate-400/20 bg-slate-950 px-3 text-xs text-slate-100"
                />
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={rtnChief}
                    onChange={(e) => setRtnChief(e.target.value as ChiefId)}
                    className="h-10 rounded-lg border border-slate-400/20 bg-slate-950 px-2.5 text-xs text-slate-100"
                  >
                    <option value="ceo">CEO</option>
                    <option value="cto">CTO</option>
                    <option value="coo">COO</option>
                    <option value="cmo">CMO</option>
                    <option value="cfo">CFO</option>
                  </select>
                  <input
                    type="text"
                    value={rtnAgent}
                    onChange={(e) => setRtnAgent(e.target.value)}
                    placeholder="AG-08"
                    className="h-10 rounded-lg border border-slate-400/20 bg-slate-950 px-3 font-mono text-xs text-slate-100"
                  />
                </div>
                <label className="flex items-center gap-2 text-xs text-slate-300">
                  <input
                    type="checkbox"
                    checked={rtnApproval}
                    onChange={(e) => setRtnApproval(e.target.checked)}
                    className="accent-cyan-400"
                  />
                  Require HITL Approval before mutating actions
                </label>
                <input
                  type="text"
                  value={rtnDesc}
                  onChange={(e) => setRtnDesc(e.target.value)}
                  placeholder="Short description of what the agent checks or drafts…"
                  className="sm:col-span-2 h-10 rounded-lg border border-slate-400/20 bg-slate-950 px-3 text-xs text-slate-100"
                />
                <div className="sm:col-span-2 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setAddingRoutine(false)}
                    className="rounded-lg border border-slate-400/20 px-3 py-1.5 text-xs text-slate-300"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="rounded-lg bg-cyan-500 px-4 py-1.5 text-xs font-semibold text-slate-950"
                  >
                    Save Routine
                  </button>
                </div>
              </form>
            )}

            <div className="grid gap-3 md:grid-cols-2">
              {scheduledRoutines.map((rtn) => (
                <div
                  key={rtn.id}
                  className="rounded-xl border border-slate-400/15 bg-[#080f1d] p-4 space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="font-display text-sm font-semibold text-slate-100">
                        {rtn.name}
                      </div>
                      <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[11px] text-slate-400">
                        <span className="font-mono">{rtn.schedule}</span>
                        <span className={`font-semibold uppercase ${CHIEF_COLORS[rtn.chiefId]}`}>
                          {rtn.chiefId} · {rtn.agentId}
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onUpdateRoutine(rtn.id, { enabled: !rtn.enabled })}
                      className={`rounded border px-2.5 py-0.5 text-[11px] font-medium shrink-0 ${
                        rtn.enabled
                          ? 'border-emerald-400/45 bg-emerald-500/15 text-emerald-200'
                          : 'border-slate-400/20 text-slate-400'
                      }`}
                    >
                      {rtn.enabled ? 'Active' : 'Paused'}
                    </button>
                  </div>

                  <p className="text-xs text-slate-300">{rtn.description}</p>

                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-400/10 pt-2.5 text-[11px]">
                    <span className="text-slate-400">
                      Last run: {rtn.lastRunAt} ·{' '}
                      <span
                        className={
                          rtn.lastStatus === 'ok'
                            ? 'text-emerald-300'
                            : rtn.lastStatus === 'queued_approval'
                              ? 'text-amber-300'
                              : 'text-slate-400'
                        }
                      >
                        {rtn.lastStatus === 'queued_approval'
                          ? 'Queued for approval'
                          : rtn.lastStatus === 'ok'
                            ? 'Completed'
                            : 'Idle'}
                      </span>
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        onRunRoutine(rtn);
                        setNotice(
                          rtn.requiresApproval
                            ? `Routine "${rtn.name}" ran and queued an item in Approvals Inbox.`
                            : `Routine "${rtn.name}" completed and logged to Activity Feed.`
                        );
                      }}
                      className="inline-flex items-center gap-1 rounded-md border border-cyan-400/40 bg-cyan-500/10 px-2.5 py-1 font-medium text-cyan-200 hover:bg-cyan-500/20"
                    >
                      <Sparkles className="h-3 w-3" />
                      Run Now
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
