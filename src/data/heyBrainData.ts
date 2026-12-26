import type {
  DepartmentRuntimeState,
  HeyBrainAuditEntry,
  HeyBrainItem,
} from '../types';

export const INITIAL_HEYBRAIN_ITEMS: HeyBrainItem[] = [
  {
    id: 'HB-001',
    title: 'Optical Fiber Cut Escalation Playbook',
    source: 'Playbook',
    classification: 'internal',
    summary: 'Standard cascade when any primary OLT trunk drops below optical threshold.',
    content:
      'Step 1: NOC verifies LOS alarms and prepares redundant ring shift (requires HITL approval). Step 2: Field Ops dispatches nearest FTTH splicing crew with spare ADSS fiber & ONUs. Step 3: Support updates IVR ETA in Nepali-English. Step 4: CMO drafts transparent CMS status banner.',
    allowedDepartments: ['network_noc', 'field_support', 'sales_cms', 'it_devops'],
    citationsCount: 18,
    updatedAt: 'Today · 14:20',
    lastAccessedBy: 'CTO · AG-07 Auto-Reroute',
  },
  {
    id: 'HB-002',
    title: 'Human-in-the-Loop Approval Guardrails',
    source: 'Policy',
    classification: 'internal',
    summary: 'Actions that always require explicit human approval before tool execution.',
    content:
      'Mandatory approval gates apply to: OLT reboots & backbone reroutes, live CMS banner publishing, ERP Purchase Orders above NPR 50,000, SLA credits/refunds, external Gmail sends, Google Sheets writes, Drive uploads, and outbound webhooks.',
    allowedDepartments: [
      'network_noc',
      'it_devops',
      'field_support',
      'hr_admin',
      'sales_cms',
      'finance_erp',
      'legal_compliance',
    ],
    citationsCount: 31,
    updatedAt: 'Today · 09:05',
    lastAccessedBy: 'CFO · AG-96 Policy Enforcer',
  },
  {
    id: 'HB-003',
    title: 'ONU & Fiber Reorder Thresholds',
    source: 'ERP',
    classification: 'internal',
    summary: 'Minimum regional warehouse stock levels before auto-PO drafting triggers.',
    content:
      'Dual-Band Wi-Fi 6 ONU reorder level is 350 units (currently 318 — PO draft queued). 1:16 Optical PLC Splitter reorder level is 80 units (currently 62). 48-Core ADSS Fiber Drum minimum buffer is 8 drums.',
    allowedDepartments: ['finance_erp', 'field_support'],
    citationsCount: 12,
    updatedAt: 'Today · 13:45',
    lastAccessedBy: 'CFO · AG-83 Auto-PO Drafter',
  },
  {
    id: 'HB-004',
    title: 'NTA IPDR & CGNAT Log Retention Policy',
    source: 'NTA',
    classification: 'restricted',
    summary: 'Mandatory regulatory data retention rules for Nepal Telecom Authority audits.',
    content:
      'All RADIUS authentication logs, CGNAT translation records, and subscriber IPDR archives must remain continuously stored and tamper-evident. Any bulk export of subscriber records requires explicit CEO and Legal sign-off.',
    allowedDepartments: ['legal_compliance', 'it_devops', 'network_noc'],
    citationsCount: 9,
    updatedAt: 'Yesterday',
    lastAccessedBy: 'CFO · AG-87 Retention Auditor',
  },
  {
    id: 'HB-005',
    title: 'High-ARPU Churn Prevention & SLA Credit Matrix',
    source: 'Billing',
    classification: 'restricted',
    summary: 'Discount and credit eligibility thresholds for impacted SME and enterprise accounts.',
    content:
      'Accounts with 2+ high-latency tickets within 7 days and overdue/due renewal status qualify for up to a 15% retention SLA credit proposed by Finance Agent. Over-sharing outside Finance/Legal triggers an exposure sweep flag.',
    allowedDepartments: ['finance_erp', 'sales_cms', 'legal_compliance', 'field_support', 'hr_admin'],
    citationsCount: 14,
    updatedAt: 'Today · 12:15',
    lastAccessedBy: 'CFO · AG-75 Churn Analyst',
  },
  {
    id: 'HB-006',
    title: 'Bilingual Nepali-English Support Tone Guide',
    source: 'CMS',
    classification: 'public',
    summary: 'Voice and messaging clarity guidelines for customer outage banners and IVR scripts.',
    content:
      'Keep outage notices empathetic, factual, and clear in Nepali-English mix when responding to local prompts (e.g. estimated repair time + reassurance). Never disclose internal router IPs, credentials, or vendor SLA disputes.',
    allowedDepartments: ['sales_cms', 'field_support', 'hr_admin'],
    citationsCount: 22,
    updatedAt: 'Today · 10:40',
    lastAccessedBy: 'CMO · AG-62 Banner Publisher',
  },
  {
    id: 'HB-007',
    title: 'Field Technician Shift & Safety SOP',
    source: 'Policy',
    classification: 'internal',
    summary: 'Maximum shift hours, pole-climbing safety checklist, and monsoon storm readiness.',
    content:
      'Keep FTTH splicing crew shift utilization under 75% during normal ops. Enforce harness and insulated-ladder checks prior to pole work. Stage spare fusion splicers and 400m+ fiber drums ahead of storm alerts.',
    allowedDepartments: ['hr_admin', 'field_support'],
    citationsCount: 7,
    updatedAt: 'Yesterday',
    lastAccessedBy: 'COO · AG-44 Shift Roster',
  },
  {
    id: 'HB-008',
    title: 'Webhook & REST Connector Security Standard',
    source: 'Policy',
    classification: 'restricted',
    summary: 'Strict HTTPS-only outbound rule blocking loopback and internal metadata hosts.',
    content:
      'External integrations routed via the server proxy must use HTTPS, enforce a 10-second timeout, never store bearer tokens in browser localStorage, and require explicit Human-in-the-Loop confirmation before mutating external state.',
    allowedDepartments: ['it_devops', 'legal_compliance', 'network_noc'],
    citationsCount: 11,
    updatedAt: 'Today · 08:30',
    lastAccessedBy: 'CTO · AG-17 Webhook Reliability',
  },
];

