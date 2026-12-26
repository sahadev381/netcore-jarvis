export type ZoneStatus = 'healthy' | 'degraded' | 'critical';

export type WorkspaceView =
  | 'command'
  | 'org'
  | 'heybrain'
  | 'tools'
  | 'cms_erp'
  | 'approvals'
  | 'ops'
  | 'settings';

export type ChiefId = 'ceo' | 'cto' | 'coo' | 'cmo' | 'cfo';

export type DepartmentId =
  | 'network_noc'
  | 'it_devops'
  | 'field_support'
  | 'hr_admin'
  | 'sales_cms'
  | 'finance_erp'
  | 'legal_compliance';

export type AutonomyTier = 'auto' | 'notify' | 'approval';

export type ToolKey =
  | 'olt'
  | 'radius'
  | 'tr069'
  | 'cms'
  | 'erp'
  | 'billing'
  | 'gmail'
  | 'sheets'
  | 'drive'
  | 'webhook'
  | 'rest';

export type AgentId =
  | 'noc'
  | 'dispatch'
  | 'support'
  | 'growth'
  | 'finance'
  | 'supply'
  | 'hr'
  | 'devops'
  | 'compliance';

export type ActiveDrawer = 'none' | 'agents' | 'metrics' | 'activity' | 'zone';

export type SimulationActionType =
  | 'none'
  | 'baneshwor_cut'
  | 'lalitpur_latency'
  | 'restore_all'
  | 'reroute_traffic'
  | 'dispatch_tech';

export interface NetworkZone {
  id: string;
  name: string;
  code: string;
  oltLabel: string;
  position: [number, number, number];
  status: ZoneStatus;
  subscribers: number;
  activeSubscribers: number;
  bandwidthGbps: number;
  capacityGbps: number;
  latencyMs: number;
  packetLossPct: number;
  uptimePct: number;
  openTickets: number;
  revenueTodayNpr: number;
  affectedSubscribers: number;
  summary: string;
}

export interface FiberLink {
  id: string;
  from: string;
  to: string;
  status: ZoneStatus;
  utilizationPct: number;
  lengthKm: number;
  label: string;
  backupActive?: boolean;
}

export interface FieldTechnician {
  id: string;
  name: string;
  unitCode: string;
  currentZoneId: string;
  targetZoneId: string;
  status: 'patrol' | 'dispatched' | 'repairing' | 'standby';
  etaMinutes: number;
  spareFiberMeters: number;
  spareOnuCount: number;
  position: [number, number, number];
  routePoints: [number, number, number][];
}

export interface IspAgent {
  id: AgentId;
  number: string;
  department: string;
  name: string;
  coreResponsibility: string;
  agenticRole: string;
  mcpIntegrations: string[];
  state: 'monitoring' | 'coordinating' | 'executing' | 'awaiting_approval';
  lastTask: string;
  actionsToday: number;
  focusZoneId?: string;
}

export interface ExecutiveChief {
  id: ChiefId;
  title: string;
  name: string;
  mandate: string;
  departmentIds: DepartmentId[];
  primaryTools: ToolKey[];
  status: 'active' | 'coordinating' | 'awaiting_approval';
  lastDirective: string;
}

export interface Department {
  id: DepartmentId;
  number: string;
  name: string;
  shortName: string;
  chiefId: ChiefId;
  coReportChiefId?: ChiefId;
  description: string;
  allowedTools: ToolKey[];
  headcount: number;
}

export interface SubAgent {
  id: string; // AG-01 .. AG-99
  name: string;
  departmentId: DepartmentId;
  chiefId: ChiefId;
  role: string;
  autonomy: AutonomyTier;
  tools: ToolKey[];
  enabled: boolean;
  tasksToday: number;
  lastNote: string;
}

export interface ToolConnector {
  id: string;
  name: string;
  category: 'isp' | 'webhook' | 'rest';
  url: string;
  method: 'GET' | 'POST' | 'PUT';
  samplePayload: string;
  departmentIds: DepartmentId[];
  requiresApproval: boolean;
  enabled: boolean;
  lastStatus?: string;
  lastTestedAt?: string;
}

export interface CmsItem {
  id: string;
  type: 'banner' | 'page' | 'promo';
  title: string;
  slug: string;
  content: string;
  status: 'draft' | 'published';
  updatedAt: string;
  updatedBy: string;
}

export interface ErpItem {
  id: string;
  sku: string;
  name: string;
  category: 'ONU' | 'Fiber' | 'Splitter' | 'Router' | 'Tools';
  quantity: number;
  reorderLevel: number;
  unitCostNpr: number;
  location: string;
  poStatus: 'none' | 'draft' | 'pending_approval' | 'ordered';
}

export interface BillingRecord {
  id: string;
  accountCode: string;
  customerName: string;
  zoneId: string;
  planName: string;
  amountNpr: number;
  status: 'paid' | 'due' | 'overdue' | 'credited';
  churnRisk: 'low' | 'medium' | 'high';
  note: string;
}

