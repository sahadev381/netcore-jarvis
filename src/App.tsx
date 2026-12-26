import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import { ApprovalModal } from './components/ApprovalModal';
import { ApprovalsView } from './components/ApprovalsView';
import { BottomDock } from './components/BottomDock';
import { CmsErpView } from './components/CmsErpView';
import { DeptViewport } from './components/DeptViewport';
import { HeyBrainView } from './components/HeyBrainView';
import { OpsView } from './components/OpsView';
import { OrgView } from './components/OrgView';
import { SettingsView } from './components/SettingsView';
import { SideDrawer } from './components/SideDrawer';
import { ToolsView } from './components/ToolsView';
import { VoiceAssistantPanel } from './components/VoiceAssistantPanel';
import { DEPARTMENTS } from './data/businessOsData';
import { INITIAL_DEPARTMENT_RUNTIME } from './data/heyBrainData';
import { INITIAL_ZONES } from './data/ispData';
import {
  INITIAL_BGP_PEERS,
  INITIAL_GPON_PORTS,
  INITIAL_MIKROTIK_SESSIONS,
  INITIAL_TR069_DEVICES,
} from './data/opsData';
import { createSafeDepartmentAccess } from './data/settingsData';
import {
  appendSheetRow,
  createDriveTextFile,
  googleLogout,
  googleSignIn,
  initAuth,
  sendGmailMessage,
  WorkspaceApiError,
} from './services/googleAuth';
import {
  loadBusinessOsState,
  resetBusinessOsStorage,
  saveBusinessOsState,
} from './utils/storage';
import {
  startMicSession,
  synthesizeSpeechUrl,
  transcribeAudioBlob,
  type MicSessionHandle,
} from './services/voiceService';
import type {
  ActiveDrawer,
  ActivityEntry,
  AgentId,
  ApprovalRequest,
  BusinessOsState,
  CmsItem,
  DepartmentId,
  DepartmentRuntimeState,
  BgpPeer,
  FieldJob,
  FieldStaffMember,
  GponPonPort,
  HeyBrainItem,
  InfrastructureConnector,
  IspTelemetry,
  MikrotikSession,
  NetworkZone,
  OrchestratorResponse,
  PaymentGatewayId,
  ScheduledRoutine,
  SubAgent,
  ToolConnector,
  Tr069Device,
  VoiceLanguage,
  VoiceMessage,
  VoicePersona,
  VoicePhase,
  WorkspaceView,
} from './types';

const DEPT_IDS = new Set<string>(DEPARTMENTS.map((d) => d.id));

function isDepartmentId(value: string | null | undefined): value is DepartmentId {
  return Boolean(value && DEPT_IDS.has(value));
}

function nowTime(): string {
  return new Date().toTimeString().slice(0, 8);
}

function makeId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
}

