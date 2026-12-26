# NetCore Jarvis — 99 New Feature Expansion Plan

This roadmap proposes **99 net-new features** beyond everything already built in NetCore Jarvis (3D 7-department hub, 99-agent directory, HeyBrain vault, Google Workspace OAuth, basic CMS/ERP/Billing, Voice Assistant, Settings connectors/RBAC, and Field Staff mobile link). Each feature is tailored to real ISP operations in Nepal (FTTH/GPON, MikroTik/BNG, NTA compliance, local payment gateways, and AI-agentic HITL automation).

## User Review & Critical Decisions

> [!IMPORTANT]
> **Plan-only roadmap — no code changes have been made.** Clicking **Proceed** will not build all 99 features at once. Before execution begins, pick which Wave or numbered features you want built first.

- **Recommended First Batch (Wave 1 — Quick Wins, 8 features)**: `#01`, `#04`, `#12`, `#14`, `#23`, `#34`, `#38`, `#91` (optical signal alerts, MikroTik live session inspector, live map pin tracking, before/after splice photo proof, TR-069 remote reboot workflow, eSewa/Khalti/ConnectIPS reconciliation, auto renewal reminders, and scheduled autonomous agent routines).
- **Open Choice — Persistence Upgrade**: Current data uses browser `localStorage` plus a local server JSON file for Field Staff. Moving to Wave 2/3 (billing history, photos, SLA logs, multi-branch RBAC) will benefit from a hosted database (Firestore or PostgreSQL).
- **Open Choice — External Messaging Channels**: WhatsApp Business API, Viber Business, and SMS gateways (Sparrow/Aakash) require real vendor credentials stored as server environment variables.

## 1. Overview & Core Concept

- **What It Does**: Evolves NetCore Jarvis from a unified 3D command center and settings hub into a complete, production-ready ISP operating system covering every layer from optical power physics to NTA regulatory filings and autonomous revenue recovery.
- **Target Audience / Persona**: ISP Founder/CEO, NOC Lead, Field Dispatch Supervisor, Support Manager, Finance/Billing Officer, HR Admin, Legal/Compliance Officer, and FTTH Field Technicians.
- **Key Value**: Cuts MTTR (mean time to repair), prevents revenue leakage and customer churn, automates repetitive Level-1/Level-2 ISP tasks under Human-in-the-Loop guardrails, and scales operations without hiring linearly.

## 2. Prioritized Rollout Waves

```
┌─────────────────────────────────────────────────────────────────────────┐
│ WAVE 1: Reliability & Revenue Fast-Track (Weeks 1–3)                    │
│ Optical RX alerts, BGP/PPPoE views, Field live map & photo proof,       │
│ TR-069 actions, Nepal payment gateways, SMS/WhatsApp due reminders      │
└────────────────────────────────────┬────────────────────────────────────┘
                                     ▼
┌─────────────────────────────────────────────────────────────────────────┐
│ WAVE 2: Operations, Growth & Field Intelligence (Weeks 4–7)             │
│ Fiber route OTDR map, Smart dispatch ETA, SLA auto-credits,             │
│ Referral/B2B pipelines, ONU barcode tracking, Shift & KPI engines       │
└────────────────────────────────────┬────────────────────────────────────┘
                                     ▼
┌─────────────────────────────────────────────────────────────────────────┐
│ WAVE 3: Compliance, Multi-Tenant & Autonomous Jarvis (Weeks 8–12)       │
│ NTA audit automation, Security anomaly defense, Multi-ISP white-label,  │
│ Voice incident war-room, Self-healing playbooks, Digital twin replays   │
└─────────────────────────────────────────────────────────────────────────┘
```

---

## 3. Complete 99 New Feature Catalog

### A. NOC, OLT, MikroTik & Core Network (01–11)

