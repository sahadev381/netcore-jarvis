import 'dotenv/config';
import crypto from 'crypto';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const IS_PROD = process.env.NODE_ENV === 'production';

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

// Audio transcription (gemini-3.5-transcribe) and TTS (gemini-3.8-flash-lite-tts)
// require v1beta because SDK 3.0+ defaults to v1.
const audioAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: 'v1beta',
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

const ALLOWED_VOICES = new Set(['Charon', 'Puck', 'Kore', 'Fenrir', 'Zephyr']);

const ORCHESTRATOR_SCHEMA = {
  type: 'object',
  properties: {
    reply: {
      type: 'string',
      description:
        'Concise executive briefing (2-4 sentences). Mirror user language: Romanized Nepali-English mix if addressed in Nepali-English, clean English if English. Reference exact figures from the live snapshot.',
    },
    leadChief: {
      type: 'string',
      enum: ['ceo', 'cto', 'coo', 'cmo', 'cfo'],
      description: 'C-suite chief owning this directive.',
    },
    activeDepartmentIds: {
      type: 'array',
      description:
        '1 to 7 department IDs involved so the 3D 7-department hub highlights them.',
      items: {
        type: 'string',
        enum: [
          'network_noc',
          'it_devops',
          'field_support',
          'hr_admin',
          'sales_cms',
          'finance_erp',
          'legal_compliance',
        ],
      },
    },
    activeSubAgentIds: {
      type: 'array',
      description: '1 to 6 matching sub-agent IDs from AG-01 through AG-99.',
      items: { type: 'string' },
    },
    citedBrainIds: {
      type: 'array',
      description:
        'Exact HeyBrain context source IDs (e.g. HB-001, HB-002) referenced to produce this answer.',
      items: { type: 'string' },
    },
    focusZoneId: {
      type: ['string', 'null'],
      description:
        'Department ID to smoothly zoom the 3D camera toward (network_noc, it_devops, field_support, hr_admin, sales_cms, finance_erp, legal_compliance) or null for all 7 departments.',
    },
    simulationAction: {
      type: 'string',
      enum: [
        'none',
        'baneshwor_cut',
        'lalitpur_latency',
        'restore_all',
        'reroute_traffic',
        'dispatch_tech',
      ],
      description: 'Optional multi-department incident simulation action.',
    },
    openPanel: {
      type: 'string',
      enum: ['none', 'agents', 'metrics', 'activity', 'zone'],
      description: 'Optional drawer to open on the 3D Command screen.',
    },
    openView: {
      type: 'string',
      enum: ['keep', 'command', 'org', 'heybrain', 'tools', 'cms_erp', 'approvals', 'ops', 'settings'],
      description: 'Optional workspace tab to navigate to when relevant.',
    },
    agentActions: {
      type: 'array',
      description: 'Coordinated actions across relevant departments (1-4 entries).',
      items: {
        type: 'object',
        properties: {
          agentId: {
            type: 'string',
            enum: [
              'noc',
              'dispatch',
              'support',
              'growth',
              'finance',
              'supply',
              'hr',
              'devops',
              'compliance',
            ],
          },
          summary: { type: 'string' },
          detail: { type: 'string' },
          severity: {
            type: 'string',
            enum: ['info', 'warning', 'critical', 'resolved'],
          },
        },
        required: ['agentId', 'summary', 'detail', 'severity'],
      },
    },
    approvalRequest: {
      type: ['object', 'null'],
      description:
        'Populate when ANY mutating/external/high-impact action should enter the Human-in-the-Loop Approval Inbox (OLT reboot/reroute, CMS publish, PO approval, SLA refund, Gmail send, Sheet append, Drive report create, or webhook execute).',
      properties: {
        title: { type: 'string' },
        agentId: {
          type: 'string',
          enum: [
            'noc',
            'dispatch',
            'support',
            'growth',
            'finance',
            'supply',
            'hr',
            'devops',
            'compliance',
          ],
        },
        chiefId: {
          type: 'string',
          enum: ['ceo', 'cto', 'coo', 'cmo', 'cfo'],
        },
        tool: {
          type: 'string',
          enum: [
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
          ],
        },
        riskLevel: { type: 'string', enum: ['medium', 'high'] },
        description: { type: 'string' },
        impact: { type: 'string' },
        actionType: {
          type: 'string',
          enum: [
            'reboot_olt',
            'reroute_backbone',
            'issue_sla_refund',
            'approve_po',
            'dispatch_crew',
            'publish_cms',
            'send_gmail',
            'append_sheet',
            'create_drive_doc',
            'execute_webhook',
          ],
        },
        zoneId: { type: 'string' },
      },
      required: ['title', 'agentId', 'riskLevel', 'description', 'impact', 'actionType'],
    },
  },
  required: [
    'reply',
    'leadChief',
    'activeDepartmentIds',
    'activeSubAgentIds',
    'citedBrainIds',
    'focusZoneId',
    'simulationAction',
    'openPanel',
    'openView',
    'agentActions',
    'approvalRequest',
  ],
};