export interface AutomationRule {
  id: string;
  name: string;
  trigger: string;
  agentId: string;
  targetTool: ToolKey;
  mode: AutonomyTier;
  enabled: boolean;
}

export interface ActivityEntry {
  id: string;
  timestamp: string;
  agentId: AgentId | ChiefId | 'core';
  agentName: string;
  summary: string;
  detail: string;
  severity: 'info' | 'warning' | 'critical' | 'resolved';
  zoneId?: string;
}

export type ApprovalActionType =
  | 'reboot_olt'
  | 'reroute_backbone'
  | 'issue_sla_refund'
  | 'approve_po'
  | 'dispatch_crew'
  | 'publish_cms'
  | 'send_gmail'
  | 'append_sheet'
  | 'create_drive_doc'
  | 'execute_webhook'
  | 'disconnect_pppoe'
  | 'tr069_reboot'
  | 'send_renewal_batch';

export interface ApprovalRequest {
  id: string;
  title: string;
  agentId: string;
  chiefId?: ChiefId;
  tool?: ToolKey;
  riskLevel: 'medium' | 'high';
  description: string;
  impact: string;
  actionType: ApprovalActionType;
  zoneId?: string;
  payload?: Record<string, unknown>;
  status: 'pending' | 'approved' | 'denied';
  operatorNote?: string;
  createdAt: string;
  resolvedAt?: string;
}

export interface IspTelemetry {
  totalBandwidthGbps: number;
  capacityGbps: number;
  activeUsers: number;
  totalSubscribers: number;
  revenueTodayNpr: number;
  revenueForecastNpr: number;
  openTickets: number;
  avgPacketLossPct: number;
  churnRiskAccounts: number;
  onuStockLevel: number;
}

export interface ToolProposal {
  tool: ToolKey;
  actionType: ApprovalActionType;
  title: string;
  description: string;
  impact: string;
  riskLevel: 'medium' | 'high';
  payload: Record<string, unknown>;
  subAgentId?: string;
  zoneId?: string;
}

export interface OrchestratorResponse {
  reply: string;
  leadChief: ChiefId;
  activeDepartmentIds?: DepartmentId[];
  activeSubAgentIds: string[];
  citedBrainIds?: string[];
  focusZoneId: string | null;
  simulationAction: SimulationActionType;
  openPanel: ActiveDrawer;
  openView?: WorkspaceView | 'keep';
  agentActions: {
    agentId: AgentId;
    summary: string;
    detail: string;
    severity: 'info' | 'warning' | 'critical' | 'resolved';
  }[];
  approvalRequest: {
    title: string;
    agentId: AgentId;
    chiefId?: ChiefId;
    tool?: ToolKey;
    riskLevel: 'medium' | 'high';
    description: string;
    impact: string;
    actionType: ApprovalActionType;
    zoneId?: string;
    payload?: Record<string, unknown>;
  } | null;
}

export interface RevenuePoint {
  hour: string;
  actual: number;
  forecast: number;
}

export type HeyBrainClassification = 'public' | 'internal' | 'restricted';

export interface HeyBrainItem {
  id: string; // HB-001 ..
  title: string;
  source: 'Policy' | 'Playbook' | 'CMS' | 'ERP' | 'Google Drive' | 'Billing' | 'NTA';
  classification: HeyBrainClassification;
  summary: string;
  content: string;
  allowedDepartments: DepartmentId[];
  citationsCount: number;
  updatedAt: string;
  lastAccessedBy?: string;
}

export interface HeyBrainAuditEntry {
  id: string;
  timestamp: string;
  brainId: string;
  brainTitle: string;
  actor: string;
  departmentId: DepartmentId | 'ceo';
  action: 'cited' | 'blocked' | 'updated' | 'exposure_fix';
  detail: string;
}

export interface DepartmentRuntimeState {
  id: DepartmentId;
  status: ZoneStatus;
  activeLoadPct: number;
  openItems: number;
  lastEvent: string;
}

export interface BusinessOsState {
  version: number;
  chiefs: ExecutiveChief[];
  subAgents: SubAgent[];
  connectors: ToolConnector[];
  cmsItems: CmsItem[];
  erpItems: ErpItem[];
  billingRecords: BillingRecord[];
  automationRules: AutomationRule[];
  approvals: ApprovalRequest[];
  activity: ActivityEntry[];
  heyBrainItems: HeyBrainItem[];
  heyBrainAudit: HeyBrainAuditEntry[];
  heyBrainEndpoint: string;
  infraConnectors: InfrastructureConnector[];
  paymentTxns: PaymentTransaction[];
  renewalRules: RenewalRule[];
  scheduledRoutines: ScheduledRoutine[];
}

