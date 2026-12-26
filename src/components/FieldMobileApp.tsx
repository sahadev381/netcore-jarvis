import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Camera,
  CheckCircle2,
  ClipboardList,
  LocateFixed,
  Package,
  PenTool,
  RefreshCw,
  ShieldAlert,
  Trash2,
} from 'lucide-react';
import type { FieldJob, FieldJobStatus, FieldStaffMember, FieldStaffStatus } from '../types';

interface FieldMobileAppProps {
  token: string;
}

type MobileTab = 'jobs' | 'stock' | 'checkin';

interface JobDraft {
  fiberUsedM: number;
  onusUsed: number;
  splittersUsed: number;
  completionNote: string;
  beforePhotoUrl: string | null;
  afterPhotoUrl: string | null;
  customerSignatureUrl: string | null;
  signedByName: string;
}

const STATUS_OPTIONS: Array<{ id: FieldStaffStatus; label: string }> = [
  { id: 'standby', label: 'Standby' },
  { id: 'en_route', label: 'En Route' },
  { id: 'on_site', label: 'On Site' },
  { id: 'offline', label: 'Off Shift' },
];

const JOB_NEXT_LABEL: Record<FieldJobStatus, string> = {
  assigned: 'Assigned',
  en_route: 'En Route',
  on_site: 'On Site',
  resolved: 'Resolved',
};

function compressPhotoFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read photo file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Selected file is not a valid image.'));
      img.onload = () => {
        const maxW = 720;
        const scale = img.width > maxW ? maxW / img.width : 1;
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas unavailable for image compression.'));
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.72));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

function SignaturePad({
  value,
  onChange,
}: {
  value: string | null;
  onChange: (dataUrl: string | null) => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef(false);

  const getPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const scaleX = e.currentTarget.width / rect.width;
    const scaleY = e.currentTarget.height / rect.height;
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  };

  const handleDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const ctx = e.currentTarget.getContext('2d');
    if (!ctx) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const { x, y } = getPoint(e);
    ctx.strokeStyle = '#67e8f9';
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(x, y);
    drawingRef.current = true;
  };

  const handleMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current) return;
    const ctx = e.currentTarget.getContext('2d');
    if (!ctx) return;
    const { x, y } = getPoint(e);
    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const handleUp = () => {
    if (!drawingRef.current) return;
    drawingRef.current = false;
    const canvas = canvasRef.current;
    if (canvas) {
      onChange(canvas.toDataURL('image/png'));
    }
  };

  const clearPad = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (canvas && ctx) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
    onChange(null);
  };

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-[11px] text-slate-400">
        <span className="inline-flex items-center gap-1">
          <PenTool className="h-3 w-3 text-cyan-300" />
          Customer digital signature
        </span>
        <button
          type="button"
          onClick={clearPad}
          className="inline-flex items-center gap-1 text-[11px] text-slate-400 hover:text-slate-200"
        >
          <Trash2 className="h-3 w-3" />
          Clear
        </button>
      </div>
      <div className="relative overflow-hidden rounded-lg border border-slate-400/20 bg-slate-950">
        <canvas
          ref={canvasRef}
          width={420}
          height={120}
          onPointerDown={handleDown}
          onPointerMove={handleMove}
          onPointerUp={handleUp}
          onPointerCancel={handleUp}
          className="h-[104px] w-full touch-none cursor-crosshair"
        />
        {!value && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center text-[11px] text-slate-600">
            Sign here with finger or stylus
          </div>
        )}
      </div>
      {value && (
        <div className="text-[10px] text-emerald-300">Signature captured (ready to save).</div>
      )}
    </div>
  );
}

