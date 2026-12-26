import { useState } from 'react';
import type { User } from 'firebase/auth';
import {
  Download,
  Upload,
  RotateCcw,
  RefreshCw,
  Plus,
  Trash2,
  Play,
  LogOut,
  ExternalLink,
} from 'lucide-react';
import { DEPARTMENTS, TOOL_LABELS } from '../data/businessOsData';
import {
  getSpreadsheetMetadata,
  listDriveFiles,
  listRecentGmail,
  readSheetValues,
  WorkspaceApiError,
  type DriveFileSummary,
  type GmailMessageSummary,
  type SheetMetadata,
} from '../services/googleAuth';
import type {
  ApprovalRequest,
  AutomationRule,
  DepartmentId,
  ToolConnector,
} from '../types';

interface ToolsViewProps {
  user: User | null;
  accessToken: string | null;
  isCheckingAuth: boolean;
  isSigningIn: boolean;
  authNotice: string | null;
  onGoogleSignIn: () => void;
  onGoogleLogout: () => void;
  onTokenExpired: () => void;
  connectors: ToolConnector[];
  automationRules: AutomationRule[];
  onAddConnector: (connector: ToolConnector) => void;
  onDeleteConnector: (id: string) => void;
  onUpdateConnector: (id: string, patch: Partial<ToolConnector>) => void;
  onToggleRule: (id: string) => void;
  onQueueApproval: (req: Omit<ApprovalRequest, 'id' | 'status' | 'createdAt'>) => void;
  onExportSnapshot: () => void;
  onImportSnapshot: (file: File) => void;
  onResetOs: () => void;
}

type ToolTab = 'workspace' | 'connectors' | 'automation';