export type ConnectorDeviceType =
  | 'olt'
  | 'mikrotik'
  | 'router'
  | 'server'
  | 'erp'
  | 'crm';

export type ConnectorAccessLevel = 'none' | 'read' | 'approval';

export interface InfrastructureConnector {
  id: string;
  name: string;
  type: ConnectorDeviceType;
  vendor: string;
  baseUrl: string;
  healthPath: string;
  method: 'GET' | 'POST' | 'PUT';
  secretEnvName?: string;
  authHeaderType: 'none' | 'bearer' | 'x_api_key';
  samplePayload: string;
  enabled: boolean;
  departmentAccess: Record<DepartmentId, ConnectorAccessLevel>;
  lastStatus?: string;
  lastLatencyMs?: number;
  lastTestedAt?: string;
}

export type FieldStaffStatus = 'standby' | 'en_route' | 'on_site' | 'offline';

export type FieldJobStatus = 'assigned' | 'en_route' | 'on_site' | 'resolved';

export interface FieldStaffLinkMeta {
  tokenPreview: string;
  expiresAt: string;
  revoked: boolean;
  createdAt: string;
}

export interface FieldTrailPoint {
  lat: number;
  lng: number;
  landmark: string;
  status: FieldStaffStatus;
  timestamp: string;
}

export interface FieldStaffMember {
  id: string;
  unitCode: string;
  name: string;
  phone: string;
  assignedZone: string;
  status: FieldStaffStatus;
  lastLat: number | null;
  lastLng: number | null;
  lastAccuracyM: number | null;
  lastLandmark: string;
  lastCheckInAt: string | null;
  spareFiberMeters: number;
  spareOnuCount: number;
  spareSplitters: number;
  latestNote: string;
  activeLink: FieldStaffLinkMeta | null;
  trail?: FieldTrailPoint[];
}

export interface FieldJob {
  id: string;
  staffId: string;
  title: string;
  location: string;
  priority: 'normal' | 'high' | 'critical';
  status: FieldJobStatus;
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

export interface FieldSyncSnapshot {
  staff: FieldStaffMember[];
  jobs: FieldJob[];
  serverTime: string;
}

export type VoicePersona = 'Charon' | 'Puck' | 'Kore' | 'Fenrir' | 'Zephyr';

export type VoiceLanguage = 'auto' | 'en-US' | 'ne-NP';

export type VoicePhase = 'idle' | 'listening' | 'transcribing' | 'thinking' | 'speaking';

export interface VoiceMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  chiefId?: ChiefId;
  citedBrainIds?: string[];
  timestamp: string;
  audioError?: string;
}

// =========================================================================
// Wave 1 Operations Hub Types (#01, #03, #04, #23, #34, #38, #91)
// =========================================================================

export interface GponPonPort {
  id: string;
  oltName: string;
  slotPort: string;
  zone: string;
  subscribers: number;
  rxAvgDbm: number;
  rxWorstDbm: number;
  txDbm: number;
  losCount: number;
  tempC: number;
}

export interface MikrotikSession {
  id: string;
  username: string;
  routerName: string;
  ipAddress: string;
  macAddress: string;
  uptime: string;
  rxMbps: number;
  txMbps: number;
  profile: string;
  pool: string;
  status: 'active' | 'throttled' | 'disconnected';
}

export interface BgpPeer {
  id: string;
  peerName: string;
  asn: string;
  routerName: string;
  state: 'established' | 'degraded' | 'idle';
  uptime: string;
  prefixesReceived: number;
  latencyMs: number;
  packetLossPct: number;
}

export interface Tr069Device {
  id: string;
  accountCode: string;
  customerName: string;
  serial: string;
  model: string;
  wifiChannel: string;
  connectedDevices: number;
  rxDbm: number;
  uptime: string;
  firmware: string;
  online: boolean;
  lastDiagnostic: string;
}

export type PaymentGatewayId = 'esewa' | 'khalti' | 'connectips' | 'fonepay';

export interface PaymentTransaction {
  id: string;
  gateway: PaymentGatewayId;
  refCode: string;
  accountCode: string;
  customerName: string;
  amountNpr: number;
  expectedNpr: number;
  status: 'matched' | 'mismatch' | 'unclaimed' | 'verified';
  timestamp: string;
  note: string;
}

export interface RenewalRule {
  id: string;
  offsetLabel: '-7d' | '-3d' | '-1d' | 'due';
  channel: 'sms' | 'whatsapp' | 'email';
  enabled: boolean;
  template: string;
  targetCount: number;
  lastSentAt: string;
}

export interface ScheduledRoutine {
  id: string;
  name: string;
  schedule: string;
  chiefId: ChiefId;
  agentId: string;
  departmentId: DepartmentId;
  description: string;
  enabled: boolean;
  requiresApproval: boolean;
  lastRunAt: string;
  lastStatus: 'idle' | 'ok' | 'queued_approval';
}