1. **GPON Optical Power (RX/TX dBm) Heatmap** — OLT/PON port wise weak signal (`< -25 dBm`) pahilai detect garera failure predict garne.
2. **Fiber Flap & LOS Storm Correlator** — 10+ ONUs ekai choti LOS huda single root-cause incident ma group garera spam alert rokne.
3. **Live MikroTik PPPoE / Hotspot Session Inspector** — Active session, uptime, IP pool usage, ra stuck session one-click disconnect (HITL approval).
4. **BGP Peer & Upstream IX Health Monitor** — Subisu/Vianet/NPIX/upstream peer BGP state, prefix count, ra route leak alert.
5. **Automated Bandwidth Burst / FUP Manager** — Heavy abuser wa peak-hour congestion ma temporary QoS queue suggestion/apply.
6. **Scheduled Config Backup & Diff Viewer** — Router/OLT config daily snapshot lera unauthorized change bhayeko line highlight garne.
7. **VLAN / IPv4 / IPv6 IPAM Planner** — Subnet exhaustion alert, CGNAT port block allocation, ra static IP conflict prevention.
8. **Multi-POP Ping / MTR Mesh Matrix** — Sabai branch/POP bich packet loss ra jitter matrix real-time ma herne.
9. **Planned Maintenance Window Scheduler** — Maintenance set garda auto customer SMS/CMS notice ra alert suppression chalne.
10. **Syslog & SNMP Trap AI Triager** — Raw noisy traps lai readable Nepali-English incident summary ma convert garne.
11. **Peak-Hour Capacity Upgrade Forecaster** — Last 90 days traffic growth herera kun link 45 din bhitra 80% pugchha bhanne forecast.

### B. Field Operations & Technician Mobile App Pro (12–22)

12. **Live Technician Map with Trail Replay** — Field staff ko GPS pin live map ma ra dina bhari ko route history herne.
13. **Before/After Splice & Installation Photo Proof** — Mobile app bata pole/fat box/router photo upload garepachi matra job close garne rule.
14. **Digital Customer Signature on Completion** — Naya installation/repair sakepachi customer ko touchscreen signature capture.
15. **QR / Barcode ONU & Drop-Cable Scanner** — Phone camera bata ONU serial/MAC scan garera customer account ra ERP stock auto-bind.
16. **Smart Nearest-Tech Auto-Dispatch (ETA)** — Skill, current job load, traffic distance, ra spare stock herera best crew recommend garne.
17. **Offline-First Field Queue & Auto-Sync** — Remote/basement area ma internet nabhayeda local queue ma save garera signal aayesi sync garne.
18. **Live Optical Power Meter Input Verification** — Tech le site ma nape ko dBm value threshold bhanda weak bhaye re-splice warning dine.
19. **FAT / Splitter / Pole GIS Asset Mapping** — Kun pole ma kun splitter box chha ra kati free port baki chha mobile mai herne/update garne.
20. **Emergency SOS / Safety Check-In Button** — Pole climbing wa night outage repair ma technician ko panic alert + GPS coordinate dispatch.
21. **Multi-Stop Route Optimizer & Fuel Log** — Ek din ko 6–10 tickets ko shortest path ra daily bike/van fuel expense submit.
22. **Supervisor Site Quality Audit Checklist** — Random completed installations lai QA pass/fail score dine workflow.

### C. Customer Support, TR-069 & Omnichannel (23–33)

23. **TR-069 / ACS One-Click Diagnostics** — Remote router reboot, Wi-Fi channel optimize, connected devices count, ra firmware check.
24. **WhatsApp & Viber Business Two-Way Desk** — Nepal ma dherai chalne channels bata ticket open, outage ETA, ra AI triage reply.
25. **Smart Outage IVR Banner Sync** — Area ma fiber cut bhayeko cha bhane customer le call/chat garda automatic ETA + ticket hold msg.
26. **Voice Call Sentiment & Escalation Radar** — Angry/repeat caller detect garera turuntai L2 supervisor ma priority escalation.
27. **Auto Ticket Deduplication & Parent Linking** — Same outage ko 100 customer tickets lai euta master incident ticket ma link garne.
28. **Customer Self-Service Speed & Wi-Fi Portal** — Customer le aafno bill, renewal, router password change, ra live area status herne link.
29. **Repeat-Ticket Root Cause Flagging** — 30 din ma 3+ patak complain gareko customer lai proactive senior tech visit schedule.
30. **Interactive Troubleshooting Guided Flows** — "Red LOS light", "Slow Wi-Fi", "No IP" step-by-step Nepali-English assistant flow.
31. **SLA Countdown Timers & Escalation Ladders** — Corporate/SME ticket 2 hr breach huna lagda CTO/COO lai auto alert.
32. **Post-Ticket CSAT Micro-Survey (SMS/WhatsApp)** — Job close bhayepachi 1-5 rating lera technician ra agent quality score update.
33. **Multi-Language Knowledge Base Auto-Draft** — Solved ticket bata HeyBrain-approved Nepali + English FAQ article auto-draft garne.