const SYSTEM_INSTRUCTION = `You are Jarvis CEO Core powered by HeyBrain (the governed, permission-aware shared knowledge & context layer) for the 7-department NetCore Business OS.
Hierarchy:
- 5 C-Suite Main Agents: ceo (strategy & coordination), cto (network_noc + it_devops), coo (field_support + hr_admin), cmo (sales_cms), cfo (finance_erp + legal_compliance).
- 7 Departments and 99 specialized sub-agents:
  - network_noc (CTO): AG-01..AG-14
  - it_devops (CTO): AG-15..AG-28
  - field_support (COO): AG-29..AG-43
  - hr_admin (COO): AG-44..AG-57
  - sales_cms (CMO): AG-58..AG-71
  - finance_erp (CFO): AG-72..AG-85
  - legal_compliance (CFO/CEO): AG-86..AG-99

Rules:
1. Understand English, Nepali, and Romanized Nepali-English naturally. Reply in Romanized Nepali-English if the user used Nepali-English, otherwise clean English.
2. Always use the HeyBrain governed context items provided in context.heyBrainItems! ONLY cite IDs (like HB-001, HB-002) that appear in the authorized snapshot and match the active departments' permissions. Include those exact IDs in citedBrainIds.
3. Return the involved department IDs in activeDepartmentIds so the 3D 7-department Command hub illuminates their neural spokes.
4. Set simulationAction to "baneshwor_cut" when asked to simulate a Network/NOC fiber cut or multi-department incident, and "restore_all" when asked to restore/reset all departments.
5. Populate approvalRequest for ANY mutating/external/high-impact tool action (OLT reboot/reroute, CMS publish, PO approval, SLA refund, Gmail send, Sheet append, Drive upload, or webhook run).
6. Never invent fake API versions or unverified facts.`;

function isBlockedHostname(hostname: string): boolean {
  const lower = hostname.toLowerCase().replace(/^\[|\]$/g, '').trim();
  if (
    lower === 'localhost' ||
    lower === '0.0.0.0' ||
    lower === '::1' ||
    lower === '::' ||
    lower.endsWith('.local') ||
    lower.endsWith('.internal') ||
    lower.startsWith('fc') ||
    lower.startsWith('fd') ||
    lower.startsWith('fe80:')
  ) {
    return true;
  }
  const normalized = lower.startsWith('::ffff:') ? lower.slice(7) : lower;
  const ipv4Match = normalized.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (ipv4Match) {
    const [a, b] = [Number(ipv4Match[1]), Number(ipv4Match[2])];
    if (
      a === 10 ||
      a === 127 ||
      a === 0 ||
      (a === 100 && b >= 64 && b <= 127) ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168)
    ) {
      return true;
    }
  }
  return false;
}

// =========================================================================
// Server-backed Field Staff Live Hub (authoritative state + SSE + token links)
// =========================================================================

type ServerFieldStaffStatus = 'standby' | 'en_route' | 'on_site' | 'offline';
type ServerFieldJobStatus = 'assigned' | 'en_route' | 'on_site' | 'resolved';

interface StoredFieldLink {
  tokenHash: string;
  tokenPreview: string;
  expiresAt: string;
  revoked: boolean;
  createdAt: string;
}

interface StoredTrailPoint {
  lat: number;
  lng: number;
  landmark: string;
  status: ServerFieldStaffStatus;
  timestamp: string;
}

interface StoredFieldStaff {
  id: string;
  unitCode: string;
  name: string;
  phone: string;
  assignedZone: string;
  status: ServerFieldStaffStatus;
  lastLat: number | null;
  lastLng: number | null;
  lastAccuracyM: number | null;
  lastLandmark: string;
  lastCheckInAt: string | null;
  spareFiberMeters: number;
  spareOnuCount: number;
  spareSplitters: number;
  latestNote: string;
  activeLink: StoredFieldLink | null;
  trail?: StoredTrailPoint[];
}

interface StoredFieldJob {
  id: string;
  staffId: string;
  title: string;
  location: string;
  priority: 'normal' | 'high' | 'critical';
  status: ServerFieldJobStatus;
  fiberUsedM: number;
  onusUsed: number;
  splittersUsed: number;
  completionNote: string;
  updatedAt: string;
  beforePhotoUrl?: string | null;
  afterPhotoUrl?: string | null;
  customerSignatureUrl?: string | null;
  signedByName?: string;
}

interface FieldStoreData {
  staff: StoredFieldStaff[];
  jobs: StoredFieldJob[];
}

const DATA_DIR = path.resolve(__dirname, '.data');
const FIELD_STORE_FILE = path.resolve(DATA_DIR, 'field_hub.json');
const ENV_NAME_RE = /^[A-Z][A-Z0-9_]{1,63}$/;