export function FieldMobileApp({ token }: FieldMobileAppProps) {
  const [tab, setTab] = useState<MobileTab>('jobs');
  const [member, setMember] = useState<FieldStaffMember | null>(null);
  const [jobs, setJobs] = useState<FieldJob[]>([]);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // Stock draft
  const [fiberStock, setFiberStock] = useState(0);
  const [onuStock, setOnuStock] = useState(0);
  const [splitterStock, setSplitterStock] = useState(0);

  // Check-in form
  const [shiftStatus, setShiftStatus] = useState<FieldStaffStatus>('on_site');
  const [landmark, setLandmark] = useState('');
  const [note, setNote] = useState('');
  const [gpsLoading, setGpsLoading] = useState(false);
  const [coords, setCoords] = useState<{ lat: number; lng: number; accuracyM: number } | null>(null);

  // Job inline drafts (including photo proof & digital signature)
  const [jobDrafts, setJobDrafts] = useState<Record<string, JobDraft>>({});

  const loadSession = useCallback(async () => {
    setLoading(true);
    setAuthError(null);
    try {
      const res = await fetch('/api/field/session', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data?.error || 'This mobile link is invalid or expired.');
        setMember(null);
        return;
      }
      const m = data.member as FieldStaffMember;
      const list = (data.jobs ?? []) as FieldJob[];
      setMember(m);
      setJobs(list);
      setShiftStatus(m.status);
      setLandmark(m.lastLandmark || '');
      setFiberStock(m.spareFiberMeters);
      setOnuStock(m.spareOnuCount);
      setSplitterStock(m.spareSplitters);
      const drafts: Record<string, JobDraft> = {};
      list.forEach((j) => {
        drafts[j.id] = {
          fiberUsedM: j.fiberUsedM,
          onusUsed: j.onusUsed,
          splittersUsed: j.splittersUsed,
          completionNote: j.completionNote,
          beforePhotoUrl: j.beforePhotoUrl ?? null,
          afterPhotoUrl: j.afterPhotoUrl ?? null,
          customerSignatureUrl: j.customerSignatureUrl ?? null,
          signedByName: j.signedByName ?? '',
        };
      });
      setJobDrafts(drafts);
    } catch {
      setAuthError('Unable to reach NetCore Jarvis server. Check your mobile data connection.');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    void loadSession();
  }, [loadSession]);

  const sendCheckIn = async (overrideCoords?: { lat: number; lng: number; accuracyM: number }) => {
    setBusy(true);
    setNotice(null);
    try {
      const activeCoords = overrideCoords ?? coords;
      const res = await fetch('/api/field/mobile/checkin', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          lat: activeCoords?.lat,
          lng: activeCoords?.lng,
          accuracyM: activeCoords?.accuracyM,
          landmark: landmark.trim(),
          status: shiftStatus,
          note: note.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Check-in failed.');
      setMember(data.member);
      setNote('');
      setNotice('Live status & GPS breadcrumb synced with Command Center.');
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Unable to send check-in.');
    } finally {
      setBusy(false);
    }
  };

  const handleShareGps = () => {
    if (!navigator.geolocation) {
      setNotice('GPS is unavailable on this browser. Enter a landmark note and tap Check In.');
      return;
    }
    setGpsLoading(true);
    setNotice(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const next = {
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          accuracyM: Math.round(pos.coords.accuracy),
        };
        setCoords(next);
        setGpsLoading(false);
        void sendCheckIn(next);
      },
      (err) => {
        setGpsLoading(false);
        setNotice(
          err.code === err.PERMISSION_DENIED
            ? 'Location permission denied. Type your landmark below and tap Check In.'
            : 'Could not lock GPS right now. Enter a landmark below and tap Check In.'
        );
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handlePhotoPick = async (
    jobId: string,
    field: 'beforePhotoUrl' | 'afterPhotoUrl',
    file: File | undefined
  ) => {
    if (!file) return;
    try {
      const dataUrl = await compressPhotoFile(file);
      setJobDrafts((prev) => {
        const current = prev[jobId];
        if (!current) return prev;
        return { ...prev, [jobId]: { ...current, [field]: dataUrl } };
      });
      setNotice(`${field === 'beforePhotoUrl' ? 'Before' : 'After'} photo attached. Tap Save Job Update.`);
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Could not attach photo.');
    }
  };

  const handleUpdateJob = async (job: FieldJob, nextStatus: FieldJobStatus) => {
    const draft = jobDrafts[job.id] ?? {
      fiberUsedM: job.fiberUsedM,
      onusUsed: job.onusUsed,
      splittersUsed: job.splittersUsed,
      completionNote: job.completionNote,
      beforePhotoUrl: job.beforePhotoUrl ?? null,
      afterPhotoUrl: job.afterPhotoUrl ?? null,
      customerSignatureUrl: job.customerSignatureUrl ?? null,
      signedByName: job.signedByName ?? '',
    };
    setBusy(true);
    setNotice(null);
    try {
      const res = await fetch('/api/field/mobile/job', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          jobId: job.id,
          status: nextStatus,
          fiberUsedM: draft.fiberUsedM,
          onusUsed: draft.onusUsed,
          splittersUsed: draft.splittersUsed,
          completionNote: draft.completionNote,
          beforePhotoUrl: draft.beforePhotoUrl,
          afterPhotoUrl: draft.afterPhotoUrl,
          customerSignatureUrl: draft.customerSignatureUrl,
          signedByName: draft.signedByName,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Job update failed.');
      setMember(data.member);
      setJobs(data.jobs);
      setFiberStock(data.member.spareFiberMeters);
      setOnuStock(data.member.spareOnuCount);
      setSplitterStock(data.member.spareSplitters);
      setShiftStatus(data.member.status);
      setNotice(`Saved "${job.title}" → ${JOB_NEXT_LABEL[nextStatus]}.`);
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Unable to update job.');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveStock = async () => {
    setBusy(true);
    setNotice(null);
    try {
      const res = await fetch('/api/field/mobile/stock', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          spareFiberMeters: fiberStock,
          spareOnuCount: onuStock,
          spareSplitters: splitterStock,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Stock update failed.');
      setMember(data.member);
      setNotice('Spare kit stock synced to Operations.');
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Unable to save stock.');
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#050A14] p-6 text-slate-200">
        <p className="text-sm">Connecting to NetCore Field Dispatch…</p>
      </div>
    );
  }

  if (authError || !member) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#050A14] p-6 text-slate-100">
        <div className="w-full max-w-sm rounded-xl border border-red-500/40 bg-[#080f1d] p-6 text-center space-y-3">
          <ShieldAlert className="mx-auto h-8 w-8 text-red-300" />
          <h1 className="font-display text-lg font-bold">Mobile Link Unavailable</h1>
          <p className="text-xs leading-relaxed text-slate-300">{authError}</p>
          <p className="text-[11px] text-slate-400">
            Ask your supervisor to generate a fresh technician link inside NetCore Jarvis Settings.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#050A14] text-slate-100 pb-20">
      {/* Compact Header */}
      <header className="sticky top-0 z-20 flex items-center justify-between gap-3 border-b border-slate-400/15 bg-[#050A14]/95 px-4 py-3">
        <div className="min-w-0">
          <div className="font-display text-sm font-bold tracking-wide text-slate-50 truncate">
            {member.unitCode} · {member.name}
          </div>
          <div className="text-[11px] text-cyan-300 truncate">
            {member.assignedZone} · {member.status.replace('_', ' ')}
          </div>
        </div>
        <button
          type="button"
          onClick={() => void loadSession()}
          aria-label="Refresh jobs"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-400/20 bg-[#080f1d] text-slate-200"
        >
          <RefreshCw className="h-4 w-4" />
        </button>
      </header>

      {notice && (
        <div className="mx-4 mt-3 rounded-lg border border-cyan-400/35 bg-cyan-950/35 px-3.5 py-2.5 text-xs text-cyan-100">
          {notice}
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 space-y-4 p-4">
        {tab === 'jobs' && (
          <div className="space-y-3">
            {jobs.length === 0 ? (
              <div className="rounded-xl border border-slate-400/15 bg-[#080f1d] p-6 text-center text-xs text-slate-400">
                No jobs assigned right now. Tap Check-In to update your live status.
              </div>
            ) : (
              jobs.map((job) => {
                const draft: JobDraft = jobDrafts[job.id] ?? {
                  fiberUsedM: job.fiberUsedM,
                  onusUsed: job.onusUsed,
                  splittersUsed: job.splittersUsed,
                  completionNote: job.completionNote,
                  beforePhotoUrl: job.beforePhotoUrl ?? null,
                  afterPhotoUrl: job.afterPhotoUrl ?? null,
                  customerSignatureUrl: job.customerSignatureUrl ?? null,
                  signedByName: job.signedByName ?? '',
                };
                const setDraft = (patch: Partial<JobDraft>) =>
                  setJobDrafts((prev) => ({ ...prev, [job.id]: { ...draft, ...patch } }));

                return (
                  <div
                    key={job.id}
                    className="rounded-xl border border-slate-400/15 bg-[#080f1d] p-4 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h2 className="font-display text-sm font-semibold text-slate-50">
                          {job.title}
                        </h2>
                        <p className="mt-0.5 text-xs text-slate-400">{job.location}</p>
                      </div>
                      <span
                        className={`text-[11px] font-medium shrink-0 capitalize ${
                          job.priority === 'critical'
                            ? 'text-red-300'
                            : job.priority === 'high'
                              ? 'text-amber-300'
                              : 'text-cyan-300'
                        }`}
                      >
                        {job.priority}
                      </span>
                    </div>

                    {/* Status Buttons */}
                    <div className="grid grid-cols-3 gap-2">
                      {(['en_route', 'on_site', 'resolved'] as const).map((st) => (
                        <button
                          key={st}
                          type="button"
                          disabled={busy}
                          onClick={() => void handleUpdateJob(job, st)}
                          className={`min-h-[44px] rounded-lg border text-xs font-medium transition-colors ${
                            job.status === st
                              ? st === 'resolved'
                                ? 'border-emerald-400 bg-emerald-500/20 text-emerald-100'
                                : 'border-cyan-400 bg-cyan-500/20 text-cyan-100'
                              : 'border-slate-400/20 bg-slate-900/70 text-slate-300'
                          }`}
                        >
                          {JOB_NEXT_LABEL[st]}
                        </button>
                      ))}
                    </div>

                    {/* Materials Used */}
                    <div className="grid grid-cols-3 gap-2 text-[11px] text-slate-400">
                      <label className="flex flex-col gap-1">
                        Fiber used (m)
                        <input
                          type="number"
                          min={0}
                          value={draft.fiberUsedM}
                          onChange={(e) => setDraft({ fiberUsedM: Math.max(0, Number(e.target.value)) })}
                          className="h-10 rounded-lg border border-slate-400/20 bg-slate-950 px-2.5 font-mono text-xs text-slate-100"
                        />
                      </label>
                      <label className="flex flex-col gap-1">
                        ONUs used
                        <input
                          type="number"
                          min={0}
                          value={draft.onusUsed}
                          onChange={(e) => setDraft({ onusUsed: Math.max(0, Number(e.target.value)) })}
                          className="h-10 rounded-lg border border-slate-400/20 bg-slate-950 px-2.5 font-mono text-xs text-slate-100"
                        />
                      </label>
                      <label className="flex flex-col gap-1">
                        Splitters
                        <input
                          type="number"
                          min={0}
                          value={draft.splittersUsed}
                          onChange={(e) => setDraft({ splittersUsed: Math.max(0, Number(e.target.value)) })}
                          className="h-10 rounded-lg border border-slate-400/20 bg-slate-950 px-2.5 font-mono text-xs text-slate-100"
                        />
                      </label>
                    </div>

                    {/* Before / After Splice Photo Proof (#13) */}
                    <div className="grid grid-cols-2 gap-2">
                      {(
                        [
                          ['beforePhotoUrl', 'Before photo'],
                          ['afterPhotoUrl', 'After photo'],
                        ] as const
                      ).map(([key, label]) => {
                        const preview = draft[key];
                        return (
                          <div
                            key={key}
                            className="flex flex-col gap-1.5 rounded-lg border border-slate-400/15 bg-slate-950/70 p-2"
                          >
                            <div className="flex items-center justify-between text-[11px] text-slate-400">
                              <span>{label}</span>
                              {preview && (
                                <button
                                  type="button"
                                  onClick={() => setDraft({ [key]: null })}
                                  className="text-red-300"
                                >
                                  Remove
                                </button>
                              )}
                            </div>
                            {preview ? (
                              <img
                                src={preview}
                                alt={label}
                                className="h-20 w-full rounded object-cover"
                              />
                            ) : (
                              <label className="flex min-h-[44px] cursor-pointer items-center justify-center gap-1.5 rounded border border-dashed border-slate-400/25 text-[11px] text-cyan-200">
                                <Camera className="h-3.5 w-3.5" />
                                Upload
                                <input
                                  type="file"
                                  accept="image/*"
                                  capture="environment"
                                  className="sr-only"
                                  onChange={(e) =>
                                    void handlePhotoPick(job.id, key, e.target.files?.[0])
                                  }
                                />
                              </label>
                            )}
                          </div>
                        );
                      })}
                    </div>

                    <label className="flex flex-col gap-1 text-[11px] text-slate-400">
                      Completion / splice note
                      <textarea
                        rows={2}
                        value={draft.completionNote}
                        onChange={(e) => setDraft({ completionNote: e.target.value })}
                        placeholder="RX dBm reading, splice repair note, customer confirmed online…"
                        className="rounded-lg border border-slate-400/20 bg-slate-950 px-3 py-2 text-xs text-slate-100"
                      />
                    </label>

                    {/* Customer Digital Signature (#14) */}
                    <div className="space-y-2 border-t border-slate-400/10 pt-2.5">
                      <input
                        type="text"
                        value={draft.signedByName}
                        onChange={(e) => setDraft({ signedByName: e.target.value })}
                        placeholder="Signed by (Customer name)"
                        className="h-10 w-full rounded-lg border border-slate-400/20 bg-slate-950 px-3 text-xs text-slate-100"
                      />
                      <SignaturePad
                        value={draft.customerSignatureUrl}
                        onChange={(sig) => setDraft({ customerSignatureUrl: sig })}
                      />
                    </div>

                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void handleUpdateJob(job, job.status)}
                      className="inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-lg bg-cyan-500 text-xs font-semibold text-slate-950 disabled:opacity-50"
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      Save Job Update
                    </button>
                  </div>
                );
              })
            )}
          </div>
        )}

        {tab === 'stock' && (
          <div className="rounded-xl border border-slate-400/15 bg-[#080f1d] p-4 space-y-4">
            <h2 className="font-display text-sm font-semibold text-slate-100">
              Vehicle / Kit Spare Stock
            </h2>
            <p className="text-xs text-slate-400">
              Updates here sync directly with NetCore Settings and ERP dispatch monitoring.
            </p>
            <div className="space-y-3">
              <label className="flex flex-col gap-1 text-xs text-slate-300">
                Spare ADSS Fiber (meters)
                <input
                  type="number"
                  min={0}
                  value={fiberStock}
                  onChange={(e) => setFiberStock(Math.max(0, Number(e.target.value)))}
                  className="h-11 rounded-lg border border-slate-400/20 bg-slate-950 px-3 font-mono text-sm text-slate-100"
                />
              </label>
              <label className="flex flex-col gap-1 text-xs text-slate-300">
                Spare Dual-Band ONUs
                <input
                  type="number"
                  min={0}
                  value={onuStock}
                  onChange={(e) => setOnuStock(Math.max(0, Number(e.target.value)))}
                  className="h-11 rounded-lg border border-slate-400/20 bg-slate-950 px-3 font-mono text-sm text-slate-100"
                />
              </label>
              <label className="flex flex-col gap-1 text-xs text-slate-300">
                Spare Optical Splitters
                <input
                  type="number"
                  min={0}
                  value={splitterStock}
                  onChange={(e) => setSplitterStock(Math.max(0, Number(e.target.value)))}
                  className="h-11 rounded-lg border border-slate-400/20 bg-slate-950 px-3 font-mono text-sm text-slate-100"
                />
              </label>
            </div>
            <button
              type="button"
              disabled={busy}
              onClick={() => void handleSaveStock()}
              className="min-h-[44px] w-full rounded-lg bg-cyan-500 text-xs font-semibold text-slate-950 disabled:opacity-50"
            >
              Sync Stock to HQ
            </button>
          </div>
        )}

        {tab === 'checkin' && (
          <div className="rounded-xl border border-slate-400/15 bg-[#080f1d] p-4 space-y-4">
            <h2 className="font-display text-sm font-semibold text-slate-100">
              Live GPS Check-In
            </h2>

            <button
              type="button"
              disabled={busy || gpsLoading}
              onClick={handleShareGps}
              className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-lg bg-cyan-500 text-sm font-semibold text-slate-950 disabled:opacity-50"
            >
              <LocateFixed className="h-4 w-4" />
              {gpsLoading ? 'Locking GPS…' : 'Share Live GPS Now'}
            </button>

            {(coords || (member.lastLat !== null && member.lastLng !== null)) && (
              <div className="rounded-lg border border-slate-400/15 bg-slate-950 px-3 py-2 font-mono text-xs tabular-nums text-cyan-200">
                Last fix: {(coords?.lat ?? member.lastLat)?.toFixed(5)},{' '}
                {(coords?.lng ?? member.lastLng)?.toFixed(5)} (±
                {coords?.accuracyM ?? member.lastAccuracyM ?? 0}m)
              </div>
            )}

            <div className="grid grid-cols-2 gap-2">
              {STATUS_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setShiftStatus(opt.id)}
                  className={`min-h-[44px] rounded-lg border text-xs font-medium ${
                    shiftStatus === opt.id
                      ? 'border-cyan-400 bg-cyan-500/20 text-cyan-100'
                      : 'border-slate-400/20 bg-slate-900/70 text-slate-300'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <label className="flex flex-col gap-1 text-xs text-slate-300">
              Landmark / Street (manual fallback)
              <input
                type="text"
                value={landmark}
                onChange={(e) => setLandmark(e.target.value)}
                placeholder="e.g. Tinkune Ring Road Pole #12"
                className="h-11 rounded-lg border border-slate-400/20 bg-slate-950 px-3 text-xs text-slate-100"
              />
            </label>

            <label className="flex flex-col gap-1 text-xs text-slate-300">
              Field status note
              <textarea
                rows={2}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Traffic delay, weather note, or safety update…"
                className="rounded-lg border border-slate-400/20 bg-slate-950 px-3 py-2 text-xs text-slate-100"
              />
            </label>

            <button
              type="button"
              disabled={busy}
              onClick={() => void sendCheckIn()}
              className="min-h-[44px] w-full rounded-lg border border-cyan-400/45 bg-cyan-500/15 text-xs font-semibold text-cyan-100 disabled:opacity-50"
            >
              Send Manual Check-In
            </button>
          </div>
        )}
      </main>

      {/* Compact Touch-First Bottom Navigation */}
      <nav className="fixed right-0 bottom-0 left-0 z-20 grid grid-cols-3 border-t border-slate-400/15 bg-[#050A14]/95">
        {(
          [
            ['jobs', 'Jobs', ClipboardList],
            ['stock', 'Stock', Package],
            ['checkin', 'Check-In', LocateFixed],
          ] as const
        ).map(([id, label, Icon]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`flex min-h-[56px] flex-col items-center justify-center gap-1 text-[11px] font-medium ${
              tab === id ? 'text-cyan-300' : 'text-slate-400'
            }`}
          >
            <Icon className="h-4 w-4" />
            {label}
          </button>
        ))}
      </nav>
    </div>
  );
}