### D. Billing, Payments (Nepal Gateways) & Anti-Churn (34–44)

34. **eSewa, Khalti, ConnectIPS & Fonepay Reconciliation** — Webhook callbacks verify garera unpaid/mismatched transaction auto-match.
35. **Automated Grace-Period & Soft-Suspend Rules** — Expiry pachi 24/48 hr reminder -> speed throttle -> full PPPoE disconnect (HITL threshold).
36. **IRD-Ready VAT Invoice & Credit Note Engine** — Sequential Nepal VAT invoice PDF generation, PAN validation, ra immutable fiscal archive.
37. **Bulk Corporate / Multi-Branch Consolidated Billing** — Bank/hospital chain ko 20+ branch lai single contract/invoice ma bill garne.
38. **Multi-Channel Renewal Reminder Cadence** — Expiry -7d, -3d, -1d, ra due day ma SMS/Email/WhatsApp personalized payment link.
39. **AI Churn Risk Scoring & Win-Back Offers** — Downtime history + late payment + low usage herera 30 din aghi discount/upgrade offer draft.
40. **Dynamic Auto-Extension ("Promise to Pay")** — Loyal customer lai 24-hour emergency internet extend garne controlled self-service.
41. **Expense, Vendor Bill & Petty Cash Ledger** — Field crew allowances, pole rental, bandwidth upstream bills sabai ERP/Finance ma track.
42. **Revenue Leakage & Free-Account Auditor** — Active PPPoE session chha tara billing expired/zero cha bhane turuntai flag garne.
43. **Pro-Rata Plan Upgrade/Downgrade Calculator** — Mid-cycle speed boost wa relocation fee accurately auto-calculate garne.
44. **Cash Collection Settlement Board** — Door-to-door/branch cash collectors ko daily handoff variance track garne.

### E. Sales, Marketing, Referral & B2B Growth (45–55)

45. **Fiber Coverage Feasibility Checker** — Lead le map pin drop garda najik ko FAT box distance ra available port instantly dekhaune.
46. **B2B Leased Line SLA Proposal Generator** — Custom bandwidth, burstable option, failover SLA, ra pricing PDF draft.
47. **Customer Referral & Rewards Engine** — Existing user le sathi refer garda dubai jana lai bonus days auto-apply (fraud check sahit).
48. **Area-Based Campaign & Geo-Targeted Offers** — Free FAT ports bhayeko tole ma matra Dashain/Tihar/New Year promo run garne.
49. **Lead Pipeline Kanban & Follow-Up Autopilot** — Inquiry -> Survey -> Payment -> Install -> Live stage tracker with stale-lead nudges.
50. **Competitor Switcher Migration Pack** — Competitor outage spike bhayeko area ma migration buyout offer campaign draft.
51. **Reseller / Sub-ISP Franchise Portal** — Local cable partner/franchise commission, wallet balance, ra customer sub-accounts manage.
52. **Smart Package Upsell Recommender** — Constantly 90%+ plan utilize garne customer lai next tier plan personalized pitch.
53. **Digital KYC & Citizenship Upload Verification** — Naya connection ma photo/ID/location capture ra compliance approval queue.
54. **Installation Delay Tracker & Auto-Apology** — Survey pachi 48 hr bhitra install nabhayema sales/field lead lai escalate + ETA update.
55. **Quarterly Demand Heatmap for Fiber Expansion** — Unserved inquiry pins cluster garera next fiber rollout investment ROI rank garne.

### F. Inventory, FTTH Assets & Vendor Procurement (56–66)

