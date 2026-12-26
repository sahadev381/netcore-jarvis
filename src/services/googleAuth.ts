import { initializeApp, getApps } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  type User,
} from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';

export const WORKSPACE_SCOPES = [
  'https://www.googleapis.com/auth/gmail.readonly',
  'https://www.googleapis.com/auth/gmail.send',
  'https://www.googleapis.com/auth/spreadsheets',
  'https://www.googleapis.com/auth/drive.readonly',
  'https://www.googleapis.com/auth/drive.file',
];

const app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);
const auth = getAuth(app);

const provider = new GoogleAuthProvider();
WORKSPACE_SCOPES.forEach((scope) => provider.addScope(scope));

// Access token lives strictly in memory — never persisted to localStorage/sessionStorage
let isSigningIn = false;
let cachedAccessToken: string | null = null;

export const initAuth = (
  onAuthSuccess?: (user: User, token: string) => void,
  onAuthFailure?: () => void
) => {
  return onAuthStateChanged(auth, (user: User | null) => {
    if (user) {
      if (cachedAccessToken) {
        onAuthSuccess?.(user, cachedAccessToken);
      } else if (!isSigningIn) {
        cachedAccessToken = null;
        onAuthFailure?.();
      }
    } else {
      cachedAccessToken = null;
      onAuthFailure?.();
    }
  });
};

export const googleSignIn = async (): Promise<{
  user: User;
  accessToken: string;
} | null> => {
  try {
    isSigningIn = true;
    const result = await signInWithPopup(auth, provider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (!credential?.accessToken) {
      throw new Error('Could not obtain Google Workspace access token.');
    }
    cachedAccessToken = credential.accessToken;
    return { user: result.user, accessToken: cachedAccessToken };
  } finally {
    isSigningIn = false;
  }
};

export const getAccessToken = (): string | null => cachedAccessToken;

export const googleLogout = async () => {
  await auth.signOut();
  cachedAccessToken = null;
};

// ---------------- Real Google Workspace API helpers ----------------

export interface GmailMessageSummary {
  id: string;
  subject: string;
  from: string;
  date: string;
  snippet: string;
}

export interface DriveFileSummary {
  id: string;
  name: string;
  mimeType: string;
  modifiedTime?: string;
  webViewLink?: string;
}

export interface SheetMetadata {
  spreadsheetId: string;
  title: string;
  sheets: string[];
}

export class WorkspaceApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function wsFetch(url: string, token: string, init?: RequestInit) {
  const res = await fetch(url, {
    ...init,
    headers: {
      Authorization: `Bearer ${token}`,
      ...(init?.headers ?? {}),
    },
  });
  if (!res.ok) {
    let detail = `Google API error (${res.status})`;
    try {
      const body = await res.json();
      detail = body?.error?.message || detail;
    } catch {
      // ignore
    }
    throw new WorkspaceApiError(detail, res.status);
  }
  return res.json();
}

export async function listRecentGmail(token: string, maxResults = 8): Promise<GmailMessageSummary[]> {
  const list = await wsFetch(
    `https://gmail.googleapis.com/gmail/v1/users/me/messages?maxResults=${maxResults}`,
    token
  );
  const messages: Array<{ id: string }> = list?.messages ?? [];
  if (messages.length === 0) return [];

  const details = await Promise.all(
    messages.map(async (m) => {
      const msg = await wsFetch(
        `https://gmail.googleapis.com/gmail/v1/users/me/messages/${m.id}?format=metadata&metadataHeaders=Subject&metadataHeaders=From&metadataHeaders=Date`,
        token
      );
      const headers: Array<{ name: string; value: string }> = msg?.payload?.headers ?? [];
      const header = (name: string) =>
        headers.find((h) => h.name.toLowerCase() === name.toLowerCase())?.value ?? '';
      return {
        id: m.id,
        subject: header('Subject') || '(No subject)',
        from: header('From') || 'Unknown sender',
        date: header('Date') || '',
        snippet: msg?.snippet ?? '',
      };
    })
  );
  return details;
}

export async function sendGmailMessage(
  token: string,
  params: { to: string; subject: string; body: string }
): Promise<{ id: string }> {
  const rawMessage = [
    `To: ${params.to}`,
    `Subject: ${params.subject}`,
    'Content-Type: text/plain; charset="UTF-8"',
    '',
    params.body,
  ].join('\r\n');

  const base64Url = btoa(unescape(encodeURIComponent(rawMessage)))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');

  return wsFetch('https://gmail.googleapis.com/gmail/v1/users/me/messages/send', token, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ raw: base64Url }),
  });
}

export async function listDriveFiles(token: string, pageSize = 12): Promise<DriveFileSummary[]> {
  const data = await wsFetch(
    `https://www.googleapis.com/drive/v3/files?pageSize=${pageSize}&orderBy=modifiedTime%20desc&fields=files(id,name,mimeType,modifiedTime,webViewLink)&q=trashed%3Dfalse`,
    token
  );
  return (data?.files ?? []) as DriveFileSummary[];
}

export async function createDriveTextFile(
  token: string,
  params: { name: string; content: string; mimeType?: string }
): Promise<DriveFileSummary> {
  const boundary = 'netcore_jarvis_boundary';
  const meta = JSON.stringify({
    name: params.name,
    mimeType: params.mimeType ?? 'text/plain',
  });
  const body =
    `--${boundary}\r\n` +
    'Content-Type: application/json; charset=UTF-8\r\n\r\n' +
    `${meta}\r\n` +
    `--${boundary}\r\n` +
    `Content-Type: ${params.mimeType ?? 'text/plain'}\r\n\r\n` +
    `${params.content}\r\n` +
    `--${boundary}--`;

  return wsFetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart', token, {
    method: 'POST',
    headers: { 'Content-Type': `multipart/related; boundary=${boundary}` },
    body,
  });
}

export async function getSpreadsheetMetadata(
  token: string,
  spreadsheetId: string
): Promise<SheetMetadata> {
  const data = await wsFetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(spreadsheetId)}?fields=properties.title,sheets.properties.title`,
    token
  );
  const sheets: string[] = (data?.sheets ?? [])
    .map((s: { properties?: { title?: string } }) => s?.properties?.title)
    .filter(Boolean);
  return {
    spreadsheetId,
    title: data?.properties?.title ?? 'Untitled Spreadsheet',
    sheets,
  };
}

export async function readSheetValues(
  token: string,
  spreadsheetId: string,
  sheetTitle: string
): Promise<string[][]> {
  const range = `${sheetTitle}!A1:H20`;
  const data = await wsFetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(spreadsheetId)}/values/${encodeURIComponent(range)}`,
    token
  );
  return (data?.values ?? []) as string[][];
}

export async function appendSheetRow(
  token: string,
  spreadsheetId: string,
  sheetTitle: string,
  values: string[]
) {
  const range = `${sheetTitle}!A1`;
  return wsFetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(spreadsheetId)}/values/${encodeURIComponent(range)}:append?valueInputOption=USER_ENTERED`,
    token,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ values: [values] }),
    }
  );
}