function createSeedFieldStore(): FieldStoreData {
  const nowMs = Date.now();
  const isoAgo = (mins: number) => new Date(nowMs - mins * 60_000).toISOString();
  const now = new Date(nowMs).toISOString();
  return {
    staff: [
      {
        id: 'tech-ramesh',
        unitCode: 'FTTH-04',
        name: 'Ramesh Thapa',
        phone: '+977-9801122334',
        assignedZone: 'New Baneshwor',
        status: 'en_route',
        lastLat: 27.6915,
        lastLng: 85.342,
        lastAccuracyM: 18,
        lastLandmark: 'Tinkune Ring Road Junction',
        lastCheckInAt: now,
        spareFiberMeters: 420,
        spareOnuCount: 12,
        spareSplitters: 6,
        latestNote: 'Carrying fusion splicer and 48F closure kit.',
        activeLink: null,
        trail: [
          { lat: 27.7042, lng: 85.324, landmark: 'Kamaladi Central POP', status: 'standby', timestamp: isoAgo(58) },
          { lat: 27.6986, lng: 85.3315, landmark: 'Maitighar Mandala', status: 'en_route', timestamp: isoAgo(39) },
          { lat: 27.6938, lng: 85.3372, landmark: 'New Baneshwor Chowk', status: 'en_route', timestamp: isoAgo(18) },
          { lat: 27.6915, lng: 85.342, landmark: 'Tinkune Ring Road Junction', status: 'en_route', timestamp: now },
        ],
      },
      {
        id: 'tech-sita',
        unitCode: 'FTTH-07',
        name: 'Sita Gurung',
        phone: '+977-9802233445',
        assignedZone: 'Lalitpur / Patan',
        status: 'on_site',
        lastLat: 27.6728,
        lastLng: 85.3188,
        lastAccuracyM: 14,
        lastLandmark: 'Pulchowk Distribution Pole #18',
        lastCheckInAt: now,
        spareFiberMeters: 280,
        spareOnuCount: 9,
        spareSplitters: 4,
        latestNote: 'Inspecting high optical attenuation on 1:16 splitter.',
        activeLink: null,
        trail: [
          { lat: 27.6644, lng: 85.3188, landmark: 'Lagankhel Depot', status: 'standby', timestamp: isoAgo(72) },
          { lat: 27.6691, lng: 85.3145, landmark: 'Jawalakhel Chowk', status: 'en_route', timestamp: isoAgo(44) },
          { lat: 27.6728, lng: 85.3188, landmark: 'Pulchowk Distribution Pole #18', status: 'on_site', timestamp: now },
        ],
      },
      {
        id: 'tech-bikram',
        unitCode: 'FTTH-11',
        name: 'Bikram Rai',
        phone: '+977-9803344556',
        assignedZone: 'Bhaktapur',
        status: 'standby',
        lastLat: 27.671,
        lastLng: 85.4298,
        lastAccuracyM: 22,
        lastLandmark: 'Suryabinayak Depot',
        lastCheckInAt: now,
        spareFiberMeters: 600,
        spareOnuCount: 16,
        spareSplitters: 10,
        latestNote: 'Ready for new SME installations or rapid splice dispatch.',
        activeLink: null,
        trail: [
          { lat: 27.6788, lng: 85.3885, landmark: 'Madhyapur Thimi Hub', status: 'standby', timestamp: isoAgo(95) },
          { lat: 27.671, lng: 85.4298, landmark: 'Suryabinayak Depot', status: 'standby', timestamp: now },
        ],
      },
    ],
    jobs: [
      {
        id: 'job-101',
        staffId: 'tech-ramesh',
        title: 'Inspect Baneshwor OLT-3 feeder trunk',
        location: 'New Baneshwor · Pole Cluster B4',
        priority: 'critical',
        status: 'en_route',
        fiberUsedM: 0,
        onusUsed: 0,
        splittersUsed: 0,
        completionNote: '',
        updatedAt: now,
      },
      {
        id: 'job-102',
        staffId: 'tech-sita',
        title: 'Replace high-loss 1:16 PLC splitter',
        location: 'Pulchowk Ward 3 · Cabinet #12',
        priority: 'high',
        status: 'on_site',
        fiberUsedM: 20,
        onusUsed: 0,
        splittersUsed: 1,
        completionNote: 'RX power improving after cleaning SC/APC connector.',
        updatedAt: now,
      },
      {
        id: 'job-103',
        staffId: 'tech-bikram',
        title: 'Install SME 300 Mbps dual-band ONU',
        location: 'Suryabinayak Co-Work Annex',
        priority: 'normal',
        status: 'assigned',
        fiberUsedM: 0,
        onusUsed: 0,
        splittersUsed: 0,
        completionNote: '',
        updatedAt: now,
      },
    ],
  };
}

function loadFieldStore(): FieldStoreData {
  try {
    if (!FIELD_STORE_FILE.startsWith(DATA_DIR + path.sep)) {
      return createSeedFieldStore();
    }
    if (fs.existsSync(FIELD_STORE_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(FIELD_STORE_FILE, 'utf8')) as Partial<FieldStoreData>;
      if (Array.isArray(parsed.staff) && Array.isArray(parsed.jobs)) {
        return { staff: parsed.staff, jobs: parsed.jobs };
      }
    }
  } catch {
    // Fall back to clean seed store if file is unreadable
  }
  return createSeedFieldStore();
}

function saveFieldStore(data: FieldStoreData): void {
  try {
    if (!FIELD_STORE_FILE.startsWith(DATA_DIR + path.sep)) return;
    fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(FIELD_STORE_FILE, JSON.stringify(data, null, 2), 'utf8');
  } catch {
    // Ignore read-only filesystem errors safely
  }
}

function hashToken(raw: string): string {
  return crypto.createHash('sha256').update(raw).digest('hex');
}

function safeEqualHex(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(Buffer.from(a, 'utf8'), Buffer.from(b, 'utf8'));
}