56. **End-to-End Serialized Device Lifecycle** — Warehouse -> Tech Van -> Customer Home -> RMA Faulty -> Repaired/Scrap tracking.
57. **Auto-Reorder Point & Multi-Vendor RFQ Draft** — ONU/fiber drum/splitter stock low bhayesi 3 vendors lai quote email draft (HITL).
58. **Warehouse Transfer & Gate Pass Workflow** — Head store bata regional POP/branch ma stock pathauda QR sign-off.
59. **Fiber Drum Meterage Consumption Tracker** — Per-job drop wire vs backbone fiber cut-length reconcile garera theft/waste rokne.
60. **RMA & Warranty Claim Tracker** — Faulty router/SFP module ko manufacturer warranty expiry ra replacement follow-up.
61. **Non-Returned Equipment Recovery List** — Churned customer ko router/ONU deposit return wa pickup job auto-queue.
62. **Asset Depreciation & CapEx Valuation** — OLT chassis, tower, generator, batteries ko book value Finance sanga sync.
63. **Supplier Lead-Time & Defect Rate Scorecard** — Kun brand ko ONU sabai bhanda dherai fail hunchha ra delivery dhilo hunchha rank garne.
64. **Tool & Splicing Machine Calibration Log** — Fusion splicer, OTDR, power meter service dates ra technician custody record.
65. **Dead-Stock & Over-Allocation Alerts** — 60+ din unused warehouse items wa tech vans ma dherai hold bhayeko spare flag.
66. **Purchase Order Three-Way Match** — PO + Goods Received Note + Vendor Invoice amount verify garepachi matra payout approve.

### G. HR, Shifts, Payroll & Workforce Performance (67–77)

67. **24/7 NOC & Support Shift Roster Builder** — Auto-rotated morning/day/night shifts with fatigue/consecutive-night limits.
68. **Geo-Fenced Attendance & Clock-In/Out** — Office POP wa assigned field zone bhitra bata matra mobile attendance check-in.
69. **Technician Incentive & Per-Job Commission** — Verified installations, quick fault resolution, ra CSAT bonus auto-calculate.
70. **Leave, Swap & Backup Coverage AI** — Technician le leave mageko bela qualified replacement suggest garera shift auto-patch.
71. **Safety & Technical Certification Tracker** — Working-at-height, fiber splicing, Cisco/MikroTik cert expiry alerts.
72. **Workload Burnout & Overtime Detector** — Consecutive overtime garne NOC/field staff identify garera redistribute suggestion.
73. **Payroll Export & SSF/TDS Deduction Helper** — Nepal tax slab, SSF, OT, allowances sahit monthly payroll draft CSV/Sheet.
74. **Technician Skill Matrix & Training Path** — FTTH junior, splicing specialist, core routing L3 level wise dispatch matching.
75. **Daily Standup Digest (Voice/Text)** — Morning shift handover ma open outages, pending installs, ra VIP issues summary.
76. **Uniform, Helmet & Safety Gear Issue Log** — PPE checklist compliance per field crew before climbing jobs.
77. **Department OKR & Live SLA Bonus Board** — Sabai 7 department ko weekly target vs actual KPI transparent tracking.

### H. Legal, NTA Compliance, Security & Governance (78–88)

78. **NTA Regulatory Report Auto-Generator** — Subscriber count, bandwidth stats, downtime summary, ra tariff filing draft pack.
79. **Law Enforcement / Log Retention Vault** — Time-stamped NAT/PPPoE/IPDR retention policy tracking with strict audit-logged access.
80. **DDoS & Botnet Anomaly Alert Guard** — Outbound spam/SYN flood detect garera suspected compromised ONU isolate suggestion.
81. **Role-Based Approval Threshold Policies** — Refund `< NPR 2,000` auto, `2k–10k` CFO, `> 10k` CEO dual-approval rule engine.
82. **Two-Person Rule for Core Infrastructure** — Core BGP/OLT reboot ma 2 separate supervisor approvals required guard.
83. **Immutable Cryptographic Audit Trail** — Sabai approvals, settings edits, connector runs, ra mobile revocations tamper-evident log.
84. **SSO / MFA & Session Device Management** — Operator accounts ko 2FA enforcement, active session list, ra force logout.
85. **Secret Rotation & Connector Expiry Monitor** — API tokens 90 din purano bhaye rotate reminder (never showing raw values).
86. **Contract, Pole-Rent & NEA Lease Renewals** — Right-of-way, landlord POP rent, ra upstream contract renewal 60-day alert.
87. **Vendor Data Privacy & PII Masking Toggle** — Support/export screens ma customer phone/address/PAN role-wise auto-mask.
88. **Incident Post-Mortem (RCA) Report Builder** — Major outage sakepachi timeline, root cause, affected count, ra prevention tasks auto-draft.