export const INITIAL_HEYBRAIN_AUDIT: HeyBrainAuditEntry[] = [
  {
    id: 'hba-1',
    timestamp: '15:02:14',
    brainId: 'HB-001',
    brainTitle: 'Optical Fiber Cut Escalation Playbook',
    actor: 'CTO · AG-04 Packet Loss Triage',
    departmentId: 'network_noc',
    action: 'cited',
    detail: 'Retrieved escalation threshold after peak latency rose on primary trunk.',
  },
  {
    id: 'hba-2',
    timestamp: '14:55:10',
    brainId: 'HB-003',
    brainTitle: 'ONU & Fiber Reorder Thresholds',
    actor: 'CFO · AG-83 Auto-PO Drafter',
    departmentId: 'finance_erp',
    action: 'cited',
    detail: 'Matched 318 ONUs against 350 reorder floor to draft Purchase Order.',
  },
  {
    id: 'hba-3',
    timestamp: '14:40:02',
    brainId: 'HB-004',
    brainTitle: 'NTA IPDR & CGNAT Log Retention Policy',
    actor: 'Legal · AG-87 Retention Auditor',
    departmentId: 'legal_compliance',
    action: 'cited',
    detail: 'Verified daily log continuity against regulatory archive policy.',
  },
];

export const INITIAL_DEPARTMENT_RUNTIME: DepartmentRuntimeState[] = [
  {
    id: 'network_noc',
    status: 'degraded',
    activeLoadPct: 78,
    openItems: 4,
    lastEvent: 'Peak evening packet loss monitoring across core trunk.',
  },
  {
    id: 'it_devops',
    status: 'healthy',
    activeLoadPct: 44,
    openItems: 2,
    lastEvent: 'RADIUS auth nominal at 14 ms · 3 connectors ready.',
  },
  {
    id: 'field_support',
    status: 'degraded',
    activeLoadPct: 68,
    openItems: 14,
    lastEvent: 'FTTH crews balancing L1/L2 Nepali-English triage queue.',
  },
  {
    id: 'hr_admin',
    status: 'healthy',
    activeLoadPct: 52,
    openItems: 1,
    lastEvent: 'All rapid-response crews under 72% shift utilization.',
  },
  {
    id: 'sales_cms',
    status: 'healthy',
    activeLoadPct: 61,
    openItems: 3,
    lastEvent: 'Outage notice banner drafted in CMS awaiting approval.',
  },
  {
    id: 'finance_erp',
    status: 'degraded',
    activeLoadPct: 71,
    openItems: 5,
    lastEvent: 'ONU stock at 318 (below 350) · PO draft pending sign-off.',
  },
  {
    id: 'legal_compliance',
    status: 'healthy',
    activeLoadPct: 39,
    openItems: 1,
    lastEvent: 'NTA log retention verified · 1 restricted doc flagged for review.',
  },
];

export const DEPT_QUICK_COMMANDS = [
  {
    label: 'HeyBrain outage playbook',
    prompt: 'HeyBrain bata fiber cut playbook ra HITL approval rules dekhaau',
  },
  {
    label: 'Simulate multi-dept incident',
    prompt: 'Network & NOC incident simulate gara ra sabai 7 department coordinate gara',
  },
  {
    label: 'CFO & CMO churn brief',
    prompt: 'CFO ra CMO coordinate garera high churn risk ra CMS banner status deu',
  },
  {
    label: 'Restore all departments',
    prompt: 'Restore all 7 departments to nominal state',
  },
];
