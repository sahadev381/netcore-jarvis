<div align="center">

# NetCore Jarvis

### 3D holographic AI command center for a Nepali fibre ISP

**5 C-suite agents Â· 7 departments Â· 99 specialised sub-agents Â· a governed context layer (HeyBrain) Â· live Gemini orchestration & bilingual voice Â· Human-in-the-Loop guardrails**

[![React](https://img.shields.io/badge/React-19-61dafb?logo=react&logoColor=0b1426)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.x-3178c6?logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Vite](https://img.shields.io/badge/Vite-8-646cff?logo=vite&logoColor=white)](https://vite.dev)
[![Three.js](https://img.shields.io/badge/Three.js-r187-000000?logo=three.js&logoColor=white)](https://threejs.org)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06b6d4?logo=tailwindcss&logoColor=white)](https://tailwindcss.com)
[![Express](https://img.shields.io/badge/Express-4-000000?logo=express&logoColor=white)](https://expressjs.com)
[![Gemini](https://img.shields.io/badge/Gemini-AI-8e75b2?logo=googlegemini&logoColor=white)](https://ai.google.dev)

<img src="docs/screenshots/01-command-center.png" alt="NetCore Jarvis 3D Command Center" width="100%" />

</div>

---

## Table of Contents

- [Overview](#overview)
- [Screenshots](#screenshots)
- [Feature Tour](#feature-tour)
  - [1. 3D Command Center](#1-3d-command-center)
  - [2. Executive Org: 5 Chiefs, 7 Departments, 99 Agents](#2-executive-org-5-chiefs-7-departments-99-agents)
  - [3. HeyBrain â€” Governance-Aware Shared Context](#3-heybrain--governance-aware-shared-context)
  - [4. Gemini CEO Orchestrator](#4-gemini-ceo-orchestrator)
  - [5. Two-Way Voice Assistant (English / Nepali / Nepali-English)](#5-two-way-voice-assistant-english--nepali--nepali-english)
  - [6. Human-in-the-Loop (HITL) Approvals](#6-human-in-the-loop-hitl-approvals)
  - [7. Operations Hub](#7-operations-hub)
  - [8. Field Staff Live Hub & Mobile Companion](#8-field-staff-live-hub--mobile-companion)
  - [9. CMS, ERP & Billing Console](#9-cms-erp--billing-console)
  - [10. System Tools & Connectors](#10-system-tools--connectors)
  - [11. Settings, RBAC & Field Staff Links](#11-settings-rbac--field-staff-links)
- [Architecture](#architecture)
- [Tech Stack](#tech-stack)
- [Getting Started](#getting-started)
- [Environment Variables](#environment-variables)
- [API Reference](#api-reference)
- [Project Structure](#project-structure)
- [Security & Safety Design](#security--safety-design)
- [Roadmap â€” 99-Feature Expansion Plan](#roadmap--99-feature-expansion-plan)
- [Author](#author)

---

## Overview

**NetCore Jarvis** is a full-stack, agentic ISP operating system built around a live 3D command center. It is designed for a Kathmandu Valley fibre ISP (FTTH / GPON) and brings network operations, field dispatch, customer support, HR, growth/CMS, finance/ERP and NTA compliance into a single room â€” with **Jarvis CEO Core (Gemini)** coordinating the departments and every mutating action gated by a **Human-in-the-Loop** approval policy.

| Pillar | What ships in this repo |
| --- | --- |
| **Executive core** | 5 C-suite agents (CEO, CTO, COO, CMO, CFO), 7 departments, **99 specialised sub-agents** (`AG-01` â€¦ `AG-99`) |
| **3D command center** | Three.js scene with 7 department hubs orbiting a central HeyBrain core, animated neural spokes, camera fly-to, live status labels and an incident cascade visual |
| **HeyBrain** | Permission-aware shared context vault (8 seeded playbooks/policies), per-department access chips, citations, audit trail, Exposure Sweep, MCP bridge tab |
| **Generative AI** | `gemini-helium` orchestrator returning a structured JSON action plan; `gemini-3.5-transcribe` (STT); `gemini-3.8-flash-lite-tts` (TTS) |
| **Voice** | Two-way, hands-free-capable assistant in **English, Nepali and Romanized Nepali-English** with 5 selectable voices |
| **Guardrails** | Human-in-the-Loop approval inbox + urgent approval modal; mutating tool/connector actions are blocked pending operator approval |
| **ISP operations** | GPON optical RX/TX power heatmap, MikroTik PPPoE session inspector, BGP peer health, TR-069 CPE diagnostics, payment-gateway reconciliation (eSewa, Khalti, ConnectIPS, Fonepay), renewal cadence, autonomous scheduled routines |
| **Field operations** | Server-backed Field Staff Live Hub over **SSE**, scoped expiring mobile tokens, and a technician mobile companion (`?field_token=â€¦`) with job status, before/after photo proof and digital customer signature |
| **Business tools** | Google Workspace OAuth (Gmail / Drive / Sheets, approval-gated), custom REST/webhook connectors, automation rules, snapshot export/import/reset |
| **Settings & RBAC** | Infrastructure connectors (OLT, MikroTik, router, server, ERP, CRM), per-department access matrix, field staff & mobile-link management |

> **About the data:** the ISP telemetry, subscribers, shipments, payments and connectors are realistic demo seed data for a Kathmandu Valley ISP. Connectors point at safe example endpoints (`example.com`, `httpbin.org`). Wire real OLTs, MikroTik routers or ERP systems by issuing HTTPS endpoints and server-side environment secrets.

---

## Screenshots

<div align="center">
<img src="docs/screenshots/01-command-center.png" alt="3D Command Center" width="100%" />
<p><sub><b>Command Center</b> â€” 7 department hubs around the HeyBrain Core, live status labels, and the unified command dock.</sub></p>
</div>

| | |
| :-: | :-: |
| <img src="docs/screenshots/02-chiefs-drawer.png" alt="Executive Chiefs drawer" /> <br><sub><b>Executive Chiefs drawer</b> â€” C-suite mandates, agent counts, tools and current directives.</sub> | <img src="docs/screenshots/03-voice-assistant.png" alt="Voice Assistant" /> <br><sub><b>Voice Assistant</b> â€” hold-to-talk or hands-free, voice persona, language auto-detect, suggested prompts.</sub> |
| <img src="docs/screenshots/04-org-agents.png" alt="Org and 99 agents" /> <br><sub><b>Org &amp; 99 Agents</b> â€” searchable, filterable directory of all sub-agents with autonomy tier and tool access.</sub> | <img src="docs/screenshots/05-heybrain-vault.png" alt="HeyBrain Vault" /> <br><sub><b>HeyBrain Vault</b> â€” governed context docs with department-level authorization chips and an add-document form.</sub> |
| <img src="docs/screenshots/06-tools-workspace.png" alt="Tools - Google Workspace" /> <br><sub><b>Tools Â· Google Workspace</b> â€” connect Gmail, Drive and Sheets with approval-first writes.</sub> | <img src="docs/screenshots/07-tools-rest-webhooks.png" alt="Tools - REST and Webhooks" /> <br><sub><b>Tools Â· REST &amp; Webhooks</b> â€” register custom connectors, test live calls and queue approval-gated runs.</sub> |
| <img src="docs/screenshots/08-cms-erp.png" alt="CMS, ERP and Billing" /> <br><sub><b>CMS, ERP &amp; Billing Console</b> â€” outage banners, promos, pages, inventory SKUs and churn-risk billing records.</sub> | <img src="docs/screenshots/09-ops-noc.png" alt="Operations Hub - NOC and Optical" /> <br><sub><b>Operations Hub Â· NOC &amp; Optical</b> â€” GPON RX/TX heatmap with weak-port flagging and the MikroTik PPPoE session inspector.</sub> |
| <img src="docs/screenshots/10-approvals.png" alt="HITL Approvals" /> <br><sub><b>Human-in-the-Loop Approvals</b> â€” review structured payloads, add an audit note, then approve &amp; execute or deny.</sub> | <img src="docs/screenshots/11-settings.png" alt="System Settings" /> <br><sub><b>System Settings</b> â€” infrastructure connectors, per-department access tiers, secret env names and test/queue actions.</sub> |
| <img src="docs/screenshots/12-incident-guardrail.png" alt="Incident simulation and guardrail" /> <br><sub><b>Incident cascade + guardrail</b> â€” one click simulates a multi-department fibre incident; the 3D hub lights up and a high-risk reroute waits for approval.</sub> | <img src="docs/screenshots/13-live-ai-incident.png" alt="Live AI orchestration" /> <br><sub><b>Live Gemini orchestration</b> â€” a Romanized Nepali command (â€œBaneshwor ma fiber cut bhayoâ€¦â€) returned a multi-department plan with agent actions and a HITL approval request.</sub> |

<div align="center">
<img src="docs/screenshots/14-field-mobile.png" alt="Field Staff Mobile Companion" width="330" />
<p><sub><b>Field Staff Mobile Companion</b> â€” token-scoped technician view with status updates, material usage, before/after photo proof, completion note and customer digital signature.</sub></p>
</div>

---

## Feature Tour

### 1. 3D Command Center

- **Three.js scene** (`src/scene/createDeptTwin.ts`) with a glowing HeyBrain Core orb and **7 department hubs** arranged in a ring, connected by animated neural spokes.
- Each hub carries a live HTML label: department number, name, chief (`CTO`, `COO`, `CMO`, `CFO`), headcount and status (`Healthy`, `Active Alert`, `Incident`).
- **Interactive:** click a hub label to focus that department; click the core to jump to HeyBrain; camera smoothly **flies to** departments when the orchestrator returns a `focusZoneId`.
- **Incident cascade:** â€œSimulate Incidentâ€ escalates NOC to critical and cascades degraded/alert states to related departments, recolours spokes, animates the core orb, logs 3 activity entries and queues a high-risk backup-reroute approval.
- **Voice-reactive orb:** the core orb pulses with live microphone/TTS audio levels through an imperative pub-sub channel (no React re-renders per audio frame).
- **Fallback UI** if WebGL is unavailable, with department buttons so the workspace remains usable.
- **Executive command dock** (always available): text command input, mic button, Assistant panel toggle, 7 department focus chips and quick-scenario buttons.

### 2. Executive Org: 5 Chiefs, 7 Departments, 99 Agents

**C-suite agents**

| Chief | Agent | Mandate | Departments | Sub-agents |
| --- | --- | --- | --- | ---: |
| **CEO** | Jarvis CEO Core | Master strategic orchestrator; coordinates CTO, COO, CMO, CFO | All 7 | 99 |
| **CTO** | CTO Infrastructure Agent | Core optical networking, NOC, RADIUS, platform APIs, webhooks, security | `network_noc`, `it_devops` | 28 |
| **COO** | COO Operations Agent | FTTH splicing dispatch, L1â€“L3 support, TR-069 diagnostics, workforce & SLA | `field_support`, `hr_admin` | 29 |
| **CMO** | CMO Growth & CMS Agent | Subscriber acquisition, SME outreach, outage banners, campaigns | `sales_cms` | 14 |
| **CFO** | CFO Finance & Compliance Agent | Invoicing, reconciliation, churn retention, ERP/PO budgets, NTA compliance | `finance_erp`, `legal_compliance` | 28 |

**7 Departments and agent ID ranges**

| # | Department | Short name | Chief | Sub-agents | IDs | Headcount |
| --- | --- | --- | --- | ---: | --- | ---: |
| 01 | Network & NOC | NOC | CTO | 14 | `AG-01`â€“`AG-14` | 14 |
| 02 | IT, DevOps & Platform | IT & DevOps | CTO | 14 | `AG-15`â€“`AG-28` | 14 |
| 03 | Field Operations & Support | Field & Support | COO | 15 | `AG-29`â€“`AG-43` | 15 |
| 04 | HR & Workforce Admin | HR & Admin | COO | 14 | `AG-44`â€“`AG-57` | 14 |
| 05 | Sales, Marketing & CMS | Growth & CMS | CMO | 14 | `AG-58`â€“`AG-71` | 14 |
| 06 | Finance, Billing & ERP Supply | Finance & ERP | CFO | 14 | `AG-72`â€“`AG-85` | 14 |
| 07 | Legal, Risk & Compliance | Legal & NTA | CFO (co-reports to CEO) | 14 | `AG-86`â€“`AG-99` | 14 |

- Every sub-agent has a **name, role, department, chief, tool list, autonomy tier and enabled flag** â€” the full roster lives in `src/data/businessOsData.ts` (`DEPARTMENT_ROSTERS`).
- **Autonomy tiers** shown in the Org view: `Auto-Execute` (read-only / safe), `Notify & Log` (acts + reports), `Require Approval` (26 agents gated by HITL).
- The Org view lets operators search by agent ID / name / role / department, filter by department or autonomy mode, and run a prompt against an agent.

### 3. HeyBrain â€” Governance-Aware Shared Context

HeyBrain is the governed, permission-aware knowledge layer every agent cites from.

- **8 seeded context documents** (playbooks, policies, ERP thresholds, NTA retention rules, SLA credit matrix, etc.) in `src/data/heyBrainData.ts`, each with classification (`public`/`internal`/`restricted`), summary, authoritative content, citation count and an explicit **`allowedDepartments`** list.
- **Vault tab:** browse/search documents, inspect authorized department chips and add new governed documents from the UI.
- **Citations tab:** tracks which documents were cited, by which chief/agent, for which directive.
- **Exposure Sweep:** detects documents visible outside their authorized department scope and lets the operator tighten access; every change writes an audit entry.
- **MCP Bridge tab:** endpoint configuration for connecting an external MCP context source.
- **Audit trail:** every add, permission update, deletion or exposure fix is recorded with actor, department, action and timestamp.

### 4. Gemini CEO Orchestrator

`POST /api/orchestrate` turns a natural-language directive into a typed action plan.

- The client sends the **user command + live Business OS snapshot**: ISP telemetry, all 7 department runtime states, HeyBrain documents (with content), CMS draft/published counts, low-stock ERP SKUs, high-churn billing records, pending approval count and Workspace connection state.
- Server calls **`gemini-helium`** with a strict JSON **response schema** and `thinking_level: 'low'`:

| Field | Meaning |
| --- | --- |
| `reply` | Concise executive briefing (mirrors the user's language: clean English or Romanized Nepali-English) |
| `leadChief` | Owning chief: `ceo` / `cto` / `coo` / `cmo` / `cfo` |
| `activeDepartmentIds` | 1â€“7 departments involved (highlights their hubs in 3D) |
| `activeSubAgentIds` | 1â€“6 matching sub-agent IDs from `AG-01`â€¦`AG-99` |
| `citedBrainIds` | Exact HeyBrain source IDs used (client filters to IDs that actually exist) |
| `focusZoneId` | Department to fly the 3D camera to, or `null` |
| `simulationAction` | `none`, `baneshwor_cut`, `lalitpur_latency`, `restore_all`, `reroute_traffic`, `dispatch_tech` |
| `agentActions[]` | 1â€“4 coordinated actions (`agentId`, `summary`, `detail`, `severity`) logged into the activity feed |
| `approvalRequest` | Populated for any mutating / external / high-impact action â€” enters the HITL inbox or urgent modal |
| `openPanel` / `openView` | Optional drawer (`agents`, `metrics`, `activity`, `zone`) or workspace tab to open |

- The client applies the plan: highlights hubs & agents, records HeyBrain citations, appends activity entries, triggers incident cascades or restores baseline, opens approvals/panic modal, flies the camera, and switches workspace tabs when instructed.
- **Graceful errors:** missing key â†’ `503`, invalid key/permission â†’ `403`, quota/rate limit â†’ `429`, other upstream failures â†’ `500`, all with readable messages surfaced in the UI.
- Verified live: a Romanized Nepali command (â€œBaneshwor ma fiber cut bhayoâ€¦â€) returned a structured plan in ~25 s citing `HB-001` and `HB-002`, with two agent actions and a high-risk â€œReroute Baneshwor Core Trunk via Redundant Ringâ€ approval request (see the live screenshot above).

### 5. Two-Way Voice Assistant (English / Nepali / Nepali-English)

End-to-end voice pipeline inside the app (`src/services/voiceService.ts` + `server.ts`):

1. **Capture** â€” MediaRecorder captures the mic (push-to-talk or hands-free auto-loop).
2. **Transcribe** â€” `POST /api/voice/transcribe` â†’ `gemini-3.5-transcribe` (v1beta) with language hints (`auto`, `en-US`, `ne-NP`); prompts the model to return clean Romanized Nepali-English or Nepali/English text only.
3. **Orchestrate** â€” the transcript is sent through the same Gemini CEO orchestrator; voice turns are recorded in the conversation panel with chief tags and HeyBrain citations.
4. **Speak** â€” `POST /api/voice/speak` â†’ `gemini-3.8-flash-lite-tts` (v1beta) with a Jarvis-style speech style and selectable voices: **Charon, Puck, Kore, Fenrir, Zephyr**; language `en-US` or `ne-NP`.
5. **Playback** â€” audio is played back with a live audio-level stream driving the 3D orb and the panel waveform.

Panel features: Hold-to-talk / hands-free toggle, â€œVoice Replyâ€ on/off, voice persona, language selector, suggested Nepali-English prompts, replay buttons, conversation history, error banner with dismiss, clear-conversation button. Limit: 10 MB request body, ~9 MB base64 audio, 30-second recommended clip length.

### 6. Human-in-the-Loop (HITL) Approvals

- **Approvals inbox** with `Pending`, `Approved`, `Denied`, `All` filters. Each request shows chief/agent, tool, risk level (`medium`/`high`), description, expected impact and the exact payload preview, plus an optional operator audit note and **Deny** / **Approve & Execute** buttons.
- **Urgent approval modal** appears over the 3D command view when an action is queued with `urgent: true` (e.g. incident cascade, or an orchestrator response that returns `approvalRequest`).
- **Seeded pending requests:** e.g. *Issue Purchase Order for 200 Dual-Band ONUs* (CFO Â· ERP Â· NPR 690,000) and *Publish Lalitpur Peak-Hour Notice Banner* (CMO Â· CMS).
- **Approved actions execute with a real effect** in the app state, e.g. ERP stock/PO, CMS publish status, bill credits/notes, or reroute/reboot acknowledgement, and write to the activity feed.
- **Policy hooks:** the orchestrator system instruction and HeyBrain `HB-002` require approval for OLT reboots/reroutes, CMS publishes, POs above NPR 50,000, SLA refunds, Gmail sends, Sheet appends, Drive files and webhooks; the connector proxy also rejects write actions without an approval-tier department.

### 7. Operations Hub

Four tabs that bring NOC and field operations into one workspace:

**NOC & Optical**
- **GPON Optical Power Heatmap** â€” 8 PON ports across 4 valley OLTs (Baneshwor, Lalitpur, Koteshwor, Bhaktapur) showing worst/avg RX dBm, TX dBm, LOS count, ONU count and temperature. Ports at or below **âˆ’25 dBm** are flagged as weak (4 seeded weak ports) and offer **Queue Dispatch**. Includes a â€œFilter Weakâ€ toggle and a â€œPoll OLTsâ€ simulator.
- **MikroTik PPPoE Live Session Inspector** â€” 5 seeded sessions (user/profile, BNG pool, IP, uptime, RX/TX Mbps, status: Active/Throttled) with search and a **Queue Kick** action.
- **BGP Peers & Transit IX Health** â€” 4 seeded peers (NPIX Kathmandu IX, Tata Upstream, Airtel Backup, Google GGC) with prefix counts and established/degraded states.
- **TR-069 CPE Remote Diagnostics** â€” 4 seeded ONU/CPE devices with model, firmware, RX dBm, online state and a **Run Diagnostics** action.

**Field Map & Proof**
- Live technician map of the Kathmandu Valley with GPS pins and route trails (Kamaladi â†’ Baneshwor â†’ Tinkune â†’ Koteshwor / Pulchowkâ€“Lagankhel / Thimiâ€“Suryabinayak zones), technician status, spare stock and job cards with before/after photo and signature proof state.

**Billing & Gateways**
- Gateway reconciliation table for **eSewa, Khalti, ConnectIPS and Fonepay** â€” match incoming webhooks to expected renewals, flag amount mismatches, verify transactions, plus a **Simulate Payment Webhook** action.
- Renewal reminder cadence rules across email / SMS / WhatsApp stages.

**Routines**
- 4 autonomous scheduled routines (Morning CEO Executive Brief 08:00 NPT, Hourly Weak Optical Signal Sweep, Nightly Gateway Reconciliation 23:30 NPT, Weekly ONU & Fiber Stock Audit Sunday 10:00 NPT), with last-run status, add-routine form and â€œRun Nowâ€ â€” approval-required routines queue a HITL request instead of mutating anything.

### 8. Field Staff Live Hub & Mobile Companion

Server-backed state in `server.ts` (persisted to `.data/field_hub.json`, seeded with 3 technicians and 3 jobs), synchronised to the command center over **Server-Sent Events** and to technicians through **scoped mobile links**.

- **SSE stream:** `GET /api/field/events` sends an immediate snapshot, then pushes `field` events on every change (staff created, job created/updated, check-in, stock sync, link issued/revoked) with a 20-second keep-alive ping.
- **Scoped mobile tokens:** `POST /api/field/staff/:id/link` generates a 192-bit random token (`crypto.randomBytes(24).toString('base64url')`). Only the **SHA-256 hash** is stored; the raw token is returned once for the mobile link (`?field_token=â€¦`). Links have an expiry (1â€“720 hours), a stored preview and can be revoked.
- **Token resolution:** `Authorization: Bearer <token>` or `X-Field-Token`; rejects revoked or expired links, compares hashes in constant time.
- **Mobile app** (`src/components/FieldMobileApp.tsx`): dark, touch-first screen with three tabs â€”
  - **Jobs:** status buttons (En Route / On Site / Resolved), material usage (fiber metres, ONUs, splitters), **before/after photo uploads** (camera capture, validated data URLs), completion/splice note, customer name and a **finger/stylus digital signature canvas**, then â€œSave Job Updateâ€.
  - **Stock:** update the technician's kit (fiber metres, ONUs, splitters); job material usage is deducted from kit stock idempotently using incremental deltas.
  - **Check-In:** GPS position (optional accuracy), landmark/zone status (`standby`, `en_route`, `on_site`, `offline`) and a note; each check-in appends to the technician's trail (last 40 points).
- **Manager side (Settings â†’ Field Staff):** add technicians, assign jobs, refresh state, issue/revoke mobile links and view live status.

### 9. CMS, ERP & Billing Console

- **CMS Content (3 seeded):** outage banners, promo offers and pages with slug, body, status (`draft` / `published`), last editor and timestamp. Create a draft, then **Request Publish** queues a HITL approval.
- **ERP Inventory (5 seeded):** dual-band Wi-Fi 6 ONU, 48-core ADSS drum, 1:16 PLC splitter, 10G CPE router, fusion splicer kit â€” with SKU, quantity, reorder level, unit cost, location and PO status. Low-stock items are flagged and referenced by HeyBrain.
- **Billing & Churn (5 seeded):** account code, customer, zone, plan, amount in NPR, payment status and churn-risk score with notes.

### 10. System Tools & Connectors

Three tabs:

- **Google Workspace** â€” OAuth sign-in (Firebase/Google Identity, access token kept in memory only) unlocks user-scoped Gmail, Drive and Sheets tools for the C-suite agents; every send/append/create waits for human approval first.
- **REST & Webhooks** â€” manage custom tool connectors (Huawei OLT Status Bridge, Operations Alert Webhook, CRM Lead Sync API seeded) with method, URL, payload template, department assignment and approval toggle. Test Live / Queue Run calls go through `/api/connector/execute`. Add new connectors from the form.
- **Rules & Storage** â€” 5 automation rules (Fiber Cut Multi-Agent Cascade, Low ONU Stock PO Draft, Peak Latency Outage Banner Draft, Churn-Risk Retention Outreach, Daily NTA Log Retention Check) with enable/disable toggles; export the full OS snapshot to JSON, import a snapshot, or reset to baseline.

### 11. Settings, RBAC & Field Staff Links

- **Connectors (6 seeded):** Baneshwor OLT-3 NMS Gateway (OLT Â· Huawei MA5800), Core PPPoE MikroTik CCR (MikroTik Â· RouterOS 7), Upstream BGP Edge Router (Juniper Junos), RADIUS & TR-069 ACS Server (FreeRADIUS), Regional Warehouse ERP (ERPNext), Subscriber Support CRM. Filter by type, add/edit/delete/enable connectors, test read, or queue an approval-gated action.
- Each connector stores an **endpoint URL**, **secret env-var name** (never the secret itself), HTTP method/auth header type (`none`, `Bearer`, `X-API-Key`), and **per-department access level** (`none`, `read`, `approval`). A banner documents the HTTPS-proxy and private-host restrictions.
- **Access Matrix:** department Ã— connector permission grid with per-connector reset and audit.
- **Field Staff (3):** live roster with status, zone, last landmark, spare stock and active link state; add technician, assign job, issue/revoke mobile link.

---

## Architecture

```
â”Œâ”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”
â”‚                         Browser (React 19 + Vite 8)                        â”‚
â”‚   Three.js 3D hub Â· 3D labels Â· Command dock Â· Voice panel Â· Workspaces    â”‚
â”‚   localStorage Business OS state (no tokens)   Â·   SSE client (EventSource)â”‚
â””â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”¬â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”¬â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”˜
                â”‚ /api/orchestrate Â· /api/voice/* Â· /api/connector/execute â”‚
                â”‚ /api/field/* (REST) Â· GET /api/field/events (SSE)         â”‚
                â–¼                                                          â–¼
â”Œâ”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”
â”‚                    Express server (server.ts, port 3000)                   â”‚
â”‚  Vite middleware (dev)  /  static dist + SPA fallback (production)         â”‚
â”‚                                                                            â”‚
â”‚  /api/orchestrate â”€â”€â–º Google Gen AI SDK â”€â”€â–º gemini-helium (JSON schema)    â”‚
â”‚  /api/voice/transcribe â”€â”€â–º gemini-3.5-transcribe (v1beta)                  â”‚
â”‚  /api/voice/speak â”€â”€â–º gemini-3.8-flash-lite-tts (v1beta)                   â”‚
â”‚  /api/connector/execute â”€â”€â–º SSRF-guarded HTTPS fetch (10 s timeout)        â”‚
â”‚  Field Hub: in-memory store + SSE broadcasters + .data/field_hub.json      â”‚
â””â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”¬â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”˜
                â”‚ HTTPS (example endpoints in demo Â· env-injected secrets)
                â–¼
   OLT / MikroTik / TR-069 / ERP / CRM / Webhooks        Google Workspace (OAuth)
```

**Request lifecycle (command â†’ action):**

1. Operator types or speaks a command.
2. UI posts the command + live snapshot to `/api/orchestrate`; server calls `gemini-helium` with the system instruction, response schema and snapshot.
3. Structured plan returns and is applied to state: highlights, activity, citations, simulation, approvals, view/panel, camera focus.
4. Any high-impact mutation enters the HITL queue/modal; approval execution or connector runs update state and the activity feed.

**Persistence:** UI state (Business OS snapshot: HeyBrain docs, approvals, activity, CMS/ERP/billing, connectors, rules, routines) persists in browser `localStorage` via `src/utils/storage.ts` with export/import/reset. Field staff/jobs persist server-side in `.data/field_hub.json` (git-ignored runtime state). Google OAuth access tokens stay in memory only.

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| Frontend | React 19, TypeScript, Vite 8, Tailwind CSS v4 (`@tailwindcss/vite`), lucide-react icons |
| 3D | Three.js r187 (custom scene in `src/scene/createDeptTwin.ts`) |
| Backend | Node.js, Express 4, `tsx` runtime for TypeScript server |
| AI | `@google/genai` SDK â€” `gemini-helium`, `gemini-3.5-transcribe`, `gemini-3.8-flash-lite-tts` |
| Auth / Integrations | Firebase Auth (Google provider, implicit OAuth popup), Google Workspace REST (Gmail/Drive/Sheets) |
| Realtime | Server-Sent Events (SSE), browser MediaRecorder + Web Audio API, Canvas signature pad |
| Config | `dotenv` (`.env`), Vite proxy-free single-origin dev server |
| Fonts | Oxanium (display), Plus Jakarta Sans (UI), JetBrains Mono (code/metrics) via Google Fonts |

---

## Getting Started

### Prerequisites

- **Node.js 22+** (tested on Node 26) and npm (or Bun)
- A **Gemini API key** from [Google AI Studio](https://aistudio.google.com/apikey) â€” required for AI orchestration and voice; the app still runs without it, and AI routes return a clear `503` message.

### Install

```bash
git clone https://github.com/sahadev381/netcore-jarvis.git
cd netcore-jarvis
npm install
```

### Configure

Create `.env` in the project root (it is git-ignored):

```bash
GEMINI_API_KEY="your_gemini_api_key"
# optional
PORT=3000
```

`npm run dev` runs `tsx server.ts`, which starts Express with Vite middleware on **http://localhost:3000**. To use another port: `PORT=3002 npm run dev` (PowerShell: `$env:PORT='3002'; npm run dev`).

> **Port already in use?** Pick a free port via `PORT=â€¦`. On Windows, another service (e.g. a Docker Desktop container) may already hold localhost:3000 even if `0.0.0.0:3000` looks free.

### Run

```bash
npm run dev
```

### Scripts

| Script | Command | Purpose |
| --- | --- | --- |
| `npm run dev` | `tsx server.ts` | Express + Vite middleware dev server (hot reload) |
| `npm run build` | `vite build` | Production frontend bundle into `dist/` |
| `npm start` | `node server.ts` | Run the server directly (Node â‰¥ 22.18 with native TypeScript stripping; `NODE_ENV=production` serves `dist/`) |
| `npm run lint` | `tsc --noEmit` | Type-check |
| `npm run preview` | `vite preview` | Preview built frontend (static only â€” API routes need `server.ts`) |
| `npm run clean` | `rm -rf dist server.js` | Clean build outputs |

**Production mode:**

```bash
npm run build
NODE_ENV=production npm start
```

If your Node version cannot execute `.ts` directly, start the server with `npx tsx server.ts` and `NODE_ENV=production` instead.

---

## Environment Variables

| Variable | Required | Default | Description |
| --- | --- | --- | --- |
| `GEMINI_API_KEY` | For AI + voice | â€” | Gemini API key used by the orchestrator, transcription and TTS. Set in `.env` or deployment environment |
| `PORT` | No | `3000` | Server port |
| `NODE_ENV` | No | â€” | `production` serves the built `dist/` folder instead of Vite middleware |

**Connector secrets:** connectors never store secret values in the browser. Each references an environment variable name (UPPER_SNAKE_CASE, e.g. `OLT_GATEWAY_TOKEN`, `MIKROTIK_REST_TOKEN`, `BGP_API_TOKEN`, `RADIUS_API_KEY`, `ERP_API_TOKEN`, `CRM_API_KEY`); `/api/connector/execute` reads it from `process.env` and injects it as `X-API-Key` or `Authorization: Bearer â€¦` server-side.

**Demo Firebase config:** `firebase-applet-config.json` holds the public Firebase web-app config used for Google Workspace sign-in. Restrict it (authorized domains, APIs) in Google Cloud / Firebase console for production.

---

## API Reference

All endpoints are served by `server.ts`.

| Method | Endpoint | Body / Query | Returns |
| --- | --- | --- | --- |
| `POST` | `/api/orchestrate` | `{ command, context }` | `OrchestratorResponse` JSON plan (see table above). Errors: `400`, `403`, `429`, `500`, `502`, `503` |
| `POST` | `/api/voice/transcribe` | `{ audioBase64, mimeType?, languageHint? }` | `{ transcript }` (multipart not required; JSON base64; respects 10 MB limit) |
| `POST` | `/api/voice/speak` | `{ text, voice?, languageHint? }` | `{ audioBase64, mimeType }` |
| `POST` | `/api/connector/execute` | `{ url, method?, payload?, secretEnvName?, authHeaderType?, departmentAccessLevel?, isWriteAction? }` | `{ ok, status, statusText, latencyMs, authAttached, bodyPreview, executedAt }` |
| `GET` | `/api/field/events` | â€” | `text/event-stream` (`event: field`, `data: { type, summary, snapshot }`); immediate snapshot + 20 s pings |
| `GET` | `/api/field/state` | â€” | `{ staff, jobs, serverTime }` (staff sanitized â€” token hashes never sent) |
| `POST` | `/api/field/staff` | `{ unitCode, name, phone?, assignedZone?, spareFiberMeters?, spareOnuCount?, spareSplitters? }` | `201 { member, snapshot }` |
| `POST` | `/api/field/staff/:id/link` | `{ expiryHours? }` (1â€“720, default 24) | `{ member, rawToken, expiresAt }` â€” raw token shown once |
| `DELETE` | `/api/field/staff/:id/link` | â€” | `{ member }` with revoked link |
| `POST` | `/api/field/jobs` | `{ staffId, title, location, priority? }` | `201 { job, snapshot }` |
| `GET` | `/api/field/session` | Header `Authorization: Bearer <token>` or `X-Field-Token` | `{ member, jobs, serverTime }` or `401` |
| `POST` | `/api/field/mobile/checkin` | `{ lat?, lng?, accuracyM?, landmark?, status?, note? }` (token header) | `{ member, serverTime }` |
| `POST` | `/api/field/mobile/stock` | `{ spareFiberMeters?, spareOnuCount?, spareSplitters? }` (token header) | `{ member }` |
| `POST` | `/api/field/mobile/job` | `{ jobId, status?, fiberUsedM?, onusUsed?, splittersUsed?, completionNote?, beforePhotoUrl?, afterPhotoUrl?, customerSignatureUrl?, signedByName? }` (token header) | `{ member, job, jobs }` |

**Connector proxy rules**

- HTTPS only; methods `GET`, `POST`, `PUT`; 10-second timeout.
- Blocked hosts: `localhost`, `0.0.0.0`, `::1`, `::`, `*.local`, `*.internal`, IPv6 `fc*`/`fd*`/`fe80:*`, and IPv4 loopback, private (`10/8`, `172.16/12`, `192.168/16`), link-local (`169.254/16`), CGNAT (`100.64/10`) and `0.0.0.0/8` ranges.
- `secretEnvName` must match `^[A-Z][A-Z0-9_]{1,63}$`.
- Write actions are refused unless the department access level is `approval`; `none` is always refused.

---

## Project Structure

```text
netcore-jarvis/
â”œâ”€â”€ server.ts                      # Express API + Gemini orchestration/voice + field hub + Vite middleware
â”œâ”€â”€ index.html                     # SPA entry, fonts, meta/OG tags
â”œâ”€â”€ package.json / bun.lock        # Dependencies and scripts
â”œâ”€â”€ vite.config.ts                 # React + Tailwind plugins, aliases, asset copy
â”œâ”€â”€ tsconfig.json
â”œâ”€â”€ firebase-applet-config.json    # Public Firebase web config for Google Workspace OAuth
â”œâ”€â”€ .env.example                   # Environment template
â”œâ”€â”€ src/
â”‚   â”œâ”€â”€ main.tsx                   # Entry: renders FieldMobileApp when ?field_token=â€¦ else App
â”‚   â”œâ”€â”€ App.tsx                    # Application shell, state, orchestrator/voice/approval logic
â”‚   â”œâ”€â”€ types.ts                   # All domain & UI types
â”‚   â”œâ”€â”€ index.css                  # Tailwind import, theme tokens, fonts, scrollbars
â”‚   â”œâ”€â”€ scene/
â”‚   â”‚   â””â”€â”€ createDeptTwin.ts      # Three.js 3D command hub (core orb, 7 hubs, spokes, camera, labels)
â”‚   â”œâ”€â”€ components/
â”‚   â”‚   â”œâ”€â”€ DeptViewport.tsx       # Canvas host, projected HTML labels, WebGL fallback
â”‚   â”‚   â”œâ”€â”€ BottomDock.tsx         # Command dock: input, mic, quick commands, reply banner
â”‚   â”‚   â”œâ”€â”€ SideDrawer.tsx         # Chiefs / Telemetry / Activity drawer
â”‚   â”‚   â”œâ”€â”€ VoiceAssistantPanel.tsx# Two-way voice UI, history, settings
â”‚   â”‚   â”œâ”€â”€ OrgView.tsx            # C-suite cards + searchable 99-agent directory
â”‚   â”‚   â”œâ”€â”€ HeyBrainView.tsx       # Vault, citations, exposure sweep, MCP bridge
â”‚   â”‚   â”œâ”€â”€ ToolsView.tsx          # Google Workspace, REST/webhooks, rules & storage
â”‚   â”‚   â”œâ”€â”€ CmsErpView.tsx         # CMS, ERP inventory, billing & churn
â”‚   â”‚   â”œâ”€â”€ OpsView.tsx            # NOC/optical, field map & proof, gateways, routines
â”‚   â”‚   â”œâ”€â”€ ApprovalsView.tsx      # HITL inbox
â”‚   â”‚   â”œâ”€â”€ ApprovalModal.tsx      # Urgent approval dialog
â”‚   â”‚   â”œâ”€â”€ SettingsView.tsx       # Connectors, access matrix, field staff links
â”‚   â”‚   â”œâ”€â”€ FieldMobileApp.tsx     # Token-scoped technician mobile companion
â”‚   â”‚   â””â”€â”€ RadialGauge.tsx        # Telemetry gauge
â”‚   â”œâ”€â”€ data/
â”‚   â”‚   â”œâ”€â”€ businessOsData.ts      # Chiefs, 7 departments, 99 sub-agents, connectors, CMS/ERP/billing, rules
â”‚   â”‚   â”œâ”€â”€ heyBrainData.ts        # Seed HeyBrain documents, audit, runtime, quick commands
â”‚   â”‚   â”œâ”€â”€ ispData.ts             # Zones, fibre links, technicians, agents, activity, revenue series
â”‚   â”‚   â”œâ”€â”€ opsData.ts             # GPON ports, PPPoE sessions, BGP peers, TR-069 devices, payments, routines
â”‚   â”‚   â””â”€â”€ settingsData.ts        # Connector types, access tiers, infra connectors, RBAC helpers
â”‚   â”œâ”€â”€ services/
â”‚   â”‚   â”œâ”€â”€ googleAuth.ts          # Firebase auth + Gmail/Drive/Sheets API calls
â”‚   â”‚   â””â”€â”€ voiceService.ts        # Mic capture, transcribe/speak API wrappers, audio playback
â”‚   â””â”€â”€ utils/
â”‚       â””â”€â”€ storage.ts             # localStorage Business OS persistence/versioning
â”œâ”€â”€ docs/
â”‚   â”œâ”€â”€ ROADMAP.md                 # 99-feature expansion plan (3 waves)
â”‚   â””â”€â”€ screenshots/               # PNG captures used in this README
â””â”€â”€ .data/                         # Runtime field-hub JSON (git-ignored, created on first change)
```

---

## Security & Safety Design

- **No secrets in source or browser storage.** `GEMINI_API_KEY` and connector secrets live only in server environment variables. `.env*` is git-ignored (except `.env.example`). Connector records store only the secret variable *name*.
- **SSRF-guarded connector proxy.** `/api/connector/execute` enforces HTTPS, blocks loopback / private / link-local / CGNAT / metadata hosts and internal domains, constrains secret variable names, caps payload/response previews and times out after 10 seconds. Expose on-premise OLTs, MikroTik or RADIUS devices through a secure HTTPS tunnel or VPN gateway.
- **Field token hygiene.** 192-bit random tokens, stored only as SHA-256 hashes, constant-time comparison, expiry window and explicit revocation; snapshot/sanitize functions never expose hashes to the client.
- **Input validation.** Field API inputs are trimmed, length-capped and clamped; image payloads must match strict `data:image/(png|jpeg|webp);base64,â€¦` patterns and size caps; audio transcription length is capped; request bodies are limited (1 MB default, 10 MB for voice).
- **Human-in-the-Loop by design.** Mutating or external actions (OLT reroute/reboot, CMS publish, ERP PO, SLA credit, outbound mail, sheet append, drive file, webhooks) are queued for explicit approval with an audit note; urgent actions show a blocking modal.
- **Least-privilege routing.** Per-department connector access levels (`none` / `read` / `approval`) gate connector execution; Google OAuth tokens stay in memory only; Google Workspace writes always require approval.
- **Governed context (HeyBrain).** Context documents carry department-level authorization; citation IDs returned by the model are filtered against existing documents before display or logging; an exposure sweep flags over-shared documents.
- **Production hardening checklist:** restrict the Firebase web key/domains, run behind HTTPS, add real authentication/roles for operators, swap localStorage for a persistent database if multi-user, and rotate any API keys exposed outside the server environment.

---

## Roadmap â€” 99-Feature Expansion Plan

The original planning document is preserved at [`docs/ROADMAP.md`](docs/ROADMAP.md): **99 net-new features** across 9 ISP pillars (NOC/OLT/MikroTik, field ops, customer support/TR-069, billing & Nepal gateways, sales/marketing, inventory/procurement, HR/payroll, NTA compliance/security, and 3D Jarvis UX/multi-agent automation), grouped into three rollout waves:

- **Wave 1 â€” Reliability & Revenue Fast-Track:** optical RX alerts, BGP/PPPoE views, field live map & photo proof, TR-069 actions, Nepal payment gateways, renewal reminders. *(Several of these already ship in the Operations Hub and Field Staff app.)*
- **Wave 2 â€” Operations, Growth & Field Intelligence:** fibre route/OTDR map, smart dispatch ETA, SLA auto-credits, referral/B2B pipelines, ONU barcode tracking, shift & KPI engines.
- **Wave 3 â€” Compliance, Multi-Tenant & Autonomous Jarvis:** NTA audit automation, security anomaly defense, multi-ISP white-label, voice incident war-room, self-healing playbooks, digital-twin replays.

---

## Author

**Sahadev (DEV DUTTA)** â€” full-stack developer building ISP, ERP and payroll software in Nepal.

- GitHub: [@sahadev381](https://github.com/sahadev381)

Built with React, Three.js, Express and the Google Gen AI SDK. If this project is useful or interesting, a star is appreciated.