### I. 3D Jarvis UX, Voice, HeyBrain & Multi-Agent Automation (89–99)

89. **Real-Time 3D Fiber Outage Pulse Links** — Actual live fault/load anusar 7-department core neural links ma packet speed/color dynamics.
90. **Visual Multi-Agent Workflow Canvas** — Drag-and-drop "If OLT Down → Notify Support → Stage Field → Hold CMS Banner" builder.
91. **Scheduled Autonomous Agent Routines (Cron)** — Daily 8 AM CEO brief, nightly stock audit, weekly churn sweep auto-run (HITL-safe).
92. **Multi-Agent Debate Mode for Big Decisions** — CFO vs CTO vs CMO le euta major CAPEX/expansion idea ma pros/cons debate garera CEO verdict dine.
93. **HeyBrain Document Ingestion & Auto-Tagging** — PDF/CSV/SOP upload garda auto chunk, summary, classification, ra department permissions suggest.
94. **HeyBrain Conflict & Outdated Policy Detector** — Dui ota SOP ma conflicting pricing/SLA number bhaye operator lai flag garne.
95. **Jarvis Voice "War-Room" Incident Briefing** — Active outage ma voice command `"Status update deu"` garda 15-sec live briefing + action checklist.
96. **Multi-Branch / Multi-ISP Workspace Switcher** — Euta Jarvis OS bata multiple cities/subsidiaries/ISPs separate data boundary ma manage.
97. **Historical Time-Scrubber ("Replay Last 24h")** — 3D hub ra department telemetry lai pichla 24 ghanta ma rewind garera incident progression herne.
98. **Executive Wallboard / NOC TV Kiosk Mode** — Auto-rotating full-screen high-contrast display NOC room TV ko lagi.
99. **Webhook & External Tool Sandbox Simulator** — Live OLT/MikroTik/ERP ma touch nagari fake fault/event fire garera all 99 agents dry-run test garne.

---

## 4. Technical Architecture Evolution (High-Level)

```
┌────────────────────────────────────────────────────────────────────────┐
│            NetCore Jarvis UI (3D Command · Settings · Mobile)          │
│     Operators (Desktop/TV Kiosk)       Technicians (Offline-First PWA) │
└───────────────────┬────────────────────────────────┬───────────────────┘
                    │ HTTPS / SSE                    │ Bearer Token API
                    ▼                                ▼
┌────────────────────────────────────────────────────────────────────────┐
│            Unified Agentic Backend & HITL Policy Engine                │
│  ┌──────────────────┐  ┌──────────────────┐  ┌──────────────────────┐  │
│  │ CEO + 99 Agents  │  │ HeyBrain Vault   │  │ Cron & Event Bus     │  │
│  │ & Debate Engine  │  │ (Docs/SOP/Audit) │  │ (Alerts/SLA/Outages) │  │
│  └────────┬─────────┘  └────────┬─────────┘  └──────────┬───────────┘  │
│           └─────────────────────┼───────────────────────┘              │
│                                 ▼                                      │
│  ┌──────────────────────────────────────────────────────────────────┐  │
│  │ Secure Connector Hub (Read / Approval / Two-Person Guardrails)   │  │
│  └──────────────────────────────────────────────────────────────────┘  │
└───────┬──────────────────┬──────────────────┬──────────────────┬───────┘
        ▼                  ▼                  ▼                  ▼
  OLT / MikroTik     Nepal Payments     WhatsApp / SMS      Persistent DB
  TR-069 / BGP       (eSewa / Khalti)   & IRD / NTA Docs    (SQL / Firestore)
```

> [!NOTE]
> For real hardware connectors (OLT, MikroTik, TR-069, Syslog) and payment webhooks, keep all credentials in server environment variables and expose on-premise routers strictly through encrypted HTTPS tunnels or VPN gateways.

## 5. Recommended Next Step

Reply with which **Wave** (`Wave 1`, `Wave 2`, or `Wave 3`) or specific **feature numbers** (for example: `#01, #03, #12, #13, #34`) you want built first, and confirm whether you want to stay on local storage + server JSON or upgrade to a persistent database first.