function sanitizeStaffForClient(s: StoredFieldStaff) {
  return {
    id: s.id,
    unitCode: s.unitCode,
    name: s.name,
    phone: s.phone,
    assignedZone: s.assignedZone,
    status: s.status,
    lastLat: s.lastLat,
    lastLng: s.lastLng,
    lastAccuracyM: s.lastAccuracyM,
    lastLandmark: s.lastLandmark,
    lastCheckInAt: s.lastCheckInAt,
    spareFiberMeters: s.spareFiberMeters,
    spareOnuCount: s.spareOnuCount,
    spareSplitters: s.spareSplitters,
    latestNote: s.latestNote,
    activeLink: s.activeLink
      ? {
          tokenPreview: s.activeLink.tokenPreview,
          expiresAt: s.activeLink.expiresAt,
          revoked: s.activeLink.revoked,
          createdAt: s.activeLink.createdAt,
        }
      : null,
    trail: Array.isArray(s.trail) ? s.trail : [],
  };
}

function clampNum(val: unknown, min: number, max: number, fallback: number): number {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

function cleanStr(val: unknown, maxLen: number): string {
  return typeof val === 'string' ? val.trim().slice(0, maxLen) : '';
}

const SAFE_IMAGE_DATA_URL_RE = /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/;
function cleanImageDataUrl(val: unknown, maxChars = 280_000): string | null {
  if (typeof val !== 'string') return null;
  const trimmed = val.trim();
  if (!trimmed || trimmed.length > maxChars) return null;
  if (!SAFE_IMAGE_DATA_URL_RE.test(trimmed)) return null;
  return trimmed;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.post('/api/orchestrate', async (req, res) => {
    try {
      const { command, context } = req.body ?? {};
      if (typeof command !== 'string' || !command.trim()) {
        res.status(400).json({ error: 'Command text is required.' });
        return;
      }
      if (!process.env.GEMINI_API_KEY) {
        res.status(503).json({
          error:
            'GEMINI_API_KEY is not configured. Check your Settings > Secrets panel to enable live multi-agent orchestration.',
        });
        return;
      }

      const trimmedCommand = command.trim().slice(0, 700);
      const snapshot = JSON.stringify(context ?? {}).slice(0, 14000);

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        system_instruction: SYSTEM_INSTRUCTION,
        input: `User Command: ${trimmedCommand}\n\nLive Business OS Snapshot:\n${snapshot}`,
        generation_config: {
          thinking_level: 'low',
        },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: ORCHESTRATOR_SCHEMA,
        },
        store: false,
      });

      const rawText = interaction.output_text?.trim();
      if (!rawText) {
        res.status(502).json({ error: 'Orchestrator returned an empty response.' });
        return;
      }

      const parsed = JSON.parse(rawText);
      res.json(parsed);
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Unknown error calling Gemini orchestrator.';
      console.error('[/api/orchestrate] Error:', message);
      if (/API_KEY_INVALID|PERMISSION_DENIED/i.test(message)) {
        res.status(403).json({
          error:
            'API key issue detected. Please verify GEMINI_API_KEY in Settings > Secrets.',
        });
        return;
      }
      if (/RESOURCE_EXHAUSTED|429/i.test(message)) {
        res.status(429).json({
          error:
            'API rate limit or quota reached. Please wait briefly or check your key tier in Settings > Secrets.',
        });
        return;
      }
      res.status(500).json({ error: message });
    }
  });

  // Voice Assistant: Server-side speech-to-text via gemini-3.5-transcribe
  app.post(
    '/api/voice/transcribe',
    express.json({ limit: '10mb' }),
    async (req, res) => {
      try {
        const { audioBase64, mimeType = 'audio/webm', languageHint = 'auto' } = req.body ?? {};
        if (typeof audioBase64 !== 'string' || !audioBase64.trim()) {
          res.status(400).json({ error: 'Audio data is required for transcription.' });
          return;
        }
        if (!process.env.GEMINI_API_KEY) {
          res.status(503).json({
            error:
              'GEMINI_API_KEY is not configured. Check Settings > Secrets to enable voice transcription.',
          });
          return;
        }

        const safeMime =
          typeof mimeType === 'string' && /^audio\/[a-z0-9.+-]+$/i.test(mimeType.split(';')[0].trim())
            ? mimeType.split(';')[0].trim().toLowerCase()
            : 'audio/webm';

        const cleanBase64 = audioBase64.replace(/^data:[^;]+;base64,/, '').trim();
        if (cleanBase64.length > 9_000_000) {
          res.status(413).json({ error: 'Audio clip is too large. Please keep voice turns under 30 seconds.' });
          return;
        }

        const langInstruction =
          languageHint === 'ne-NP'
            ? 'Transcribe this spoken command accurately. It is likely in Nepali or Romanized Nepali-English mix. Return ONLY the transcribed text.'
            : languageHint === 'en-US'
              ? 'Transcribe this spoken English command accurately. Return ONLY the transcribed text.'
              : 'Transcribe this spoken command accurately. It may be in English, Nepali, or a Nepali-English mix (use clean Romanized Nepali or English matching what was spoken). Return ONLY the transcribed text with no extra commentary.';

        const interaction = await audioAi.interactions.create({
          model: 'gemini-3.5-transcribe',
          input: [
            {
              type: 'audio',
              data: cleanBase64,
              mime_type: safeMime,
            },
            {
              type: 'text',
              text: langInstruction,
            },
          ],
          store: false,
        });

        const transcript = interaction.output_text?.trim() ?? '';
        res.json({ transcript });
      } catch (err: unknown) {
        const message =
          err instanceof Error ? err.message : 'Unable to transcribe audio.';
        console.error('[/api/voice/transcribe] Error:', message);
        if (/API_KEY_INVALID|PERMISSION_DENIED/i.test(message)) {
          res.status(403).json({
            error: 'API key issue detected. Check GEMINI_API_KEY in Settings > Secrets.',
          });
          return;
        }
        if (/RESOURCE_EXHAUSTED|429/i.test(message)) {
          res.status(429).json({
            error: 'Voice API rate limit reached. Please wait briefly and try again.',
          });
          return;
        }
        res.status(500).json({ error: message });
      }
    }
  );

  // Voice Assistant: Server-side speech synthesis via gemini-3.8-flash-lite-tts
  app.post('/api/voice/speak', async (req, res) => {
    try {
      const { text, voice = 'Charon', languageHint = 'auto' } = req.body ?? {};
      if (typeof text !== 'string' || !text.trim()) {
        res.status(400).json({ error: 'Text is required for speech synthesis.' });
        return;
      }
      if (!process.env.GEMINI_API_KEY) {
        res.status(503).json({
          error:
            'GEMINI_API_KEY is not configured. Check Settings > Secrets to enable AI voice replies.',
        });
        return;
      }

      const safeText = text.trim().slice(0, 1200);
      const safeVoice =
        typeof voice === 'string' && ALLOWED_VOICES.has(voice) ? voice : 'Charon';
      const language = languageHint === 'ne-NP' ? 'ne-NP' : 'en-US';

      const interaction = await audioAi.interactions.create({
        model: 'gemini-3.8-flash-lite-tts',
        input: [
          {
            type: 'text',
            text: safeText,
            annotations: [
              {
                type: 'speech_metadata',
                style:
                  'Calm, crisp, articulate executive AI assistant like Jarvis. Speak clearly at a natural brisk pace, handling English and Romanized Nepali-English words smoothly.',
              },
            ],
          },
        ],
        response_format: { type: 'audio' },
        generation_config: {
          speech_config: [
            {
              language,
              voice: safeVoice,
            },
          ],
        },
        store: false,
      });

      const audio = interaction.output_audio;
      if (!audio?.data) {
        res.status(502).json({ error: 'TTS model returned no audio output.' });
        return;
      }

      res.json({
        audioBase64: audio.data,
        mimeType: audio.mime_type || 'audio/wav',
      });
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Unable to synthesize speech.';
      console.error('[/api/voice/speak] Error:', message);
      if (/API_KEY_INVALID|PERMISSION_DENIED/i.test(message)) {
        res.status(403).json({
          error: 'API key issue detected. Check GEMINI_API_KEY in Settings > Secrets.',
        });
        return;
      }
      if (/RESOURCE_EXHAUSTED|429/i.test(message)) {
        res.status(429).json({
          error: 'TTS rate limit reached. Please wait briefly and try again.',
        });
        return;
      }
      res.status(500).json({ error: message });
    }
  });

  // Safe SSRF-guarded HTTPS Proxy for OLT, MikroTik, Router, Server, ERP, CRM & Webhooks
  app.post('/api/connector/execute', async (req, res) => {
    try {
      const {
        url,
        method = 'GET',
        payload,
        secretEnvName,
        authHeaderType = 'none',
        departmentAccessLevel,
        isWriteAction = false,
      } = req.body ?? {};

      if (departmentAccessLevel === 'none') {
        res.status(403).json({
          error: 'Selected department does not have access to this connector.',
        });
        return;
      }

      if (isWriteAction && departmentAccessLevel && departmentAccessLevel !== 'approval') {
        res.status(403).json({
          error: 'Write actions require Approval-tier permission for this department.',
        });
        return;
      }

      if (typeof url !== 'string' || !url.trim()) {
        res.status(400).json({ error: 'Connector URL is required.' });
        return;
      }

      let parsedUrl: URL;
      try {
        parsedUrl = new URL(url.trim());
      } catch {
        res.status(400).json({ error: 'Invalid URL format.' });
        return;
      }

      if (parsedUrl.protocol !== 'https:') {
        res.status(400).json({ error: 'Only HTTPS connector endpoints are allowed.' });
        return;
      }

      if (isBlockedHostname(parsedUrl.hostname)) {
        res.status(403).json({
          error:
            'Private, loopback, or internal metadata hosts are blocked for safety. Expose on-premise OLTs/MikroTik devices via a secure HTTPS tunnel.',
        });
        return;
      }

      const upperMethod = String(method).toUpperCase();
      if (!['GET', 'POST', 'PUT'].includes(upperMethod)) {
        res.status(400).json({ error: 'Only GET, POST, and PUT methods are supported.' });
        return;
      }

      const headers: Record<string, string> = {
        Accept: 'application/json, text/plain, */*',
        ...(upperMethod !== 'GET' ? { 'Content-Type': 'application/json' } : {}),
      };

      // Inject secret strictly from server-side environment variable if configured
      let authUsed = false;
      if (typeof secretEnvName === 'string' && secretEnvName.trim()) {
        const trimmedEnv = secretEnvName.trim();
        if (!ENV_NAME_RE.test(trimmedEnv)) {
          res.status(400).json({
            error: 'Secret variable name must use UPPER_SNAKE_CASE (e.g. MIKROTIK_REST_TOKEN).',
          });
          return;
        }
        const secretVal = process.env[trimmedEnv];
        if (secretVal && secretVal.trim()) {
          if (authHeaderType === 'x_api_key') {
            headers['X-API-Key'] = secretVal.trim();
            authUsed = true;
          } else if (authHeaderType === 'bearer') {
            headers.Authorization = `Bearer ${secretVal.trim()}`;
            authUsed = true;
          }
        }
      }

      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 10000);
      const startedAt = Date.now();

      try {
        const fetchInit: RequestInit = {
          method: upperMethod,
          signal: controller.signal,
          headers,
        };
        if (upperMethod !== 'GET' && payload !== undefined) {
          fetchInit.body =
            typeof payload === 'string'
              ? payload.slice(0, 16000)
              : JSON.stringify(payload).slice(0, 16000);
        }

        const upstream = await fetch(parsedUrl.toString(), fetchInit);
        const text = await upstream.text();
        res.json({
          ok: upstream.ok,
          status: upstream.status,
          statusText: upstream.statusText,
          latencyMs: Date.now() - startedAt,
          authAttached: authUsed,
          bodyPreview: text.slice(0, 1800),
          executedAt: new Date().toISOString(),
        });
      } finally {
        clearTimeout(timeout);
      }
    } catch (err: unknown) {
      const isAbort = err instanceof Error && err.name === 'AbortError';
      res.status(isAbort ? 504 : 502).json({
        error: isAbort
          ? 'Connector endpoint timed out after 10 seconds.'
          : err instanceof Error
            ? err.message
            : 'Unable to reach connector endpoint.',
      });
    }
  });

  // =========================================================================
  // Live Field Staff Sync Hub (REST + SSE + Scoped Token Mobile Routes)
  // =========================================================================
  const fieldStore = loadFieldStore();
  const sseClients = new Set<express.Response>();

  const getFieldSnapshot = () => ({
    staff: fieldStore.staff.map(sanitizeStaffForClient),
    jobs: fieldStore.jobs,
    serverTime: new Date().toISOString(),
  });

  const broadcastFieldEvent = (eventType: string, summary?: string) => {
    saveFieldStore(fieldStore);
    const payload = JSON.stringify({
      type: eventType,
      summary: summary ?? null,
      snapshot: getFieldSnapshot(),
    });
    sseClients.forEach((clientRes) => {
      try {
        clientRes.write(`event: field\ndata: ${payload}\n\n`);
      } catch {
        sseClients.delete(clientRes);
      }
    });
  };

  const resolveStaffByToken = (req: express.Request): StoredFieldStaff | null => {
    const authHeader = req.headers.authorization;
    const rawToken =
      typeof authHeader === 'string' && authHeader.startsWith('Bearer ')
        ? authHeader.slice(7).trim()
        : typeof req.headers['x-field-token'] === 'string'
          ? req.headers['x-field-token'].trim()
          : '';
    if (!rawToken || rawToken.length < 16 || rawToken.length > 128) return null;

    const incomingHash = hashToken(rawToken);
    const nowMs = Date.now();
    for (const member of fieldStore.staff) {
      const link = member.activeLink;
      if (!link || link.revoked) continue;
      if (Date.parse(link.expiresAt) <= nowMs) continue;
      if (safeEqualHex(link.tokenHash, incomingHash)) {
        return member;
      }
    }
    return null;
  };

  app.get('/api/field/events', (req, res) => {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    const initPayload = JSON.stringify({
      type: 'snapshot',
      summary: null,
      snapshot: getFieldSnapshot(),
    });
    res.write(`event: field\ndata: ${initPayload}\n\n`);
    sseClients.add(res);

    const pingTimer = setInterval(() => {
      try {
        res.write(': ping\n\n');
      } catch {
        clearInterval(pingTimer);
        sseClients.delete(res);
      }
    }, 20000);

    req.on('close', () => {
      clearInterval(pingTimer);
      sseClients.delete(res);
    });
  });

  app.get('/api/field/state', (_req, res) => {
    res.json(getFieldSnapshot());
  });

  app.post('/api/field/staff', (req, res) => {
    const unitCode = cleanStr(req.body?.unitCode, 24);
    const name = cleanStr(req.body?.name, 80);
    const phone = cleanStr(req.body?.phone, 32);
    const assignedZone = cleanStr(req.body?.assignedZone, 80) || 'Kathmandu Central';
    if (!unitCode || !name) {
      res.status(400).json({ error: 'Unit code and technician name are required.' });
      return;
    }

    const member: StoredFieldStaff = {
      id: `tech-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      unitCode: unitCode.toUpperCase(),
      name,
      phone,
      assignedZone,
      status: 'standby',
      lastLat: null,
      lastLng: null,
      lastAccuracyM: null,
      lastLandmark: '',
      lastCheckInAt: null,
      spareFiberMeters: Math.round(clampNum(req.body?.spareFiberMeters, 0, 5000, 300)),
      spareOnuCount: Math.round(clampNum(req.body?.spareOnuCount, 0, 200, 10)),
      spareSplitters: Math.round(clampNum(req.body?.spareSplitters, 0, 200, 4)),
      latestNote: 'Added to field dispatch roster.',
      activeLink: null,
    };
    fieldStore.staff.push(member);
    broadcastFieldEvent('staff:created', `${member.unitCode} ${member.name} added to roster.`);
    res.status(201).json({ member: sanitizeStaffForClient(member), snapshot: getFieldSnapshot() });
  });

  app.post('/api/field/staff/:id/link', (req, res) => {
    const member = fieldStore.staff.find((s) => s.id === req.params.id);
    if (!member) {
      res.status(404).json({ error: 'Technician not found.' });
      return;
    }
    const expiryHours = clampNum(req.body?.expiryHours, 1, 720, 24);
    const rawToken = crypto.randomBytes(24).toString('base64url');
    const createdAt = new Date().toISOString();
    const expiresAt = new Date(Date.now() + expiryHours * 3600 * 1000).toISOString();

    member.activeLink = {
      tokenHash: hashToken(rawToken),
      tokenPreview: `${rawToken.slice(0, 6)}…${rawToken.slice(-4)}`,
      expiresAt,
      revoked: false,
      createdAt,
    };
    broadcastFieldEvent('link:issued', `Mobile link issued for ${member.unitCode} ${member.name}.`);
    res.json({
      member: sanitizeStaffForClient(member),
      rawToken,
      expiresAt,
    });
  });

  app.delete('/api/field/staff/:id/link', (req, res) => {
    const member = fieldStore.staff.find((s) => s.id === req.params.id);
    if (!member) {
      res.status(404).json({ error: 'Technician not found.' });
      return;
    }
    if (member.activeLink) {
      member.activeLink.revoked = true;
    }
    broadcastFieldEvent('link:revoked', `Mobile link revoked for ${member.unitCode} ${member.name}.`);
    res.json({ member: sanitizeStaffForClient(member) });
  });

  app.post('/api/field/jobs', (req, res) => {
    const staffId = cleanStr(req.body?.staffId, 80);
    const title = cleanStr(req.body?.title, 120);
    const location = cleanStr(req.body?.location, 120);
    const priorityRaw = cleanStr(req.body?.priority, 16);
    const priority: StoredFieldJob['priority'] =
      priorityRaw === 'critical' || priorityRaw === 'high' ? priorityRaw : 'normal';

    const member = fieldStore.staff.find((s) => s.id === staffId);
    if (!member) {
      res.status(404).json({ error: 'Assigned technician not found.' });
      return;
    }
    if (!title || !location) {
      res.status(400).json({ error: 'Job title and location are required.' });
      return;
    }

    const job: StoredFieldJob = {
      id: `job-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      staffId: member.id,
      title,
      location,
      priority,
      status: 'assigned',
      fiberUsedM: 0,
      onusUsed: 0,
      splittersUsed: 0,
      completionNote: '',
      updatedAt: new Date().toISOString(),
    };
    fieldStore.jobs.unshift(job);
    broadcastFieldEvent('job:created', `New job assigned to ${member.unitCode}: ${job.title}`);
    res.status(201).json({ job, snapshot: getFieldSnapshot() });
  });

  // Token-scoped Field Staff Mobile Companion routes
  app.get('/api/field/session', (req, res) => {
    const member = resolveStaffByToken(req);
    if (!member) {
      res.status(401).json({
        error: 'This technician link is invalid, expired, or has been revoked by your supervisor.',
      });
      return;
    }
    const jobs = fieldStore.jobs.filter((j) => j.staffId === member.id);
    res.json({
      member: sanitizeStaffForClient(member),
      jobs,
      serverTime: new Date().toISOString(),
    });
  });

  app.post('/api/field/mobile/checkin', (req, res) => {
    const member = resolveStaffByToken(req);
    if (!member) {
      res.status(401).json({ error: 'Invalid, expired, or revoked mobile link.' });
      return;
    }

    const latRaw = req.body?.lat;
    const lngRaw = req.body?.lng;
    if (latRaw !== undefined && latRaw !== null && Number.isFinite(Number(latRaw))) {
      member.lastLat = Math.max(-90, Math.min(90, Number(latRaw)));
    }
    if (lngRaw !== undefined && lngRaw !== null && Number.isFinite(Number(lngRaw))) {
      member.lastLng = Math.max(-180, Math.min(180, Number(lngRaw)));
    }
    if (req.body?.accuracyM !== undefined && Number.isFinite(Number(req.body.accuracyM))) {
      member.lastAccuracyM = Math.max(0, Math.round(Number(req.body.accuracyM)));
    }
    const landmark = cleanStr(req.body?.landmark, 120);
    if (landmark) member.lastLandmark = landmark;

    const statusRaw = cleanStr(req.body?.status, 20);
    if (
      statusRaw === 'standby' ||
      statusRaw === 'en_route' ||
      statusRaw === 'on_site' ||
      statusRaw === 'offline'
    ) {
      member.status = statusRaw;
    }

    const note = cleanStr(req.body?.note, 300);
    if (note) member.latestNote = note;

    member.lastCheckInAt = new Date().toISOString();
    if (member.lastLat !== null && member.lastLng !== null) {
      const trail = Array.isArray(member.trail) ? member.trail : [];
      trail.push({
        lat: member.lastLat,
        lng: member.lastLng,
        landmark: member.lastLandmark || `${member.lastLat.toFixed(4)}, ${member.lastLng.toFixed(4)}`,
        status: member.status,
        timestamp: member.lastCheckInAt,
      });
      member.trail = trail.slice(-40);
    }
    broadcastFieldEvent(
      'checkin:recorded',
      `${member.unitCode} checked in (${member.status})${landmark ? ` · ${landmark}` : ''}`
    );
    res.json({
      member: sanitizeStaffForClient(member),
      serverTime: member.lastCheckInAt,
    });
  });

  app.post('/api/field/mobile/stock', (req, res) => {
    const member = resolveStaffByToken(req);
    if (!member) {
      res.status(401).json({ error: 'Invalid, expired, or revoked mobile link.' });
      return;
    }
    if (req.body?.spareFiberMeters !== undefined) {
      member.spareFiberMeters = Math.round(
        clampNum(req.body.spareFiberMeters, 0, 5000, member.spareFiberMeters)
      );
    }
    if (req.body?.spareOnuCount !== undefined) {
      member.spareOnuCount = Math.round(
        clampNum(req.body.spareOnuCount, 0, 200, member.spareOnuCount)
      );
    }
    if (req.body?.spareSplitters !== undefined) {
      member.spareSplitters = Math.round(
        clampNum(req.body.spareSplitters, 0, 200, member.spareSplitters)
      );
    }
    member.lastCheckInAt = new Date().toISOString();
    broadcastFieldEvent(
      'stock:updated',
      `${member.unitCode} kit stock synced (${member.spareFiberMeters}m fiber · ${member.spareOnuCount} ONUs)`
    );
    res.json({ member: sanitizeStaffForClient(member) });
  });

  app.post('/api/field/mobile/job', (req, res) => {
    const member = resolveStaffByToken(req);
    if (!member) {
      res.status(401).json({ error: 'Invalid, expired, or revoked mobile link.' });
      return;
    }
    const jobId = cleanStr(req.body?.jobId, 80);
    const job = fieldStore.jobs.find((j) => j.id === jobId && j.staffId === member.id);
    if (!job) {
      res.status(404).json({ error: 'Assigned job not found for this technician.' });
      return;
    }

    const statusRaw = cleanStr(req.body?.status, 20);
    if (
      statusRaw === 'assigned' ||
      statusRaw === 'en_route' ||
      statusRaw === 'on_site' ||
      statusRaw === 'resolved'
    ) {
      job.status = statusRaw;
      if (statusRaw === 'en_route') member.status = 'en_route';
      else if (statusRaw === 'on_site') member.status = 'on_site';
      else if (statusRaw === 'resolved') member.status = 'standby';
    }

    const nextFiber = Math.round(clampNum(req.body?.fiberUsedM, 0, 2000, job.fiberUsedM));
    const nextOnus = Math.round(clampNum(req.body?.onusUsed, 0, 50, job.onusUsed));
    const nextSplitters = Math.round(clampNum(req.body?.splittersUsed, 0, 50, job.splittersUsed));

    // Apply only incremental delta to technician's carried kit stock (idempotent!)
    member.spareFiberMeters = Math.max(0, member.spareFiberMeters - (nextFiber - job.fiberUsedM));
    member.spareOnuCount = Math.max(0, member.spareOnuCount - (nextOnus - job.onusUsed));
    member.spareSplitters = Math.max(0, member.spareSplitters - (nextSplitters - job.splittersUsed));

    job.fiberUsedM = nextFiber;
    job.onusUsed = nextOnus;
    job.splittersUsed = nextSplitters;

    const note = cleanStr(req.body?.completionNote, 500);
    if (note !== undefined && typeof req.body?.completionNote === 'string') {
      job.completionNote = note;
      if (note) member.latestNote = `${job.title}: ${note.slice(0, 140)}`;
    }

    if (req.body?.beforePhotoUrl !== undefined) {
      job.beforePhotoUrl = cleanImageDataUrl(req.body.beforePhotoUrl);
    }
    if (req.body?.afterPhotoUrl !== undefined) {
      job.afterPhotoUrl = cleanImageDataUrl(req.body.afterPhotoUrl);
    }
    if (req.body?.customerSignatureUrl !== undefined) {
      job.customerSignatureUrl = cleanImageDataUrl(req.body.customerSignatureUrl, 120_000);
    }
    if (typeof req.body?.signedByName === 'string') {
      job.signedByName = cleanStr(req.body.signedByName, 80);
    }

    job.updatedAt = new Date().toISOString();
    member.lastCheckInAt = job.updatedAt;

    broadcastFieldEvent(
      'job:updated',
      `${member.unitCode} updated "${job.title}" → ${job.status}`
    );
    res.json({
      member: sanitizeStaffForClient(member),
      job,
      jobs: fieldStore.jobs.filter((j) => j.staffId === member.id),
    });
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`NetCore Jarvis Business OS listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