export default function App() {
  // Persistent Business OS state (localStorage only — zero OAuth tokens stored)
  const [os, setOs] = useState<BusinessOsState>(() => loadBusinessOsState());

  useEffect(() => {
    saveBusinessOsState(os);
  }, [os]);

  // Underlying ISP operational telemetry & live 7-department runtime state
  const [zones, setZones] = useState<NetworkZone[]>(INITIAL_ZONES);
  const [deptRuntime, setDeptRuntime] = useState<DepartmentRuntimeState[]>(
    INITIAL_DEPARTMENT_RUNTIME
  );

  // Wave 1 NOC / Optical / MikroTik / BGP / TR-069 runtime state
  const [gponPorts, setGponPorts] = useState<GponPonPort[]>(INITIAL_GPON_PORTS);
  const [pppoeSessions, setPppoeSessions] = useState<MikrotikSession[]>(INITIAL_MIKROTIK_SESSIONS);
  const [bgpPeers] = useState<BgpPeer[]>(INITIAL_BGP_PEERS);
  const [tr069Devices, setTr069Devices] = useState<Tr069Device[]>(INITIAL_TR069_DEVICES);

  // Navigation & spatial state for the 7-department 3D hub
  const [activeView, setActiveView] = useState<WorkspaceView>('command');
  const [activeDrawer, setActiveDrawer] = useState<ActiveDrawer>('none');
  const [selectedDeptId, setSelectedDeptId] = useState<DepartmentId | null>(null);
  const [flyTargetDeptId, setFlyTargetDeptId] = useState<DepartmentId | null>(null);
  const [flyNonce, setFlyNonce] = useState(0);
  const [highlightedDeptIds, setHighlightedDeptIds] = useState<DepartmentId[]>([]);
  const [highlightedSubAgents, setHighlightedSubAgents] = useState<string[]>([]);
  const [highlightedBrainId, setHighlightedBrainId] = useState<string | null>(null);

  // Command bar state
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [command, setCommand] = useState('');
  const [loading, setLoading] = useState(false);
  const [lastReply, setLastReply] = useState<string | null>(null);
  const [lastCitedIds, setLastCitedIds] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);

  // Full two-way Gemini Voice Assistant state
  const [voiceOpen, setVoiceOpen] = useState(false);
  const [voicePhase, setVoicePhase] = useState<VoicePhase>('idle');
  const [handsFree, setHandsFree] = useState(false);
  const [autoSpeak, setAutoSpeak] = useState(true);
  const [voicePersona, setVoicePersona] = useState<VoicePersona>('Charon');
  const [languageHint, setLanguageHint] = useState<VoiceLanguage>('auto');
  const [voiceMessages, setVoiceMessages] = useState<VoiceMessage[]>([]);
  const [voiceError, setVoiceError] = useState<string | null>(null);

  // Imperative audio level pub/sub (drives 3D orb + waveform with zero React re-renders)
  const levelListenersRef = useRef(new Set<(level: number) => void>());
  const emitVoiceLevel = useCallback((level: number) => {
    levelListenersRef.current.forEach((cb) => cb(level));
  }, []);
  const subscribeVoiceLevel = useCallback((cb: (level: number) => void) => {
    levelListenersRef.current.add(cb);
    return () => {
      levelListenersRef.current.delete(cb);
    };
  }, []);

  const micRef = useRef<MicSessionHandle | null>(null);
  const audioElRef = useRef<HTMLAudioElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const audioRafRef = useRef<number>(0);
  const audioUrlRef = useRef<string | null>(null);
  const handsFreeLoopTimerRef = useRef<number | null>(null);
  const voiceOpenRef = useRef(voiceOpen);
  voiceOpenRef.current = voiceOpen;
  const handsFreeRef = useRef(handsFree);
  handsFreeRef.current = handsFree;
  const autoSpeakRef = useRef(autoSpeak);
  autoSpeakRef.current = autoSpeak;
  const voicePersonaRef = useRef(voicePersona);
  voicePersonaRef.current = voicePersona;
  const languageHintRef = useRef(languageHint);
  languageHintRef.current = languageHint;
  const voicePhaseRef = useRef(voicePhase);
  voicePhaseRef.current = voicePhase;
  const startListeningRef = useRef<() => Promise<void>>(async () => undefined);

  // Quick immediate modal for urgent 3D Command alerts
  const [modalApproval, setModalApproval] = useState<ApprovalRequest | null>(null);

  // Google Workspace Auth state (access token held in memory ONLY)
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [wsUser, setWsUser] = useState<User | null>(null);
  const [wsToken, setWsToken] = useState<string | null>(null);
  const [authNotice, setAuthNotice] = useState<string | null>(null);

  // Server-backed Field Staff Live Hub state (synced over SSE)
  const [fieldStaff, setFieldStaff] = useState<FieldStaffMember[]>([]);
  const [fieldJobs, setFieldJobs] = useState<FieldJob[]>([]);
  const [fieldSyncConnected, setFieldSyncConnected] = useState(false);

  useEffect(() => {
    const unsubscribe = initAuth(
      (signedInUser, accessToken) => {
        setWsUser(signedInUser);
        setWsToken(accessToken);
        setIsCheckingAuth(false);
      },
      () => {
        setWsUser(null);
        setWsToken(null);
        setIsCheckingAuth(false);
      }
    );
    return unsubscribe;
  }, []);

  const handleGoogleSignIn = useCallback(async () => {
    setIsSigningIn(true);
    setAuthNotice(null);
    try {
      const result = await googleSignIn();
      if (result) {
        setWsUser(result.user);
        setWsToken(result.accessToken);
      }
    } catch {
      setAuthNotice('Sign-in was cancelled or blocked. Allow pop-ups and try again.');
    } finally {
      setIsSigningIn(false);
    }
  }, []);

  const handleGoogleLogout = useCallback(async () => {
    await googleLogout();
    setWsUser(null);
    setWsToken(null);
    setAuthNotice(null);
  }, []);

  const hasActiveIncident = useMemo(
    () => deptRuntime.some((d) => d.status === 'critical'),
    [deptRuntime]
  );

  const pendingApprovalsCount = useMemo(
    () => os.approvals.filter((a) => a.status === 'pending').length,
    [os.approvals]
  );

  const exposedBrainCount = useMemo(
    () =>
      os.heyBrainItems.filter(
        (i) => i.classification === 'restricted' && i.allowedDepartments.length > 3
      ).length,
    [os.heyBrainItems]
  );

  const telemetry: IspTelemetry = useMemo(() => {
    const totalBandwidthGbps = zones.reduce((acc, z) => acc + z.bandwidthGbps, 0);
    const capacityGbps = zones.reduce((acc, z) => acc + z.capacityGbps, 0);
    const activeUsers = zones.reduce((acc, z) => acc + z.activeSubscribers, 0);
    const totalSubscribers = zones.reduce((acc, z) => acc + z.subscribers, 0);
    const revenueTodayNpr = zones.reduce((acc, z) => acc + z.revenueTodayNpr, 0);
    const openTickets = zones.reduce((acc, z) => acc + z.openTickets, 0);
    const avgPacketLossPct =
      zones.reduce((acc, z) => acc + z.packetLossPct, 0) / Math.max(1, zones.length);
    const onuStockLevel =
      os.erpItems.find((i) => i.sku === 'ONU-DB-6X')?.quantity ?? 318;

    return {
      totalBandwidthGbps,
      capacityGbps,
      activeUsers,
      totalSubscribers,
      revenueTodayNpr,
      revenueForecastNpr: 2840000,
      openTickets,
      avgPacketLossPct,
      churnRiskAccounts: os.billingRecords.filter((b) => b.churnRisk === 'high').length * 57,
      onuStockLevel,
    };
  }, [zones, os.erpItems, os.billingRecords]);

  const selectedDept = useMemo(
    () => DEPARTMENTS.find((d) => d.id === selectedDeptId) ?? null,
    [selectedDeptId]
  );

  const citedBrainItems = useMemo(
    () =>
      lastCitedIds
        .map((id) => os.heyBrainItems.find((item) => item.id === id))
        .filter((item): item is HeyBrainItem => Boolean(item))
        .map((item) => ({ id: item.id, title: item.title })),
    [lastCitedIds, os.heyBrainItems]
  );

  const orbActivity: 'idle' | 'thinking' | 'speaking' | 'alert' =
    loading || voicePhase === 'thinking' || voicePhase === 'transcribing'
      ? 'thinking'
      : voicePhase === 'speaking' || voicePhase === 'listening'
        ? 'speaking'
        : hasActiveIncident
          ? 'alert'
          : 'idle';

  const stopSpeaking = useCallback(() => {
    if (handsFreeLoopTimerRef.current) {
      window.clearTimeout(handsFreeLoopTimerRef.current);
      handsFreeLoopTimerRef.current = null;
    }
    if (audioRafRef.current) {
      cancelAnimationFrame(audioRafRef.current);
      audioRafRef.current = 0;
    }
    if (audioElRef.current) {
      audioElRef.current.onended = null;
      audioElRef.current.onerror = null;
      audioElRef.current.pause();
      audioElRef.current.currentTime = 0;
    }
    if (audioUrlRef.current) {
      URL.revokeObjectURL(audioUrlRef.current);
      audioUrlRef.current = null;
    }
    emitVoiceLevel(0);
    setVoicePhase((prev) => (prev === 'speaking' ? 'idle' : prev));
  }, [emitVoiceLevel]);

  const speakReply = useCallback(
    async (text: string, msgId?: string) => {
      stopSpeaking();
      setVoiceError(null);
      setVoicePhase('speaking');
      try {
        const url = await synthesizeSpeechUrl(
          text,
          voicePersonaRef.current,
          languageHintRef.current
        );
        audioUrlRef.current = url;

        const audio = new Audio(url);
        audioElRef.current = audio;

        // Real RMS output analyser for smooth 3D orb + waveform sync
        try {
          const AudioCtxCtor =
            window.AudioContext ||
            (window as unknown as { webkitAudioContext: typeof AudioContext })
              .webkitAudioContext;
          const ctx = audioCtxRef.current ?? new AudioCtxCtor();
          audioCtxRef.current = ctx;
          if (ctx.state === 'suspended') {
            await ctx.resume().catch(() => undefined);
          }
          const src = ctx.createMediaElementSource(audio);
          const analyser = ctx.createAnalyser();
          analyser.fftSize = 256;
          src.connect(analyser);
          analyser.connect(ctx.destination);
          const buf = new Uint8Array(analyser.fftSize);
          const meter = () => {
            if (!audioElRef.current || audioElRef.current.paused) {
              emitVoiceLevel(0);
              return;
            }
            analyser.getByteTimeDomainData(buf);
            let sum = 0;
            for (let i = 0; i < buf.length; i++) {
              const v = (buf[i] - 128) / 128;
              sum += v * v;
            }
            const rms = Math.sqrt(sum / buf.length);
            emitVoiceLevel(Math.min(1, Math.max(0, (rms - 0.01) * 5.2)));
            audioRafRef.current = requestAnimationFrame(meter);
          };
          audioRafRef.current = requestAnimationFrame(meter);
        } catch {
          // Gentle fallback envelope if Web Audio analyser isn't permitted
          const fallbackMeter = () => {
            if (!audioElRef.current || audioElRef.current.paused) {
              emitVoiceLevel(0);
              return;
            }
            const t = performance.now() * 0.008;
            emitVoiceLevel(0.28 + 0.25 * Math.abs(Math.sin(t)));
            audioRafRef.current = requestAnimationFrame(fallbackMeter);
          };
          audioRafRef.current = requestAnimationFrame(fallbackMeter);
        }

        audio.onended = () => {
          stopSpeaking();
          setVoicePhase('idle');
          if (handsFreeRef.current && voiceOpenRef.current) {
            handsFreeLoopTimerRef.current = window.setTimeout(() => {
              void startListeningRef.current();
            }, 350);
          }
        };
        audio.onerror = () => {
          stopSpeaking();
          setVoicePhase('idle');
          setVoiceError('Unable to play synthesized voice audio in this browser.');
        };

        await audio.play();
      } catch (err) {
        stopSpeaking();
        setVoicePhase('idle');
        const msg =
          err instanceof Error ? err.message : 'Unable to synthesize AI voice reply.';
        setVoiceError(msg);
        if (msgId) {
          setVoiceMessages((prev) =>
            prev.map((m) => (m.id === msgId ? { ...m, audioError: msg } : m))
          );
        }
      }
    },
    [stopSpeaking, emitVoiceLevel]
  );

  // Clean up audio & microphone on unmount
  useEffect(() => {
    return () => {
      micRef.current?.cancel();
      stopSpeaking();
      if (audioCtxRef.current && audioCtxRef.current.state !== 'closed') {
        void audioCtxRef.current.close().catch(() => undefined);
      }
    };
  }, [stopSpeaking]);

  const appendActivity = useCallback(
    (entries: Omit<ActivityEntry, 'id' | 'timestamp'>[]) => {
      const ts = nowTime();
      setOs((prev) => ({
        ...prev,
        activity: [
          ...entries.map((e) => ({ ...e, id: makeId('act'), timestamp: ts })),
          ...prev.activity,
        ].slice(0, 80),
      }));
    },
    []
  );

  // Field Staff Live Hub REST + SSE wiring
  const refreshFieldState = useCallback(async () => {
    try {
      const res = await fetch('/api/field/state');
      if (!res.ok) return;
      const data = await res.json();
      if (Array.isArray(data?.staff)) setFieldStaff(data.staff);
      if (Array.isArray(data?.jobs)) setFieldJobs(data.jobs);
    } catch {
      // Keep last known snapshot on transient network hiccups
    }
  }, []);

  useEffect(() => {
    const source = new EventSource('/api/field/events');
    const onFieldEvent = (ev: MessageEvent) => {
      try {
        const parsed = JSON.parse(ev.data) as {
          type?: string;
          summary?: string | null;
          snapshot?: { staff?: FieldStaffMember[]; jobs?: FieldJob[] };
        };
        if (parsed.snapshot) {
          if (Array.isArray(parsed.snapshot.staff)) setFieldStaff(parsed.snapshot.staff);
          if (Array.isArray(parsed.snapshot.jobs)) setFieldJobs(parsed.snapshot.jobs);
        }
        setFieldSyncConnected(true);
        if (parsed.type && parsed.type !== 'snapshot' && parsed.summary) {
          appendActivity([
            {
              agentId: 'dispatch',
              agentName: 'COO · Field Live Sync',
              summary: parsed.summary,
              detail: 'Live update received from server-backed field hub.',
              severity: parsed.type === 'job:updated' ? 'resolved' : 'info',
              zoneId: 'field_support',
            },
          ]);
        }
      } catch {
        // Ignore malformed SSE payload
      }
    };
    source.addEventListener('field', onFieldEvent);
    source.onopen = () => setFieldSyncConnected(true);
    source.onerror = () => setFieldSyncConnected(false);

    return () => {
      source.removeEventListener('field', onFieldEvent);
      source.close();
    };
  }, [appendActivity]);

  const handleAddFieldStaff = useCallback(
    async (payload: {
      unitCode: string;
      name: string;
      phone: string;
      assignedZone: string;
      spareFiberMeters: number;
      spareOnuCount: number;
      spareSplitters: number;
    }) => {
      const res = await fetch('/api/field/staff', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Unable to add technician.');
      if (Array.isArray(data?.snapshot?.staff)) setFieldStaff(data.snapshot.staff);
      if (Array.isArray(data?.snapshot?.jobs)) setFieldJobs(data.snapshot.jobs);
    },
    []
  );

  const handleAssignFieldJob = useCallback(
    async (payload: {
      staffId: string;
      title: string;
      location: string;
      priority: 'normal' | 'high' | 'critical';
    }) => {
      const res = await fetch('/api/field/jobs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Unable to assign field job.');
      if (Array.isArray(data?.snapshot?.staff)) setFieldStaff(data.snapshot.staff);
      if (Array.isArray(data?.snapshot?.jobs)) setFieldJobs(data.snapshot.jobs);
    },
    []
  );

  const handleIssueFieldLink = useCallback(
    async (
      staffId: string,
      expiryHours: number
    ): Promise<{ rawToken: string; expiresAt: string } | null> => {
      const res = await fetch(`/api/field/staff/${encodeURIComponent(staffId)}/link`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ expiryHours }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || 'Unable to generate technician mobile link.');
        return null;
      }
      if (data?.member) {
        setFieldStaff((prev) => prev.map((m) => (m.id === staffId ? data.member : m)));
      }
      return { rawToken: String(data.rawToken), expiresAt: String(data.expiresAt) };
    },
    []
  );

  const handleRevokeFieldLink = useCallback(async (staffId: string) => {
    const res = await fetch(`/api/field/staff/${encodeURIComponent(staffId)}/link`, {
      method: 'DELETE',
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data?.error || 'Unable to revoke mobile link.');
      return;
    }
    if (data?.member) {
      setFieldStaff((prev) => prev.map((m) => (m.id === staffId ? data.member : m)));
    }
  }, []);

  const recordBrainCitations = useCallback(
    (brainIds: string[], actor: string, deptId: DepartmentId | 'ceo', detail: string) => {
      const validIds = brainIds.filter((id) => os.heyBrainItems.some((i) => i.id === id));
      if (validIds.length === 0) return;
      const ts = nowTime();
      setOs((prev) => {
        const newAudit = validIds.map((id) => {
          const item = prev.heyBrainItems.find((x) => x.id === id);
          return {
            id: makeId('hba'),
            timestamp: ts,
            brainId: id,
            brainTitle: item?.title ?? id,
            actor,
            departmentId: deptId,
            action: 'cited' as const,
            detail,
          };
        });
        return {
          ...prev,
          heyBrainItems: prev.heyBrainItems.map((item) =>
            validIds.includes(item.id)
              ? {
                  ...item,
                  citationsCount: item.citationsCount + 1,
                  lastAccessedBy: actor,
                }
              : item
          ),
          heyBrainAudit: [...newAudit, ...prev.heyBrainAudit].slice(0, 120),
        };
      });
    },
    [os.heyBrainItems]
  );

  const queueApproval = useCallback(
    (
      req: Omit<ApprovalRequest, 'id' | 'status' | 'createdAt'>,
      openUrgentModal = false
    ) => {
      const full: ApprovalRequest = {
        ...req,
        id: makeId('apr'),
        status: 'pending',
        createdAt: nowTime(),
      };
      setOs((prev) => ({
        ...prev,
        approvals: [full, ...prev.approvals].slice(0, 100),
      }));
      if (openUrgentModal) {
        setModalApproval(full);
      }
      return full;
    },
    []
  );

  const flyToDept = useCallback((deptId: DepartmentId | null) => {
    setFlyTargetDeptId(deptId);
    setFlyNonce((n) => n + 1);
  }, []);

  const handleSelectDept = useCallback(
    (deptId: DepartmentId) => {
      setActiveView('command');
      setSelectedDeptId(deptId);
      setActiveDrawer('zone');
      flyToDept(deptId);
    },
    [flyToDept]
  );

  const handleFocusDept = useCallback(
    (deptId: DepartmentId | null) => {
      setActiveView('command');
      setSelectedDeptId(deptId);
      flyToDept(deptId);
      if (deptId === null && activeDrawer === 'zone') {
        setActiveDrawer('none');
      } else if (deptId !== null && activeDrawer === 'none') {
        setActiveDrawer('zone');
      }
    },
    [flyToDept, activeDrawer]
  );

  const handleOpenBrainItem = useCallback((brainId: string) => {
    setHighlightedBrainId(brainId);
    setActiveView('heybrain');
  }, []);

  // Keyboard shortcuts
  useEffect(() => {
    const onKey = (ev: KeyboardEvent) => {
      const tag = (ev.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (ev.key === 'Escape') {
        setActiveDrawer('none');
        setModalApproval(null);
      } else if (ev.key.toLowerCase() === 'h' && !ev.metaKey && !ev.ctrlKey) {
        setDockCollapsed((c) => !c);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Subtle organic telemetry & department load breathing
  useEffect(() => {
    const timer = window.setInterval(() => {
      setZones((prev) =>
        prev.map((z) => {
          if (z.status === 'critical') return z;
          const jitter = (Math.random() - 0.5) * 0.5;
          return {
            ...z,
            bandwidthGbps: Math.max(
              10,
              Math.min(z.capacityGbps - 2, Number((z.bandwidthGbps + jitter).toFixed(1)))
            ),
          };
        })
      );
      setDeptRuntime((prev) =>
        prev.map((d) => {
          if (d.status === 'critical') return d;
          const delta = Math.round((Math.random() - 0.5) * 4);
          return {
            ...d,
            activeLoadPct: Math.max(25, Math.min(92, d.activeLoadPct + delta)),
          };
        })
      );
    }, 4500);
    return () => window.clearInterval(timer);
  }, []);

  // Real Human-in-the-Loop Approval Execution Engine
  const executeApproval = useCallback(
    async (approvalId: string, operatorNote = '') => {
      const target = os.approvals.find((a) => a.id === approvalId);
      if (!target || target.status !== 'pending') return;

      setError(null);
      try {
        const p = target.payload ?? {};

        // 1. Live Google Workspace mutations (always require active in-memory token)
        if (target.actionType === 'send_gmail') {
          if (!wsToken) {
            throw new Error(
              'Connect Google Workspace in Tools Hub first to send this approved email.'
            );
          }
          await sendGmailMessage(wsToken, {
            to: String(p.to ?? ''),
            subject: String(p.subject ?? ''),
            body: String(p.body ?? ''),
          });
        } else if (target.actionType === 'append_sheet') {
          if (!wsToken) {
            throw new Error(
              'Connect Google Workspace in Tools Hub first to append to this Google Sheet.'
            );
          }
          await appendSheetRow(
            wsToken,
            String(p.spreadsheetId ?? ''),
            String(p.sheetTitle ?? ''),
            Array.isArray(p.values) ? p.values.map(String) : []
          );
        } else if (target.actionType === 'create_drive_doc') {
          if (!wsToken) {
            throw new Error(
              'Connect Google Workspace in Tools Hub first to save this file to Drive.'
            );
          }
          await createDriveTextFile(wsToken, {
            name: String(p.name ?? 'netcore-report.txt'),
            content: String(p.content ?? ''),
          });
        } else if (target.actionType === 'execute_webhook') {
          const res = await fetch('/api/connector/execute', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              url: p.url,
              method: p.method ?? 'POST',
              payload: p.body,
              secretEnvName: p.secretEnvName,
              authHeaderType: p.authHeaderType,
              departmentAccessLevel: p.departmentAccessLevel ?? 'approval',
              isWriteAction: p.isWriteAction ?? true,
            }),
          });
          const data = await res.json();
          if (!res.ok) throw new Error(data?.error || 'Webhook execution failed.');
        }

        // 2. Built-in Department / ISP / CMS / ERP / Billing mutations
        if (target.actionType === 'reroute_backbone' || target.actionType === 'reboot_olt') {
          setDeptRuntime((prev) =>
            prev.map((d) =>
              d.id === 'network_noc' || d.id === target.zoneId
                ? {
                    ...d,
                    status: target.actionType === 'reboot_olt' ? 'healthy' : 'degraded',
                    activeLoadPct: target.actionType === 'reboot_olt' ? 54 : 86,
                    lastEvent:
                      target.actionType === 'reboot_olt'
                        ? 'Approved controlled restart completed. Nominal state restored.'
                        : 'Backup optical ring activated after HITL approval.',
                  }
                : d
            )
          );
          setZones((prev) =>
            prev.map((z, idx) =>
              idx === 0
                ? {
                    ...z,
                    status: target.actionType === 'reboot_olt' ? 'healthy' : 'degraded',
                    packetLossPct: target.actionType === 'reboot_olt' ? 0.09 : 1.4,
                    latencyMs: target.actionType === 'reboot_olt' ? 7.4 : 24.5,
                  }
                : z
            )
          );
        } else if (target.actionType === 'publish_cms' && p.cmsItemId) {
          setOs((prev) => ({
            ...prev,
            cmsItems: prev.cmsItems.map((item) =>
              item.id === p.cmsItemId
                ? { ...item, status: 'published', updatedAt: nowTime().slice(0, 5) }
                : item
            ),
          }));
        } else if (target.actionType === 'approve_po' && p.erpItemId) {
          const qty = Number(p.orderQty ?? 100);
          setOs((prev) => ({
            ...prev,
            erpItems: prev.erpItems.map((item) =>
              item.id === p.erpItemId
                ? { ...item, quantity: item.quantity + qty, poStatus: 'ordered' }
                : item
            ),
          }));
        } else if (target.actionType === 'issue_sla_refund' && p.billingId) {
          setOs((prev) => ({
            ...prev,
            billingRecords: prev.billingRecords.map((rec) =>
              rec.id === p.billingId
                ? { ...rec, status: 'credited', churnRisk: 'low' }
                : rec
            ),
          }));
        } else if (target.actionType === 'disconnect_pppoe' && p.sessionId) {
          setPppoeSessions((prev) =>
            prev.map((s) =>
              s.id === p.sessionId ? { ...s, status: 'disconnected', rxMbps: 0, txMbps: 0 } : s
            )
          );
        } else if (target.actionType === 'tr069_reboot' && p.deviceId) {
          setTr069Devices((prev) =>
            prev.map((d) =>
              d.id === p.deviceId
                ? {
                    ...d,
                    online: true,
                    uptime: '00d 00h 01m',
                    lastDiagnostic: `Rebooted ${nowTime().slice(0, 5)} · Re-syncing Wi-Fi`,
                  }
                : d
            )
          );
        } else if (target.actionType === 'send_renewal_batch' && p.ruleId) {
          setOs((prev) => ({
            ...prev,
            renewalRules: prev.renewalRules.map((r) =>
              r.id === p.ruleId ? { ...r, lastSentAt: `Today ${nowTime().slice(0, 5)}` } : r
            ),
          }));
        }

        const resolvedAt = nowTime();
        setOs((prev) => ({
          ...prev,
          approvals: prev.approvals.map((a) =>
            a.id === approvalId
              ? { ...a, status: 'approved', operatorNote: operatorNote.trim(), resolvedAt }
              : a
          ),
          activity: [
            {
              id: makeId('act'),
              timestamp: resolvedAt,
              agentId: target.chiefId ?? ('ceo' as const),
              agentName: `${(target.chiefId ?? 'ceo').toUpperCase()} · ${target.agentId}`,
              summary: `Approved & executed: ${target.title}`,
              detail: operatorNote.trim() || 'Authorized by operator.',
              severity: 'resolved' as const,
              zoneId: target.zoneId,
            },
            ...prev.activity,
          ].slice(0, 80),
        }));

        if (modalApproval?.id === approvalId) setModalApproval(null);
        setLastReply(`Approved & executed: ${target.title}.`);
      } catch (err) {
        if (err instanceof WorkspaceApiError && err.status === 401) {
          setWsToken(null);
          setWsUser(null);
        }
        setError(err instanceof Error ? err.message : 'Unable to execute approved action.');
      }
    },
    [os.approvals, wsToken, modalApproval]
  );

  const denyApproval = useCallback(
    (approvalId: string, operatorNote = '') => {
      const target = os.approvals.find((a) => a.id === approvalId);
      if (!target) return;
      const resolvedAt = nowTime();
      setOs((prev) => ({
        ...prev,
        approvals: prev.approvals.map((a) =>
          a.id === approvalId
            ? { ...a, status: 'denied', operatorNote: operatorNote.trim(), resolvedAt }
            : a
        ),
        activity: [
          {
            id: makeId('act'),
            timestamp: resolvedAt,
            agentId: 'core' as const,
            agentName: 'Jarvis CEO · HeyBrain',
            summary: `Denied: ${target.title}`,
            detail: operatorNote.trim() || 'Operator kept safe state; no action executed.',
            severity: 'warning' as const,
            zoneId: target.zoneId,
          },
          ...prev.activity,
        ].slice(0, 80),
      }));
      if (modalApproval?.id === approvalId) setModalApproval(null);
      setLastReply(`Denied: ${target.title}. No changes executed.`);
    },
    [os.approvals, modalApproval]
  );

  // 7-Department Multi-Agent Incident Cascade (grounded in HeyBrain HB-001 & HB-002)
  const triggerIncidentCascade = useCallback(
    (primaryDeptId: DepartmentId = 'network_noc') => {
      const primaryDept = DEPARTMENTS.find((d) => d.id === primaryDeptId) ?? DEPARTMENTS[0];
      setDeptRuntime((prev) =>
        prev.map((d) => {
          if (d.id === primaryDeptId) {
            return {
              ...d,
              status: 'critical',
              activeLoadPct: 96,
              openItems: d.openItems + 12,
              lastEvent: `Active incident escalation on ${primaryDept.shortName}. HeyBrain HB-001 playbook loaded.`,
            };
          }
          if (
            d.id === 'field_support' ||
            d.id === 'sales_cms' ||
            d.id === 'finance_erp' ||
            d.id === 'legal_compliance'
          ) {
            return {
              ...d,
              status: 'degraded',
              activeLoadPct: Math.min(94, d.activeLoadPct + 14),
              openItems: d.openItems + 4,
              lastEvent: `Cross-department cascade linked with ${primaryDept.shortName}.`,
            };
          }
          return {
            ...d,
            activeLoadPct: Math.min(88, d.activeLoadPct + 6),
            lastEvent: `Monitoring ${primaryDept.shortName} incident via HeyBrain Core.`,
          };
        })
      );

      setHighlightedDeptIds(DEPARTMENTS.map((d) => d.id));
      setHighlightedSubAgents(['AG-02', 'AG-07', 'AG-29', 'AG-36', 'AG-62', 'AG-80', 'AG-96']);
      setLastCitedIds(['HB-001', 'HB-002']);

      recordBrainCitations(
        ['HB-001', 'HB-002'],
        'Jarvis CEO · 7-Dept Cascade',
        primaryDeptId,
        `Applied escalation playbook and HITL guardrails during ${primaryDept.shortName} incident test.`
      );

      appendActivity([
        {
          agentId: 'cto',
          agentName: 'CTO · AG-07 Auto-Reroute',
          summary: `${primaryDept.shortName} escalation triggered`,
          detail: 'All 7 departments synced via HeyBrain Core (HB-001). Backup reroute queued.',
          severity: 'critical',
          zoneId: primaryDeptId,
        },
        {
          agentId: 'coo',
          agentName: 'COO · AG-29 Dispatcher',
          summary: 'Field & Support queue prioritized',
          detail: 'Nearest FTTH crew staged and Nepali-English IVR ETA template drafted.',
          severity: 'info',
          zoneId: 'field_support',
        },
        {
          agentId: 'cmo',
          agentName: 'CMO · AG-62 Banner Publisher',
          summary: 'CMS status banner prepared',
          detail: 'Holding live publish under HeyBrain HB-002 HITL approval policy.',
          severity: 'warning',
          zoneId: 'sales_cms',
        },
      ]);

      queueApproval(
        {
          title: `Approve backup ring shift for ${primaryDept.shortName}`,
          agentId: 'AG-07',
          chiefId: primaryDept.chiefId,
          tool: 'olt',
          riskLevel: 'high',
          description: `Multi-department incident active in ${primaryDept.name}. Under HeyBrain HB-002 guardrails, shifting live traffic to backup capacity requires operator approval.`,
          impact: 'Restores primary SLA across impacted departments while cross-ring load rises to 86%.',
          actionType: 'reroute_backbone',
          zoneId: primaryDeptId,
        },
        true
      );

      setActiveView('command');
      setSelectedDeptId(primaryDeptId);
      setActiveDrawer('activity');
      flyToDept(primaryDeptId);
      setLastReply(
        `${primaryDept.shortName} incident cascade active across all 7 departments. HeyBrain HB-001 & HB-002 cited — operator approval queued.`
      );
    },
    [appendActivity, queueApproval, recordBrainCitations, flyToDept]
  );

  const restoreAll = useCallback(() => {
    setZones(INITIAL_ZONES);
    setDeptRuntime(INITIAL_DEPARTMENT_RUNTIME);
    setHighlightedDeptIds([]);
    setHighlightedSubAgents([]);
    setModalApproval(null);
    appendActivity([
      {
        agentId: 'ceo',
        agentName: 'Jarvis CEO · HeyBrain',
        summary: 'All 7 departments restored to baseline',
        detail: 'Load nominal across NOC, IT, Field, HR, Growth, Finance, and Legal hubs.',
        severity: 'resolved',
      },
    ]);
    setLastReply('Sabai 7 department baseline state ma restore bhayo.');
    flyToDept(null);
  }, [appendActivity, flyToDept]);

  // Unified Gemini CEO + HeyBrain Orchestrator
  const handleSubmitCommand = useCallback(
    async (overrideText?: string, opts?: { fromVoice?: boolean }) => {
      const text = (overrideText ?? command).trim();
      if (!text || loading) return;

      const recordInVoice = Boolean(opts?.fromVoice || voiceOpenRef.current);
      if (recordInVoice) {
        setVoiceMessages((prev) => [
          ...prev,
          {
            id: makeId('vmsg'),
            role: 'user',
            text,
            timestamp: nowTime(),
          },
        ]);
        setVoicePhase('thinking');
      }

      setLoading(true);
      setError(null);
      setLastReply(null);

      try {
        const res = await fetch('/api/orchestrate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            command: text,
            context: {
              telemetry,
              departments: DEPARTMENTS.map((d) => {
                const rt = deptRuntime.find((r) => r.id === d.id);
                return {
                  id: d.id,
                  name: d.name,
                  chiefId: d.chiefId,
                  headcount: d.headcount,
                  status: rt?.status ?? 'healthy',
                  activeLoadPct: rt?.activeLoadPct ?? 50,
                  openItems: rt?.openItems ?? 0,
                  lastEvent: rt?.lastEvent ?? '',
                };
              }),
              heyBrainItems: os.heyBrainItems.map((hb) => ({
                id: hb.id,
                title: hb.title,
                classification: hb.classification,
                allowedDepartments: hb.allowedDepartments,
                summary: hb.summary,
                content: hb.content,
              })),
              cmsSummary: {
                drafts: os.cmsItems.filter((c) => c.status === 'draft').length,
                published: os.cmsItems.filter((c) => c.status === 'published').length,
              },
              erpLowStock: os.erpItems
                .filter((i) => i.quantity < i.reorderLevel)
                .map((i) => ({
                  sku: i.sku,
                  name: i.name,
                  qty: i.quantity,
                  reorderAt: i.reorderLevel,
                })),
              billingHighRisk: os.billingRecords
                .filter((b) => b.churnRisk === 'high')
                .map((b) => ({
                  customer: b.customerName,
                  amountNpr: b.amountNpr,
                  status: b.status,
                })),
              pendingApprovals: pendingApprovalsCount,
              workspaceConnected: Boolean(wsToken),
            },
          }),
        });

        const data = await res.json();
        if (!res.ok) {
          throw new Error(data?.error || `Request failed (${res.status})`);
        }

        const result = data as OrchestratorResponse;
        setLastReply(`[${result.leadChief.toUpperCase()}] ${result.reply}`);
        setCommand('');

        const assistantMsgId = makeId('vmsg');
        if (recordInVoice) {
          const validCiteIds = (result.citedBrainIds ?? []).filter((id) =>
            os.heyBrainItems.some((item) => item.id === id)
          );
          setVoiceMessages((prev) => [
            ...prev,
            {
              id: assistantMsgId,
              role: 'assistant',
              text: result.reply,
              chiefId: result.leadChief,
              citedBrainIds: validCiteIds,
              timestamp: nowTime(),
            },
          ]);
        }

        if (result.activeDepartmentIds?.length) {
          setHighlightedDeptIds(result.activeDepartmentIds.filter(isDepartmentId));
        }

        if (result.citedBrainIds?.length) {
          const validIds = result.citedBrainIds.filter((id) =>
            os.heyBrainItems.some((item) => item.id === id)
          );
          setLastCitedIds(validIds);
          if (validIds.length > 0) {
            recordBrainCitations(
              validIds,
              `${result.leadChief.toUpperCase()} Orchestrator`,
              isDepartmentId(result.focusZoneId) ? result.focusZoneId : 'ceo',
              `Cited in response to: "${text.slice(0, 72)}"`
            );
          }
        } else {
          setLastCitedIds([]);
        }

        if (result.activeSubAgentIds?.length) {
          setHighlightedSubAgents(result.activeSubAgentIds);
          setOs((prev) => ({
            ...prev,
            chiefs: prev.chiefs.map((c) =>
              c.id === result.leadChief
                ? { ...c, lastDirective: result.reply.slice(0, 90) }
                : c
            ),
            subAgents: prev.subAgents.map((sa) =>
              result.activeSubAgentIds.includes(sa.id)
                ? { ...sa, tasksToday: sa.tasksToday + 1 }
                : sa
            ),
          }));
        }

        if (result.simulationAction === 'baneshwor_cut') {
          triggerIncidentCascade('network_noc');
        } else if (result.simulationAction === 'restore_all') {
          restoreAll();
        } else if (result.simulationAction === 'lalitpur_latency') {
          setDeptRuntime((prev) =>
            prev.map((d) =>
              d.id === 'network_noc'
                ? {
                    ...d,
                    status: 'degraded',
                    activeLoadPct: 89,
                    lastEvent: 'Elevated trunk latency flagged by NOC predictive monitor.',
                  }
                : d
            )
          );
        }

        if (result.agentActions?.length) {
          appendActivity(
            result.agentActions.map((a) => ({
              agentId: a.agentId as AgentId,
              agentName: `${result.leadChief.toUpperCase()} · ${a.agentId.toUpperCase()}`,
              summary: a.summary,
              detail: a.detail,
              severity: a.severity,
              zoneId: result.focusZoneId ?? undefined,
            }))
          );
        }

        if (result.approvalRequest) {
          queueApproval(
            {
              ...result.approvalRequest,
              chiefId: result.approvalRequest.chiefId ?? result.leadChief,
            },
            activeView === 'command'
          );
        }

        if (result.openView && result.openView !== 'keep') {
          setActiveView(result.openView);
        }

        if (isDepartmentId(result.focusZoneId)) {
          setSelectedDeptId(result.focusZoneId);
          flyToDept(result.focusZoneId);
        }

        if (result.openPanel && result.openPanel !== 'none') {
          setActiveDrawer(result.openPanel);
        }

        if (recordInVoice && autoSpeakRef.current) {
          void speakReply(result.reply, assistantMsgId);
        } else if (recordInVoice) {
          setVoicePhase('idle');
        }
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : 'Unable to reach Jarvis CEO orchestrator.';
        setError(msg);
        if (recordInVoice) {
          setVoiceError(msg);
          setVoicePhase('idle');
        }
      } finally {
        setLoading(false);
      }
    },
    [
      command,
      loading,
      telemetry,
      deptRuntime,
      os.heyBrainItems,
      os.cmsItems,
      os.erpItems,
      os.billingRecords,
      pendingApprovalsCount,
      wsToken,
      activeView,
      recordBrainCitations,
      triggerIncidentCascade,
      restoreAll,
      appendActivity,
      queueApproval,
      flyToDept,
      speakReply,
    ]
  );

  // Dual-mode Voice Capture -> Gemini 3.5 Transcribe -> CEO Orchestrate -> Gemini 3.8 TTS Speak
  const stopListeningAndSend = useCallback(async () => {
    const handle = micRef.current;
    if (!handle) {
      setVoicePhase('idle');
      return;
    }
    micRef.current = null;
    setVoicePhase('transcribing');
    setVoiceError(null);

    try {
      const blob = await handle.stop();
      if (!blob || blob.size < 800) {
        setVoicePhase('idle');
        setVoiceError('No speech detected. Hold closer to the mic and try again.');
        return;
      }
      const transcript = await transcribeAudioBlob(blob, languageHintRef.current);
      if (!transcript) {
        setVoicePhase('idle');
        setVoiceError('Could not catch clear speech. Please try again.');
        return;
      }
      setCommand(transcript);
      await handleSubmitCommand(transcript, { fromVoice: true });
    } catch (err) {
      setVoicePhase('idle');
      setVoiceError(
        err instanceof Error ? err.message : 'Voice transcription failed. Please try again.'
      );
    }
  }, [handleSubmitCommand]);

  const startListening = useCallback(async () => {
    if (voicePhaseRef.current === 'transcribing' || voicePhaseRef.current === 'thinking') {
      return;
    }
    stopSpeaking();
    setVoiceError(null);
    setVoiceOpen(true);

    try {
      const handle = await startMicSession({
        autoStopOnSilence: handsFreeRef.current,
        onLevel: emitVoiceLevel,
        onSilenceDetected: () => {
          void stopListeningAndSend();
        },
      });
      micRef.current = handle;
      setVoicePhase('listening');
    } catch (err) {
      setVoicePhase('idle');
      setVoiceError(
        err instanceof Error
          ? err.message
          : 'Microphone permission denied. Allow access in your browser settings.'
      );
    }
  }, [stopSpeaking, emitVoiceLevel, stopListeningAndSend]);

  startListeningRef.current = startListening;

  const handleVoiceMicPress = useCallback(() => {
    if (voicePhase === 'listening') {
      void stopListeningAndSend();
    } else if (voicePhase === 'speaking') {
      stopSpeaking();
    } else if (voicePhase === 'idle') {
      void startListening();
    }
  }, [voicePhase, stopListeningAndSend, stopSpeaking, startListening]);

  // localStorage Export / Import / Reset
  const handleExportSnapshot = () => {
    const blob = new Blob([JSON.stringify(os, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `netcore-jarvis-business-os-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportSnapshot = async (file: File) => {
    try {
      const parsed = JSON.parse(await file.text()) as BusinessOsState;
      if (!Array.isArray(parsed.subAgents) || parsed.subAgents.length !== 99) {
        throw new Error('Snapshot must include all 99 sub-agents.');
      }
      setOs(parsed);
      setLastReply('Imported Business OS snapshot into local storage.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid JSON backup file.');
    }
  };

  const handleResetOs = () => {
    setOs(resetBusinessOsStorage());
    setDeptRuntime(INITIAL_DEPARTMENT_RUNTIME);
    setHighlightedDeptIds([]);
    setHighlightedSubAgents([]);
    setHighlightedBrainId(null);
    setLastCitedIds([]);
    setLastReply('Business OS reset to default 7-department, 99-agent, HeyBrain baseline.');
  };

  const navTabs: Array<{ id: WorkspaceView; label: string }> = [
    { id: 'command', label: 'Command' },
    { id: 'org', label: 'Org' },
    {
      id: 'heybrain',
      label: exposedBrainCount > 0 ? `HeyBrain (${exposedBrainCount})` : 'HeyBrain',
    },
    { id: 'tools', label: 'Tools' },
    { id: 'cms_erp', label: 'CMS / ERP' },
    { id: 'ops', label: 'Ops' },
    {
      id: 'approvals',
      label: pendingApprovalsCount > 0 ? `Approvals (${pendingApprovalsCount})` : 'Approvals',
    },
    { id: 'settings', label: 'Settings' },
  ];

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#050A14]">
      {/* Persistent 3D 7-Department Hub revolving around HeyBrain Core */}
      <DeptViewport
        departments={DEPARTMENTS}
        runtime={deptRuntime}
        selectedDeptId={selectedDeptId}
        highlightedDeptIds={highlightedDeptIds}
        flyTargetDeptId={flyTargetDeptId}
        flyNonce={flyNonce}
        orbActivity={orbActivity}
        voiceLevelSubscribe={subscribeVoiceLevel}
        onSelectDepartment={handleSelectDept}
        onSelectCore={() => setActiveView('heybrain')}
      />

      {/* Minimal 3-Zone Top Bar Contract */}
      <header className="pointer-events-auto fixed top-0 right-0 left-0 z-30 flex h-[56px] items-center justify-between gap-6 border-b border-slate-400/15 bg-[#050a14]/92 px-6">
        <a
          href="#command"
          onClick={(e) => {
            e.preventDefault();
            setActiveView('command');
            setActiveDrawer('none');
            handleFocusDept(null);
          }}
          className="font-display text-lg font-bold tracking-wide text-slate-50 whitespace-nowrap shrink-0"
        >
          NetCore Jarvis
        </a>

        <nav className="hidden md:flex items-center gap-3.5 lg:gap-4 text-sm font-medium">
          {navTabs.map((item) => {
            const active = activeView === item.id;
            const alertTab =
              (item.id === 'approvals' && pendingApprovalsCount > 0) ||
              (item.id === 'heybrain' && exposedBrainCount > 0);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveView(item.id)}
                className={`border-b-2 py-1 transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'border-cyan-400 text-cyan-200'
                    : alertTab
                      ? 'border-transparent text-amber-300 hover:text-amber-200'
                      : 'border-transparent text-slate-300 hover:text-white'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={() =>
              hasActiveIncident ? restoreAll() : triggerIncidentCascade('network_noc')
            }
            className={`rounded-lg px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              hasActiveIncident
                ? 'bg-cyan-500 text-slate-950 hover:bg-cyan-400'
                : 'bg-red-500/90 text-white hover:bg-red-500'
            }`}
          >
            {hasActiveIncident ? 'Restore All' : 'Simulate Incident'}
          </button>
        </div>
      </header>

      {/* Compact Mobile Navigation */}
      <div className="fixed top-[60px] left-3 right-3 z-20 flex md:hidden items-center justify-between gap-1 rounded-lg border border-slate-400/15 bg-[#080f1d]/92 p-1">
        {navTabs.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setActiveView(item.id)}
            className={`flex-1 rounded px-1 py-1.5 text-[10px] font-medium whitespace-nowrap truncate ${
              activeView === item.id ? 'bg-cyan-500/20 text-cyan-200' : 'text-slate-300'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* Command View Left-Side Utility Drawer Toggle */}
      {activeView === 'command' && (
        <div className="fixed top-[70px] left-4 z-20 hidden sm:flex items-center gap-1 rounded-lg border border-slate-400/15 bg-[#080f1d]/90 p-1">
          {(['agents', 'metrics', 'activity'] as const).map((panel) => (
            <button
              key={panel}
              type="button"
              onClick={() => setActiveDrawer(activeDrawer === panel ? 'none' : panel)}
              className={`rounded-md px-3 py-1.5 text-[11px] font-medium capitalize transition-colors whitespace-nowrap ${
                activeDrawer === panel
                  ? 'bg-cyan-500/20 text-cyan-200'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              {panel === 'metrics' ? 'Telemetry' : panel === 'agents' ? 'Chiefs' : panel}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setVoiceOpen((o) => !o)}
            className={`rounded-md px-3 py-1.5 text-[11px] font-medium transition-colors whitespace-nowrap ${
              voiceOpen || voicePhase !== 'idle'
                ? 'bg-cyan-500/25 text-cyan-100'
                : 'text-cyan-300 hover:text-white'
            }`}
          >
            {voicePhase === 'listening'
              ? 'Listening…'
              : voicePhase === 'speaking'
                ? 'Speaking…'
                : 'Voice'}
          </button>
        </div>
      )}

      {/* Active Full-Workspace Views */}
      {activeView === 'command' && (
        <SideDrawer
          activeDrawer={activeDrawer}
          onClose={() => setActiveDrawer('none')}
          departments={DEPARTMENTS}
          runtime={deptRuntime}
          chiefs={os.chiefs}
          subAgents={os.subAgents}
          heyBrainItems={os.heyBrainItems}
          activity={os.activity}
          telemetry={telemetry}
          selectedDept={selectedDept}
          onSelectDept={handleSelectDept}
          onOpenOrg={() => setActiveView('org')}
          onOpenBrainItem={handleOpenBrainItem}
          onSimulateIncident={triggerIncidentCascade}
          onRestoreAll={restoreAll}
          onRequestRerouteApproval={(deptId) => {
            const dept = DEPARTMENTS.find((d) => d.id === deptId);
            queueApproval(
              {
                title: `Activate backup ring for ${dept?.shortName ?? deptId}`,
                agentId: 'AG-07',
                chiefId: dept?.chiefId ?? 'cto',
                tool: 'olt',
                riskLevel: 'high',
                description: `Shift traffic load for ${dept?.name ?? deptId} onto redundant ring capacity.`,
                impact: 'Immediate SLA recovery; adjacent ring load rises by ~18%.',
                actionType: 'reroute_backbone',
                zoneId: deptId,
              },
              true
            );
          }}
          onRequestRebootApproval={(deptId) => {
            const dept = DEPARTMENTS.find((d) => d.id === deptId);
            queueApproval(
              {
                title: `Run gated reset for ${dept?.shortName ?? deptId}`,
                agentId: 'AG-32',
                chiefId: dept?.chiefId ?? 'cto',
                tool: 'tr069',
                riskLevel: 'high',
                description: `Human-in-the-Loop gated operational restart authorized under HeyBrain HB-002.`,
                impact: 'Brief reconnect window while stalled sessions clear.',
                actionType: 'reboot_olt',
                zoneId: deptId,
              },
              true
            );
          }}
        />
      )}

      {activeView === 'org' && (
        <OrgView
          chiefs={os.chiefs}
          subAgents={os.subAgents}
          highlightedSubAgentIds={highlightedSubAgents}
          onUpdateSubAgent={(agentId: string, patch: Partial<SubAgent>) =>
            setOs((prev) => ({
              ...prev,
              subAgents: prev.subAgents.map((a) =>
                a.id === agentId ? { ...a, ...patch } : a
              ),
            }))
          }
          onRunAgentCommand={(prompt) => {
            setCommand(prompt);
            void handleSubmitCommand(prompt);
          }}
        />
      )}

      {activeView === 'heybrain' && (
        <HeyBrainView
          items={os.heyBrainItems}
          audit={os.heyBrainAudit}
          endpoint={os.heyBrainEndpoint}
          highlightedBrainId={highlightedBrainId}
          onAddItem={(item) =>
            setOs((prev) => ({
              ...prev,
              heyBrainItems: [item, ...prev.heyBrainItems],
              heyBrainAudit: [
                {
                  id: makeId('hba'),
                  timestamp: nowTime(),
                  brainId: item.id,
                  brainTitle: item.title,
                  actor: 'Operator',
                  departmentId: 'ceo' as const,
                  action: 'updated' as const,
                  detail: `Added ${item.classification} context document (${item.allowedDepartments.length} departments).`,
                },
                ...prev.heyBrainAudit,
              ].slice(0, 120),
            }))
          }
          onUpdateItem={(id, patch) =>
            setOs((prev) => {
              const target = prev.heyBrainItems.find((i) => i.id === id);
              return {
                ...prev,
                heyBrainItems: prev.heyBrainItems.map((i) =>
                  i.id === id ? { ...i, ...patch, updatedAt: `Today · ${nowTime().slice(0, 5)}` } : i
                ),
                heyBrainAudit: target
                  ? [
                      {
                        id: makeId('hba'),
                        timestamp: nowTime(),
                        brainId: id,
                        brainTitle: target.title,
                        actor: 'Operator',
                        departmentId: 'ceo' as const,
                        action: 'updated' as const,
                        detail: 'Updated department access permissions in HeyBrain vault.',
                      },
                      ...prev.heyBrainAudit,
                    ].slice(0, 120)
                  : prev.heyBrainAudit,
              };
            })
          }
          onDeleteItem={(id) =>
            setOs((prev) => ({
              ...prev,
              heyBrainItems: prev.heyBrainItems.filter((i) => i.id !== id),
            }))
          }
          onSaveEndpoint={(url) =>
            setOs((prev) => ({ ...prev, heyBrainEndpoint: url }))
          }
          onLogExposureFix={(item) =>
            setOs((prev) => ({
              ...prev,
              heyBrainAudit: [
                {
                  id: makeId('hba'),
                  timestamp: nowTime(),
                  brainId: item.id,
                  brainTitle: item.title,
                  actor: 'HeyBrain Exposure Sweep',
                  departmentId: 'legal_compliance' as const,
                  action: 'exposure_fix' as const,
                  detail: 'Tightened restricted document access down to authorized core departments.',
                },
                ...prev.heyBrainAudit,
              ].slice(0, 120),
            }))
          }
        />
      )}

      {activeView === 'tools' && (
        <ToolsView
          user={wsUser}
          accessToken={wsToken}
          isCheckingAuth={isCheckingAuth}
          isSigningIn={isSigningIn}
          authNotice={authNotice}
          onGoogleSignIn={handleGoogleSignIn}
          onGoogleLogout={handleGoogleLogout}
          onTokenExpired={() => {
            setWsToken(null);
            setWsUser(null);
          }}
          connectors={os.connectors}
          automationRules={os.automationRules}
          onAddConnector={(connector: ToolConnector) =>
            setOs((prev) => ({ ...prev, connectors: [connector, ...prev.connectors] }))
          }
          onDeleteConnector={(id) =>
            setOs((prev) => ({
              ...prev,
              connectors: prev.connectors.filter((c) => c.id !== id),
            }))
          }
          onUpdateConnector={(id, patch) =>
            setOs((prev) => ({
              ...prev,
              connectors: prev.connectors.map((c) =>
                c.id === id ? { ...c, ...patch } : c
              ),
            }))
          }
          onToggleRule={(id) =>
            setOs((prev) => ({
              ...prev,
              automationRules: prev.automationRules.map((r) =>
                r.id === id ? { ...r, enabled: !r.enabled } : r
              ),
            }))
          }
          onQueueApproval={(req) => {
            queueApproval(req, false);
          }}
          onExportSnapshot={handleExportSnapshot}
          onImportSnapshot={(file) => void handleImportSnapshot(file)}
          onResetOs={handleResetOs}
        />
      )}

      {activeView === 'cms_erp' && (
        <CmsErpView
          cmsItems={os.cmsItems}
          erpItems={os.erpItems}
          billingRecords={os.billingRecords}
          onAddCmsItem={(item: CmsItem) =>
            setOs((prev) => ({ ...prev, cmsItems: [item, ...prev.cmsItems] }))
          }
          onUpdateErpQty={(id, delta) =>
            setOs((prev) => ({
              ...prev,
              erpItems: prev.erpItems.map((i) =>
                i.id === id ? { ...i, quantity: Math.max(0, i.quantity + delta) } : i
              ),
            }))
          }
          onQueueApproval={(req) => {
            queueApproval(req, false);
          }}
        />
      )}

      {activeView === 'approvals' && (
        <ApprovalsView
          approvals={os.approvals}
          onApprove={(id, note) => void executeApproval(id, note)}
          onDeny={(id, note) => denyApproval(id, note)}
        />
      )}

      {activeView === 'settings' && (
        <SettingsView
          connectors={os.infraConnectors}
          onAddConnector={(connector: InfrastructureConnector) =>
            setOs((prev) => ({
              ...prev,
              infraConnectors: [connector, ...prev.infraConnectors],
            }))
          }
          onUpdateConnector={(id, patch) =>
            setOs((prev) => ({
              ...prev,
              infraConnectors: prev.infraConnectors.map((c) =>
                c.id === id ? { ...c, ...patch } : c
              ),
            }))
          }
          onDeleteConnector={(id) =>
            setOs((prev) => ({
              ...prev,
              infraConnectors: prev.infraConnectors.filter((c) => c.id !== id),
            }))
          }
          onResetAccessMatrix={() =>
            setOs((prev) => ({
              ...prev,
              infraConnectors: prev.infraConnectors.map((c) => ({
                ...c,
                departmentAccess: createSafeDepartmentAccess(c.type),
              })),
            }))
          }
          onQueueApproval={(req) => {
            queueApproval(req, false);
          }}
          fieldStaff={fieldStaff}
          fieldJobs={fieldJobs}
          fieldSyncConnected={fieldSyncConnected}
          onRefreshField={() => void refreshFieldState()}
          onAddFieldStaff={handleAddFieldStaff}
          onAssignFieldJob={handleAssignFieldJob}
          onIssueFieldLink={handleIssueFieldLink}
          onRevokeFieldLink={handleRevokeFieldLink}
        />
      )}

      {activeView === 'ops' && (
        <OpsView
          gponPorts={gponPorts}
          onRefreshGpon={() =>
            setGponPorts((prev) =>
              prev.map((port) => {
                const delta = Number(((Math.random() - 0.5) * 0.6).toFixed(1));
                const nextWorst = Math.max(-31.0, Math.min(-18.5, Number((port.rxWorstDbm + delta).toFixed(1))));
                return {
                  ...port,
                  rxWorstDbm: nextWorst,
                  rxAvgDbm: Number(Math.min(nextWorst + 3.2, -17.5).toFixed(1)),
                };
              })
            )
          }
          pppoeSessions={pppoeSessions}
          bgpPeers={bgpPeers}
          tr069Devices={tr069Devices}
          onRunTr069Diag={(deviceId) =>
            setTr069Devices((prev) =>
              prev.map((d) =>
                d.id === deviceId
                  ? {
                      ...d,
                      lastDiagnostic: `Polled ${nowTime().slice(0, 5)} · ${d.online ? `OK (${d.rxDbm.toFixed(1)} dBm)` : 'LOS check required'}`,
                    }
                  : d
              )
            )
          }
          fieldStaff={fieldStaff}
          fieldJobs={fieldJobs}
          paymentTxns={os.paymentTxns}
          onVerifyPayment={(txnId) =>
            setOs((prev) => ({
              ...prev,
              paymentTxns: prev.paymentTxns.map((t) =>
                t.id === txnId ? { ...t, status: 'verified', note: `Verified by operator at ${nowTime().slice(0, 5)}.` } : t
              ),
            }))
          }
          onSimulatePaymentWebhook={() => {
            const gateways: PaymentGatewayId[] = ['esewa', 'khalti', 'connectips', 'fonepay'];
            const gw = gateways[Math.floor(Math.random() * gateways.length)];
            const isMismatch = Math.random() > 0.55;
            const amount = isMismatch ? 1400 : 1550;
            const ref = `${gw.slice(0, 3).toUpperCase()}-${Math.floor(1000000 + Math.random() * 8999999)}`;
            setOs((prev) => ({
              ...prev,
              paymentTxns: [
                {
                  id: makeId('txn'),
                  gateway: gw,
                  refCode: ref,
                  accountCode: `NC-${Math.floor(10000 + Math.random() * 89999)}`,
                  customerName: isMismatch ? 'Kiran Lama' : 'Nisha Tamang',
                  amountNpr: amount,
                  expectedNpr: 1550,
                  status: isMismatch ? ('mismatch' as const) : ('matched' as const),
                  timestamp: `Today ${nowTime().slice(0, 5)}`,
                  note: isMismatch
                    ? 'Incoming webhook amount short by NPR 150.'
                    : 'Auto-reconciled via simulated gateway callback.',
                },
                ...prev.paymentTxns,
              ].slice(0, 40),
            }));
          }}
          renewalRules={os.renewalRules}
          onUpdateRenewalRule={(id, patch) =>
            setOs((prev) => ({
              ...prev,
              renewalRules: prev.renewalRules.map((r) => (r.id === id ? { ...r, ...patch } : r)),
            }))
          }
          scheduledRoutines={os.scheduledRoutines}
          onAddRoutine={(routine: ScheduledRoutine) =>
            setOs((prev) => ({ ...prev, scheduledRoutines: [routine, ...prev.scheduledRoutines] }))
          }
          onUpdateRoutine={(id, patch) =>
            setOs((prev) => ({
              ...prev,
              scheduledRoutines: prev.scheduledRoutines.map((r) =>
                r.id === id ? { ...r, ...patch } : r
              ),
            }))
          }
          onRunRoutine={(routine) => {
            const ts = nowTime().slice(0, 5);
            if (routine.requiresApproval) {
              queueApproval(
                {
                  title: `Scheduled routine: ${routine.name}`,
                  agentId: routine.agentId,
                  chiefId: routine.chiefId,
                  tool: routine.departmentId === 'finance_erp' ? 'billing' : 'olt',
                  riskLevel: 'medium',
                  description: routine.description,
                  impact: 'Generated automatically from autonomous scheduled routine.',
                  actionType: 'reroute_backbone',
                  zoneId: routine.departmentId,
                },
                false
              );
            }
            appendActivity([
              {
                agentId: routine.chiefId,
                agentName: `${routine.chiefId.toUpperCase()} · ${routine.agentId}`,
                summary: `Routine executed: ${routine.name}`,
                detail: routine.requiresApproval
                  ? 'Queued follow-up decision inside Approvals Inbox.'
                  : 'Completed read-only sweep with no action required.',
                severity: routine.requiresApproval ? 'warning' : 'resolved',
                zoneId: routine.departmentId,
              },
            ]);
            setOs((prev) => ({
              ...prev,
              scheduledRoutines: prev.scheduledRoutines.map((r) =>
                r.id === routine.id
                  ? {
                      ...r,
                      lastRunAt: `Today ${ts}`,
                      lastStatus: routine.requiresApproval ? 'queued_approval' : 'ok',
                    }
                  : r
              ),
            }));
          }}
          onQueueApproval={(req) => {
            queueApproval(req, false);
          }}
          onLogActivity={appendActivity}
        />
      )}

      {/* Floating Two-Way Gemini Voice Assistant Panel */}
      <VoiceAssistantPanel
        open={voiceOpen}
        onClose={() => {
          setHandsFree(false);
          micRef.current?.cancel();
          micRef.current = null;
          stopSpeaking();
          setVoicePhase('idle');
          setVoiceOpen(false);
        }}
        phase={voicePhase}
        handsFree={handsFree}
        onToggleHandsFree={() => setHandsFree((h) => !h)}
        autoSpeak={autoSpeak}
        onToggleAutoSpeak={() => {
          if (autoSpeak) stopSpeaking();
          setAutoSpeak((s) => !s);
        }}
        voicePersona={voicePersona}
        onChangePersona={setVoicePersona}
        languageHint={languageHint}
        onChangeLanguage={setLanguageHint}
        messages={voiceMessages}
        heyBrainItems={os.heyBrainItems}
        onOpenBrainItem={handleOpenBrainItem}
        onStartListening={() => void startListening()}
        onStopListening={() => void stopListeningAndSend()}
        onStopSpeaking={stopSpeaking}
        onReplayMessage={(msg) => void speakReply(msg.text, msg.id)}
        onRunPrompt={(prompt) => {
          setCommand(prompt);
          void handleSubmitCommand(prompt, { fromVoice: true });
        }}
        onClearHistory={() => {
          setVoiceMessages([]);
          setVoiceError(null);
        }}
        error={voiceError}
        onClearError={() => setVoiceError(null)}
        levelSubscribe={subscribeVoiceLevel}
      />

      {/* Unified Collapsible Bottom Executive Command Dock */}
      <BottomDock
        collapsed={dockCollapsed}
        onToggleCollapse={() => setDockCollapsed((c) => !c)}
        departments={DEPARTMENTS}
        runtime={deptRuntime}
        selectedDeptId={selectedDeptId}
        onFocusDept={handleFocusDept}
        command={command}
        onCommandChange={setCommand}
        onSubmitCommand={(text) => void handleSubmitCommand(text)}
        loading={loading}
        lastReply={lastReply}
        citedBrainItems={citedBrainItems}
        onOpenBrainItem={handleOpenBrainItem}
        error={error}
        onClearMessage={() => {
          setLastReply(null);
          setLastCitedIds([]);
          setError(null);
        }}
        voicePhase={voicePhase}
        voiceOpen={voiceOpen}
        onToggleVoicePanel={() => setVoiceOpen((o) => !o)}
        onVoiceMicPress={handleVoiceMicPress}
      />

      {/* Immediate Modal for Urgent Command-View Approvals */}
      <ApprovalModal
        request={modalApproval}
        agentName={
          modalApproval
            ? `${(modalApproval.chiefId ?? 'ceo').toUpperCase()} · ${modalApproval.agentId}`
            : 'Jarvis · HeyBrain'
        }
        onApprove={() => {
          if (modalApproval) void executeApproval(modalApproval.id, 'Approved from modal');
        }}
        onDeny={() => {
          if (modalApproval) denyApproval(modalApproval.id, 'Denied from modal');
        }}
      />
    </div>
  );
}