export function ToolsView({
  user,
  accessToken,
  isCheckingAuth,
  isSigningIn,
  authNotice,
  onGoogleSignIn,
  onGoogleLogout,
  onTokenExpired,
  connectors,
  automationRules,
  onAddConnector,
  onDeleteConnector,
  onUpdateConnector,
  onToggleRule,
  onQueueApproval,
  onExportSnapshot,
  onImportSnapshot,
  onResetOs,
}: ToolsViewProps) {
  const [tab, setTab] = useState<ToolTab>('workspace');

  // Google Workspace live state (never seeded with fake data)
  const [gmailLoading, setGmailLoading] = useState(false);
  const [gmailMessages, setGmailMessages] = useState<GmailMessageSummary[]>([]);
  const [gmailError, setGmailError] = useState<string | null>(null);
  const [gmailLoaded, setGmailLoaded] = useState(false);

  const [driveLoading, setDriveLoading] = useState(false);
  const [driveFiles, setDriveFiles] = useState<DriveFileSummary[]>([]);
  const [driveError, setDriveError] = useState<string | null>(null);
  const [driveLoaded, setDriveLoaded] = useState(false);

  const [sheetIdInput, setSheetIdInput] = useState('');
  const [sheetMeta, setSheetMeta] = useState<SheetMetadata | null>(null);
  const [selectedSheetTab, setSelectedSheetTab] = useState('');
  const [sheetRows, setSheetRows] = useState<string[][]>([]);
  const [sheetLoading, setSheetLoading] = useState(false);
  const [sheetError, setSheetError] = useState<string | null>(null);

  // Approval-gated Workspace action composer
  const [emailTo, setEmailTo] = useState('');
  const [emailSubject, setEmailSubject] = useState('');
  const [emailBody, setEmailBody] = useState('');
  const [rowText, setRowText] = useState('');
  const [driveFileName, setDriveFileName] = useState('netcore-executive-report.txt');
  const [driveContent, setDriveContent] = useState('');
  const [queuedNotice, setQueuedNotice] = useState<string | null>(null);

  // Custom REST / Webhook connector form state
  const [newName, setNewName] = useState('');
  const [newCategory, setNewCategory] = useState<'webhook' | 'rest' | 'isp'>('webhook');
  const [newUrl, setNewUrl] = useState('');
  const [newMethod, setNewMethod] = useState<'GET' | 'POST' | 'PUT'>('POST');
  const [newPayload, setNewPayload] = useState('{\n  "source": "NetCore Jarvis",\n  "event": "test"\n}');
  const [newDepts, setNewDepts] = useState<DepartmentId[]>(['network_noc']);
  const [testingId, setTestingId] = useState<string | null>(null);
  const [testResult, setTestResult] = useState<{ id: string; text: string; ok: boolean } | null>(null);

  const handleWsError = (err: unknown, setter: (m: string) => void) => {
    if (err instanceof WorkspaceApiError && err.status === 401) {
      onTokenExpired();
      setter('Your Google session expired. Please sign in again.');
      return;
    }
    setter(err instanceof Error ? err.message : 'Unable to reach Google Workspace API.');
  };

  const loadGmail = async () => {
    if (!accessToken) return;
    setGmailLoading(true);
    setGmailError(null);
    try {
      const msgs = await listRecentGmail(accessToken, 8);
      setGmailMessages(msgs);
      setGmailLoaded(true);
    } catch (err) {
      handleWsError(err, setGmailError);
    } finally {
      setGmailLoading(false);
    }
  };

  const loadDrive = async () => {
    if (!accessToken) return;
    setDriveLoading(true);
    setDriveError(null);
    try {
      const files = await listDriveFiles(accessToken, 10);
      setDriveFiles(files);
      setDriveLoaded(true);
    } catch (err) {
      handleWsError(err, setDriveError);
    } finally {
      setDriveLoading(false);
    }
  };

  const loadSheet = async () => {
    if (!accessToken || !sheetIdInput.trim()) return;
    setSheetLoading(true);
    setSheetError(null);
    try {
      const id = sheetIdInput.trim().match(/\/d\/([a-zA-Z0-9-_]+)/)?.[1] ?? sheetIdInput.trim();
      const meta = await getSpreadsheetMetadata(accessToken, id);
      setSheetMeta(meta);
      const firstTab = meta.sheets[0] ?? '';
      setSelectedSheetTab(firstTab);
      if (firstTab) {
        const rows = await readSheetValues(accessToken, id, firstTab);
        setSheetRows(rows);
      } else {
        setSheetRows([]);
      }
    } catch (err) {
      handleWsError(err, setSheetError);
    } finally {
      setSheetLoading(false);
    }
  };

  const switchSheetTab = async (tabName: string) => {
    if (!accessToken || !sheetMeta) return;
    setSelectedSheetTab(tabName);
    setSheetLoading(true);
    setSheetError(null);
    try {
      const rows = await readSheetValues(accessToken, sheetMeta.spreadsheetId, tabName);
      setSheetRows(rows);
    } catch (err) {
      handleWsError(err, setSheetError);
    } finally {
      setSheetLoading(false);
    }
  };

  const runConnectorTest = async (connector: ToolConnector) => {
    setTestingId(connector.id);
    setTestResult(null);
    try {
      const res = await fetch('/api/connector/execute', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          url: connector.url,
          method: connector.method,
          payload: connector.method !== 'GET' ? connector.samplePayload : undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || `Request failed (${res.status})`);
      }
      const statusLabel = `${data.status} ${data.statusText || ''}`.trim();
      onUpdateConnector(connector.id, {
        lastStatus: statusLabel,
        lastTestedAt: new Date().toTimeString().slice(0, 8),
      });
      setTestResult({
        id: connector.id,
        ok: Boolean(data.ok),
        text: `${statusLabel} — ${String(data.bodyPreview || '').slice(0, 420)}`,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Connector test failed.';
      onUpdateConnector(connector.id, { lastStatus: `Error: ${msg.slice(0, 48)}` });
      setTestResult({ id: connector.id, ok: false, text: msg });
    } finally {
      setTestingId(null);
    }
  };

  return (
    <div className="fixed inset-0 top-[56px] z-10 overflow-y-auto bg-[#050A14] pb-44 hud-scroll">
      <div className="mx-auto max-w-[1280px] px-5 py-6 md:px-8">
        {/* Header */}
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-400/15 pb-5">
          <div>
            <h1 className="font-display text-2xl font-bold tracking-tight text-slate-50">
              System Tools & Connectors
            </h1>
            <p className="mt-1 text-sm text-slate-400">
              Google Workspace · Custom REST & Webhooks · ISP Network Tools & Automation Rules
            </p>
          </div>

          <div className="flex items-center gap-1 rounded-lg border border-slate-400/15 bg-[#080f1d] p-1">
            {(
              [
                ['workspace', 'Google Workspace'],
                ['connectors', 'REST & Webhooks'],
                ['automation', 'Rules & Storage'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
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

        {queuedNotice && (
          <div className="mt-4 rounded-lg border border-cyan-500/40 bg-cyan-950/30 px-4 py-2.5 text-xs text-cyan-100">
            {queuedNotice}
          </div>
        )}

        {/* TAB 1: GOOGLE WORKSPACE */}
        {tab === 'workspace' && (
          <div className="mt-6">
            {isCheckingAuth ? (
              <div className="rounded-xl border border-slate-400/15 bg-[#080f1d] p-10 text-center text-sm text-slate-400">
                Checking Google Workspace session…
              </div>
            ) : !user || !accessToken ? (
              <div className="mx-auto max-w-lg rounded-xl border border-slate-400/20 bg-[#080f1d] p-8 text-center">
                <h2 className="font-display text-lg font-semibold text-slate-50">
                  Connect Google Workspace
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-slate-400">
                  Sign in to give your CEO, CTO, COO, CMO, and CFO agents permission to read
                  Gmail messages, browse Google Drive files, and inspect Google Sheets. Every
                  email send, row append, or file creation always waits for your approval first.
                </p>

                {authNotice && (
                  <p className="mt-4 rounded-lg border border-amber-500/40 bg-amber-950/40 px-3 py-2 text-xs text-amber-200">
                    {authNotice}
                  </p>
                )}

                <button
                  type="button"
                  onClick={onGoogleSignIn}
                  disabled={isSigningIn}
                  className="mt-6 inline-flex items-center gap-3 rounded-md border border-slate-300/30 bg-white px-5 py-2.5 text-sm font-medium text-slate-900 shadow-sm transition-colors hover:bg-slate-100 disabled:opacity-60"
                >
                  <svg
                    version="1.1"
                    xmlns="http://www.w3.org/2000/svg"
                    viewBox="0 0 48 48"
                    className="h-5 w-5"
                    aria-hidden="true"
                  >
                    <path
                      fill="#EA4335"
                      d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
                    />
                    <path
                      fill="#4285F4"
                      d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
                    />
                    <path
                      fill="#34A853"
                      d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
                    />
                  </svg>
                  <span>{isSigningIn ? 'Signing in…' : 'Sign in with Google'}</span>
                </button>
              </div>
            ) : (
              <div className="space-y-6">
                {/* Connected Account Strip */}
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-400/15 bg-[#080f1d] px-4 py-3 text-xs">
                  <div>
                    <span className="text-slate-400">Connected as </span>
                    <span className="font-medium text-slate-100">
                      {user.displayName || user.email}
                    </span>
                    <span className="mx-2 text-slate-600">·</span>
                    <span className="text-cyan-300">Gmail, Sheets & Drive active</span>
                  </div>
                  <button
                    type="button"
                    onClick={onGoogleLogout}
                    className="inline-flex items-center gap-1.5 rounded-md border border-slate-400/20 px-3 py-1.5 text-xs text-slate-300 hover:border-red-400/50 hover:text-red-200"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    Sign Out
                  </button>
                </div>

                {/* Live Gmail & Drive Grid */}
                <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
                  {/* Gmail Panel */}
                  <div className="rounded-lg border border-slate-400/15 bg-[#080f1d] p-5">
                    <div className="flex items-center justify-between">
                      <h2 className="font-display text-sm font-semibold text-slate-100">
                        Gmail Inbox (Live)
                      </h2>
                      <button
                        type="button"
                        onClick={loadGmail}
                        disabled={gmailLoading}
                        className="inline-flex items-center gap-1.5 rounded-md border border-slate-400/20 px-2.5 py-1 text-[11px] font-medium text-slate-200 hover:border-cyan-400/50"
                      >
                        <RefreshCw className={`h-3 w-3 ${gmailLoading ? 'animate-spin' : ''}`} />
                        {gmailLoaded ? 'Refresh' : 'Load Emails'}
                      </button>
                    </div>

                    {gmailError && (
                      <p className="mt-3 text-xs text-red-300">{gmailError}</p>
                    )}

                    <div className="mt-3 divide-y divide-slate-400/10 max-h-60 overflow-y-auto hud-scroll">
                      {!gmailLoaded && !gmailLoading && (
                        <p className="py-6 text-center text-xs text-slate-400">
                          Click Load Emails to read recent messages from your inbox.
                        </p>
                      )}
                      {gmailLoading && (
                        <div className="space-y-2 py-2">
                          <div className="h-10 rounded bg-slate-800/60" />
                          <div className="h-10 rounded bg-slate-800/60" />
                          <div className="h-10 rounded bg-slate-800/60" />
                        </div>
                      )}
                      {gmailLoaded && !gmailLoading && gmailMessages.length === 0 && (
                        <p className="py-6 text-center text-xs text-slate-400">
                          No messages found in your inbox.
                        </p>
                      )}
                      {gmailMessages.map((m) => (
                        <div key={m.id} className="py-2.5">
                          <div className="text-xs font-medium text-slate-100 truncate">
                            {m.subject}
                          </div>
                          <div className="mt-0.5 text-[11px] text-slate-400 truncate">
                            {m.from}
                          </div>
                          <div className="mt-0.5 text-[11px] text-slate-500 line-clamp-1">
                            {m.snippet}
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* Draft Email -> Human Approval Queue */}
                    <div className="mt-4 border-t border-slate-400/15 pt-4 space-y-2">
                      <div className="text-xs font-medium text-slate-200">
                        Draft Email (Queues for Approval)
                      </div>
                      <input
                        type="email"
                        value={emailTo}
                        onChange={(e) => setEmailTo(e.target.value)}
                        placeholder="Recipient email"
                        className="h-8 w-full rounded border border-slate-400/20 bg-slate-900/70 px-2.5 text-xs text-slate-100"
                      />
                      <input
                        type="text"
                        value={emailSubject}
                        onChange={(e) => setEmailSubject(e.target.value)}
                        placeholder="Subject"
                        className="h-8 w-full rounded border border-slate-400/20 bg-slate-900/70 px-2.5 text-xs text-slate-100"
                      />
                      <textarea
                        value={emailBody}
                        onChange={(e) => setEmailBody(e.target.value)}
                        rows={2}
                        placeholder="Message body"
                        className="w-full rounded border border-slate-400/20 bg-slate-900/70 p-2.5 text-xs text-slate-100"
                      />
                      <button
                        type="button"
                        disabled={!emailTo.trim() || !emailSubject.trim() || !emailBody.trim()}
                        onClick={() => {
                          onQueueApproval({
                            title: `Send Gmail: ${emailSubject.trim()}`,
                            agentId: 'AG-36',
                            chiefId: 'coo',
                            tool: 'gmail',
                            riskLevel: 'high',
                            description: `Send email to ${emailTo.trim()} via your connected Gmail account.`,
                            impact: 'External email delivered immediately once approved.',
                            actionType: 'send_gmail',
                            payload: {
                              to: emailTo.trim(),
                              subject: emailSubject.trim(),
                              body: emailBody.trim(),
                            },
                          });
                          setQueuedNotice('Email draft queued in Approvals for your final review.');
                          setEmailTo('');
                          setEmailSubject('');
                          setEmailBody('');
                        }}
                        className="rounded-md bg-cyan-500 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-cyan-400 disabled:opacity-50"
                      >
                        Queue for Approval
                      </button>
                    </div>
                  </div>

                  {/* Drive Panel */}
                  <div className="rounded-lg border border-slate-400/15 bg-[#080f1d] p-5">
                    <div className="flex items-center justify-between">
                      <h2 className="font-display text-sm font-semibold text-slate-100">
                        Google Drive Files (Live)
                      </h2>
                      <button
                        type="button"
                        onClick={loadDrive}
                        disabled={driveLoading}
                        className="inline-flex items-center gap-1.5 rounded-md border border-slate-400/20 px-2.5 py-1 text-[11px] font-medium text-slate-200 hover:border-cyan-400/50"
                      >
                        <RefreshCw className={`h-3 w-3 ${driveLoading ? 'animate-spin' : ''}`} />
                        {driveLoaded ? 'Refresh' : 'List Files'}
                      </button>
                    </div>

                    {driveError && (
                      <p className="mt-3 text-xs text-red-300">{driveError}</p>
                    )}

                    <div className="mt-3 divide-y divide-slate-400/10 max-h-60 overflow-y-auto hud-scroll">
                      {!driveLoaded && !driveLoading && (
                        <p className="py-6 text-center text-xs text-slate-400">
                          Click List Files to inspect your recent Google Drive documents.
                        </p>
                      )}
                      {driveLoading && (
                        <div className="space-y-2 py-2">
                          <div className="h-10 rounded bg-slate-800/60" />
                          <div className="h-10 rounded bg-slate-800/60" />
                        </div>
                      )}
                      {driveLoaded && !driveLoading && driveFiles.length === 0 && (
                        <p className="py-6 text-center text-xs text-slate-400">
                          No files returned from Drive.
                        </p>
                      )}
                      {driveFiles.map((f) => (
                        <div key={f.id} className="flex items-center justify-between gap-2 py-2.5">
                          <div className="min-w-0">
                            <div className="text-xs font-medium text-slate-100 truncate">
                              {f.name}
                            </div>
                            <div className="text-[11px] text-slate-400 truncate">
                              {f.mimeType.replace('application/vnd.google-apps.', '')}
                            </div>
                          </div>
                          {f.webViewLink && (
                            <a
                              href={f.webViewLink}
                              target="_blank"
                              rel="noreferrer"
                              className="shrink-0 inline-flex items-center gap-1 text-[11px] text-cyan-300 hover:text-cyan-200"
                            >
                              Open
                              <ExternalLink className="h-3 w-3" />
                            </a>
                          )}
                        </div>
                      ))}
                    </div>

                    {/* Create Drive Report -> Approval Queue */}
                    <div className="mt-4 border-t border-slate-400/15 pt-4 space-y-2">
                      <div className="text-xs font-medium text-slate-200">
                        Create Executive Report in Drive (Approval Required)
                      </div>
                      <input
                        type="text"
                        value={driveFileName}
                        onChange={(e) => setDriveFileName(e.target.value)}
                        placeholder="File name"
                        className="h-8 w-full rounded border border-slate-400/20 bg-slate-900/70 px-2.5 text-xs text-slate-100"
                      />
                      <textarea
                        value={driveContent}
                        onChange={(e) => setDriveContent(e.target.value)}
                        rows={2}
                        placeholder="Report content (e.g. Daily outage & NTA summary)"
                        className="w-full rounded border border-slate-400/20 bg-slate-900/70 p-2.5 text-xs text-slate-100"
                      />
                      <button
                        type="button"
                        disabled={!driveFileName.trim() || !driveContent.trim()}
                        onClick={() => {
                          onQueueApproval({
                            title: `Save Drive file: ${driveFileName.trim()}`,
                            agentId: 'AG-95',
                            chiefId: 'cfo',
                            tool: 'drive',
                            riskLevel: 'medium',
                            description: `Upload "${driveFileName.trim()}" to your Google Drive.`,
                            impact: 'Creates a new file in your Drive workspace.',
                            actionType: 'create_drive_doc',
                            payload: {
                              name: driveFileName.trim(),
                              content: driveContent.trim(),
                            },
                          });
                          setQueuedNotice('Drive report queued in Approvals.');
                          setDriveContent('');
                        }}
                        className="rounded-md bg-cyan-500 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-cyan-400 disabled:opacity-50"
                      >
                        Queue for Approval
                      </button>
                    </div>
                  </div>
                </div>

                {/* Google Sheets Panel */}
                <div className="rounded-lg border border-slate-400/15 bg-[#080f1d] p-5">
                  <h2 className="font-display text-sm font-semibold text-slate-100">
                    Google Sheets Reader & Row Append
                  </h2>
                  <p className="mt-1 text-xs text-slate-400">
                    Paste any Google Sheet URL or ID to discover its tabs dynamically and read values.
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <input
                      type="text"
                      value={sheetIdInput}
                      onChange={(e) => setSheetIdInput(e.target.value)}
                      placeholder="https://docs.google.com/spreadsheets/d/..."
                      className="h-9 min-w-[260px] flex-1 rounded border border-slate-400/20 bg-slate-900/70 px-3 text-xs text-slate-100"
                    />
                    <button
                      type="button"
                      onClick={loadSheet}
                      disabled={sheetLoading || !sheetIdInput.trim()}
                      className="h-9 rounded bg-cyan-500 px-4 text-xs font-semibold text-slate-950 hover:bg-cyan-400 disabled:opacity-50"
                    >
                      {sheetLoading ? 'Loading…' : 'Load Sheet'}
                    </button>
                  </div>

                  {sheetError && <p className="mt-3 text-xs text-red-300">{sheetError}</p>}

                  {sheetMeta && (
                    <div className="mt-4 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-medium text-slate-100">
                          {sheetMeta.title}
                        </span>
                        <div className="flex flex-wrap gap-1">
                          {sheetMeta.sheets.map((s) => (
                            <button
                              key={s}
                              type="button"
                              onClick={() => switchSheetTab(s)}
                              className={`rounded px-2.5 py-1 text-[11px] font-medium ${
                                selectedSheetTab === s
                                  ? 'bg-cyan-500/20 text-cyan-200'
                                  : 'bg-slate-800/70 text-slate-400 hover:text-white'
                              }`}
                            >
                              {s}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="overflow-x-auto rounded border border-slate-400/15">
                        <table className="w-full text-left text-xs">
                          <tbody className="divide-y divide-slate-400/10">
                            {sheetRows.length === 0 ? (
                              <tr>
                                <td className="p-4 text-center text-slate-400">
                                  No rows found in range A1:H20.
                                </td>
                              </tr>
                            ) : (
                              sheetRows.map((row, rIdx) => (
                                <tr key={rIdx}>
                                  {row.map((cell, cIdx) => (
                                    <td
                                      key={cIdx}
                                      className={`px-3 py-2 text-slate-200 whitespace-nowrap ${
                                        rIdx === 0 ? 'font-semibold bg-slate-900/70' : ''
                                      }`}
                                    >
                                      {cell}
                                    </td>
                                  ))}
                                </tr>
                              ))
                            )}
                          </tbody>
                        </table>
                      </div>

                      <div className="flex flex-wrap gap-2 pt-2">
                        <input
                          type="text"
                          value={rowText}
                          onChange={(e) => setRowText(e.target.value)}
                          placeholder="Comma-separated row values (e.g. Lalitpur, 2.35%, Pending)"
                          className="h-9 min-w-[240px] flex-1 rounded border border-slate-400/20 bg-slate-900/70 px-3 text-xs text-slate-100"
                        />
                        <button
                          type="button"
                          disabled={!rowText.trim() || !selectedSheetTab}
                          onClick={() => {
                            onQueueApproval({
                              title: `Append row to ${sheetMeta.title}`,
                              agentId: 'AG-78',
                              chiefId: 'cfo',
                              tool: 'sheets',
                              riskLevel: 'medium',
                              description: `Append a new row to tab "${selectedSheetTab}".`,
                              impact: 'Modifies your live Google Sheet after confirmation.',
                              actionType: 'append_sheet',
                              payload: {
                                spreadsheetId: sheetMeta.spreadsheetId,
                                sheetTitle: selectedSheetTab,
                                values: rowText.split(',').map((v) => v.trim()),
                              },
                            });
                            setQueuedNotice('Sheet row append queued in Approvals.');
                            setRowText('');
                          }}
                          className="h-9 rounded border border-cyan-400/50 bg-cyan-500/15 px-3 text-xs font-medium text-cyan-200 hover:bg-cyan-500/25 disabled:opacity-50"
                        >
                          Queue Row Append
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 2: CUSTOM REST API & WEBHOOK CONNECTORS */}
        {tab === 'connectors' && (
          <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
            <div className="lg:col-span-7 space-y-3">
              {connectors.map((c) => (
                <div
                  key={c.id}
                  className="rounded-lg border border-slate-400/15 bg-[#080f1d] p-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 text-xs">
                        <span className="font-display text-sm font-semibold text-slate-100">
                          {c.name}
                        </span>
                        <span className="text-slate-500">·</span>
                        <span className="font-mono text-[11px] uppercase text-cyan-300">
                          {c.method} · {c.category}
                        </span>
                      </div>
                      <div className="mt-1 font-mono text-[11px] text-slate-400 truncate">
                        {c.url}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => runConnectorTest(c)}
                        disabled={testingId === c.id}
                        className="inline-flex items-center gap-1 rounded border border-cyan-400/40 bg-cyan-500/10 px-2.5 py-1 text-[11px] font-medium text-cyan-200 hover:bg-cyan-500/20 disabled:opacity-50"
                      >
                        <Play className="h-3 w-3" />
                        {testingId === c.id ? 'Testing…' : 'Test Live'}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onQueueApproval({
                            title: `Execute ${c.name}`,
                            agentId: 'AG-17',
                            chiefId: 'cto',
                            tool: c.category === 'webhook' ? 'webhook' : 'rest',
                            riskLevel: 'high',
                            description: `Send ${c.method} request to ${c.url}.`,
                            impact: 'Triggers an external software tool or webhook endpoint.',
                            actionType: 'execute_webhook',
                            payload: {
                              connectorId: c.id,
                              url: c.url,
                              method: c.method,
                              body: c.samplePayload,
                            },
                          })
                        }
                        className="rounded border border-amber-400/40 bg-amber-500/10 px-2.5 py-1 text-[11px] font-medium text-amber-200 hover:bg-amber-500/20"
                      >
                        Queue Run
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteConnector(c.id)}
                        aria-label={`Delete ${c.name}`}
                        className="rounded border border-slate-400/20 p-1 text-slate-400 hover:border-red-400/50 hover:text-red-300"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                  <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px] text-slate-400">
                    <span>
                      Approval: {c.requiresApproval ? 'Required' : 'Auto-allowed'}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>
                      Last status: <span className="text-slate-300">{c.lastStatus || 'Idle'}</span>
                    </span>
                  </div>
                  {testResult?.id === c.id && (
                    <pre
                      className={`mt-3 overflow-x-auto rounded border p-2.5 font-mono text-[11px] ${
                        testResult.ok
                          ? 'border-cyan-500/30 bg-cyan-950/25 text-cyan-100'
                          : 'border-red-500/30 bg-red-950/30 text-red-200'
                      }`}
                    >
                      {testResult.text}
                    </pre>
                  )}
                </div>
              ))}
            </div>

            {/* Add Connector Form */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!newName.trim() || !newUrl.trim()) return;
                onAddConnector({
                  id: `con-${Date.now()}`,
                  name: newName.trim(),
                  category: newCategory,
                  url: newUrl.trim(),
                  method: newMethod,
                  samplePayload: newPayload,
                  departmentIds: newDepts,
                  requiresApproval: true,
                  enabled: true,
                  lastStatus: 'Not tested yet',
                });
                setNewName('');
                setNewUrl('');
              }}
              className="lg:col-span-5 rounded-lg border border-slate-400/15 bg-[#080f1d] p-5 space-y-3"
            >
              <h2 className="font-display text-sm font-semibold text-slate-100">
                Add Custom Tool Connector
              </h2>
              <p className="text-xs text-slate-400">
                Register any external HTTPS REST API, CRM, Slack/Discord webhook, or ISP bridge.
              </p>
              <input
                type="text"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="Connector name (e.g. MikroTik Billing Webhook)"
                className="h-9 w-full rounded border border-slate-400/20 bg-slate-900/70 px-3 text-xs text-slate-100"
              />
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value as 'webhook' | 'rest' | 'isp')}
                  className="h-9 rounded border border-slate-400/20 bg-slate-900/70 px-2.5 text-xs text-slate-100"
                >
                  <option value="webhook">Webhook</option>
                  <option value="rest">REST API</option>
                  <option value="isp">ISP Bridge</option>
                </select>
                <select
                  value={newMethod}
                  onChange={(e) => setNewMethod(e.target.value as 'GET' | 'POST' | 'PUT')}
                  className="h-9 rounded border border-slate-400/20 bg-slate-900/70 px-2.5 text-xs text-slate-100"
                >
                  <option value="GET">GET</option>
                  <option value="POST">POST</option>
                  <option value="PUT">PUT</option>
                </select>
              </div>
              <input
                type="url"
                value={newUrl}
                onChange={(e) => setNewUrl(e.target.value)}
                placeholder="https://api.yourdomain.com/webhook"
                className="h-9 w-full rounded border border-slate-400/20 bg-slate-900/70 px-3 font-mono text-xs text-slate-100"
              />
              {newMethod !== 'GET' && (
                <textarea
                  value={newPayload}
                  onChange={(e) => setNewPayload(e.target.value)}
                  rows={4}
                  className="w-full rounded border border-slate-400/20 bg-slate-900/70 p-2.5 font-mono text-[11px] text-slate-100"
                />
              )}
              <div>
                <div className="text-[11px] text-slate-400 mb-1.5">Assign Departments</div>
                <div className="flex flex-wrap gap-1.5">
                  {DEPARTMENTS.map((d) => {
                    const active = newDepts.includes(d.id);
                    return (
                      <button
                        key={d.id}
                        type="button"
                        onClick={() =>
                          setNewDepts((prev) =>
                            prev.includes(d.id)
                              ? prev.filter((x) => x !== d.id)
                              : [...prev, d.id]
                          )
                        }
                        className={`rounded border px-2 py-1 text-[11px] ${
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
                disabled={!newName.trim() || !newUrl.trim()}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-md bg-cyan-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-cyan-400 disabled:opacity-50"
              >
                <Plus className="h-3.5 w-3.5" />
                Save Connector
              </button>
            </form>
          </div>
        )}

        {/* TAB 3: AUTOMATION RULES & LOCAL STORAGE MANAGEMENT */}
        {tab === 'automation' && (
          <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
            <div className="lg:col-span-8 rounded-lg border border-slate-400/15 bg-[#080f1d] p-5">
              <h2 className="font-display text-sm font-semibold text-slate-100">
                Agent Automation Rules
              </h2>
              <p className="mt-1 text-xs text-slate-400">
                Control which operational events trigger department sub-agents automatically.
              </p>
              <div className="mt-4 divide-y divide-slate-400/10">
                {automationRules.map((rule) => (
                  <div
                    key={rule.id}
                    className="flex flex-wrap items-center justify-between gap-3 py-3.5"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-medium text-slate-100">{rule.name}</div>
                      <div className="mt-0.5 text-[11px] text-slate-400">
                        {rule.trigger} · {rule.agentId} · {TOOL_LABELS[rule.targetTool]} ·{' '}
                        <span className="text-amber-300">
                          {rule.mode === 'approval' ? 'Require approval' : 'Auto-execute'}
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onToggleRule(rule.id)}
                      className={`rounded-md border px-3 py-1 text-[11px] font-medium ${
                        rule.enabled
                          ? 'border-cyan-400/50 bg-cyan-500/15 text-cyan-200'
                          : 'border-slate-400/20 bg-slate-900 text-slate-400'
                      }`}
                    >
                      {rule.enabled ? 'Active' : 'Paused'}
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-4 rounded-lg border border-slate-400/15 bg-[#080f1d] p-5 space-y-3">
              <h2 className="font-display text-sm font-semibold text-slate-100">
                Local Business OS Snapshot
              </h2>
              <p className="text-xs leading-relaxed text-slate-400">
                Your 99-agent permissions, CMS/ERP records, connectors, and approval audit logs
                are stored locally in this browser. Export backups anytime.
              </p>
              <button
                type="button"
                onClick={onExportSnapshot}
                className="inline-flex w-full items-center justify-center gap-2 rounded-md border border-slate-400/25 bg-slate-900/70 px-3 py-2 text-xs font-medium text-slate-100 hover:border-cyan-400/50"
              >
                <Download className="h-3.5 w-3.5" />
                Export JSON Backup
              </button>
              <label className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-md border border-slate-400/25 bg-slate-900/70 px-3 py-2 text-xs font-medium text-slate-100 hover:border-cyan-400/50">
                <Upload className="h-3.5 w-3.5" />
                Import JSON Backup
                <input
                  type="file"
                  accept="application/json"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) onImportSnapshot(file);
                    e.target.value = '';
                  }}
                />
              </label>
              <button
                type="button"
                onClick={onResetOs}
                className="inline-flex w-full items-center justify-center gap-2 rounded-md border border-red-400/40 bg-red-500/10 px-3 py-2 text-xs font-medium text-red-200 hover:bg-red-500/20"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset to Defaults
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
