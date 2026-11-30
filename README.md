<div align="center">

<img src="./docs/assets/hero-banner.png" alt="TerasBantu — Accountable, Privacy-First Errand Dispatch for Older Residents, Neighborhood Volunteers & RT/RW Officers" width="100%" />

<br />

[![Competition](https://img.shields.io/badge/STACK_2026-GDGoC_ITB_Semifinal-0F5C43?style=for-the-badge)](https://gdgoncampusitb.com/hackathon)
[![Case 2](https://img.shields.io/badge/Case_2-Stronger_Communities-18644E?style=for-the-badge)](#1-overview--problem-context)
[![Tests](https://img.shields.io/badge/Guardrail_Tests-10%2F10_Passing-1E7F61?style=for-the-badge)](./terasbantu-mobile/src/core/engine.test.ts)
[![TypeScript](https://img.shields.io/badge/TypeScript-Strict_Mode-3258E8?style=for-the-badge)](./terasbantu-mobile/tsconfig.json)
[![Architecture](https://img.shields.io/badge/Runtime-Zero_AI_%C2%B7_Deterministic_RLS-0B3D2C?style=for-the-badge)](#1-overview--problem-context)
[![Figma](https://img.shields.io/badge/Figma-UI%2FUX_Design_System-DF582B?style=for-the-badge&logo=figma&logoColor=white)](https://www.figma.com/design/h7awAPuJ8bBGyrMJZ79ZYB)

<p align="center">
  <a href="#3-quick-start-run-locally-in-under-1-minute"><strong>Quick Start</strong></a> ·
  <a href="#2-role-based-uiux-showcase"><strong>Role Showcase</strong></a> ·
  <a href="#4-semifinal-submission-status--progress-honesty"><strong>Progress Honesty</strong></a> ·
  <a href="./docs/DEMO_ACCOUNTS.md"><strong>Demo Accounts</strong></a> ·
  <a href="./docs/DESIGN_SYSTEM.md"><strong>Design System</strong></a> ·
  <a href="https://www.figma.com/design/h7awAPuJ8bBGyrMJZ79ZYB"><strong>Figma Prototype</strong></a>
</p>

</div>

---

## 1. Overview & Problem Context

> **“When a request for help belongs to everyone, it belongs to no one.”**

Informal neighborhood errand coordination over WhatsApp (both RW broadcast groups and 1-to-1 private chats) fails older adults living alone or daytime-alone with remote caregivers in three predictable ways:
1. **Unclear ownership:** Public group requests trigger diffusion of responsibility or *sungkan* (hesitation to burden neighbors), while 1-to-1 private chats stall behind awkward manual delegation when a contacted helper is busy.
2. **Exposed personal data:** Broadcasting home addresses, phone numbers, or medicine needs to an entire neighborhood group compromises household and health privacy.
3. **Unconfirmed arrival:** Remote caregivers cannot tell whether help arrived, while older adults often lack internet access or struggle with commercial courier tracking links.

**TerasBantu** turns a neighbor's call for help into a lightweight, deterministic, single-owner task:
- **One Owner:** A resident, linked caregiver, or RT officer submits an errand in two taps. The first verified RW volunteer to accept becomes the sole owner (`atomic claim`), immediately showing *"Taken"* to everyone else.
- **Need-to-Know Privacy (UU No. 27/2022):** Unassigned volunteers see only the **errand category, time window, and RT number** (`open_tasks_public`). Resident name, address, and phone unlock solely for the assigned volunteer while the task is active (`FLAG_SECURE`) and revoke automatically upon release or completion. Pharmacy pickups strictly disable text notes and receipt photos so medicine names are never stored.
- **Nothing Falls Through:** Unclaimed urgent requests escalate automatically to the RT officer after **15 minutes** (**30 minutes** before scheduled windows). Unconfirmed deliveries after **24 hours** or reported issues route to RT review, and a permanent **`112` Emergency Bar** redirects medical emergencies away from the app.

<p align="center">
  <img src="./docs/assets/service-loop-architecture.png" alt="TerasBantu 5-Step Deterministic Service Loop & Privacy Visibility Rules" width="100%" />
</p>

---

## 2. Role-Based UI/UX Showcase

One mobile application adapts its interface by role — pairing **Proposal Forest Green** neighborhood trust, **`IBM Plex Sans`** high-legibility typography, and zero-typing tactile tiles for seniors (`>= 56dp` touch targets):

<p align="center">
  <img src="./docs/assets/role-screens-showcase.png" alt="TerasBantu Role Screens — Older Resident, Verified RW Volunteer, and RT Officer" width="100%" />
</p>

<details>
<summary><strong>View Design System Foundations (Color Palette, IBM Plex Sans Scale &amp; UU PDP Guardrails)</strong></summary>
<br />
<p align="center">
  <img src="./docs/assets/design-foundations.png" alt="TerasBantu Design System Foundations" width="100%" />
</p>
</details>

---

## 3. Quick Start (Run Locally in Under 1 Minute)

### Prerequisites
- **Node.js** `>= 20.x` and **npm** `>= 10.x`
- Any modern desktop or mobile browser (Chrome / Edge recommended for Indonesian & English Web Speech API Text-to-Speech read-back)

### Install & Start Development Server
From the **repository root**:

```bash
npm run setup
npm run dev
```

*(Alternatively, run `cd terasbantu-mobile && npm ci && npm run dev`.)*

Open **http://localhost:5173/** in your browser:
- **English Judge View (Recommended for STACK 2026 Evaluation):**  
  `http://localhost:5173/?lang=en`
- **Bahasa Indonesia Default View (Community Field-Trial Default):**  
  `http://localhost:5173/?lang=id`

You can toggle **`ID` / `EN`**, switch Android viewport presets (`360x800`, `360x740`, `390x844`), inspect live `resident_private` / `open_tasks_public` row visibility, trigger concurrent race claims, and fast-forward timers at any time from the **TerasBantu Studio** side panel on desktop (or via the top header role menu on mobile viewports).

### Run Automated Guardrail Tests & Production Build

```bash
npm test
npm run build
```

---

## 4. Semifinal Submission Status & Progress Honesty

In strict compliance with the **STACK 2026 Competition Rules** on accurate progress reporting and simulated data identification:

| Deliverable / Component | Status (30 Nov 2026 — Semifinal) | Notes |
| :--- | :--- | :--- |
| **Exploratory Field Discovery (`RT 07 / RW 04`, `n = 5`) & System Architecture** | **Completed** | Documented in the Semifinal Proposal (Sections 2–6). |
| **Figma UI/UX Design System & Multi-Role Flows** | **Completed** | Proposal Forest Green tokens, `IBM Plex Sans` elder ramp, reusable variants, and wired prototype flows. |
| **Interactive Clickable Mobile Prototype (`terasbantu-mobile/`)** | **Completed (Simulated Frontend Prototype)** | Runnable React + TypeScript interactive prototype with **100% synthetic data (`is_synthetic = true`)** persisted in browser `localStorage`, client-side simulation of RLS/RPC invariants, spoken Web Speech API Text-to-Speech (`id-ID` / `en-US`), and live role/scenario controls. |
| **Automated Invariant Unit Tests (`T01–T09`)** | **Completed (10 passing Vitest checks)** | Validates blind feed filtering, cross-RW isolation, atomic concurrent claims, PII unlock/revocation, pharmacy note/receipt blocks, Rp 200,000 cash cap, and escalation math on the prototype engine. |
| **Production Flutter Android App + Live Supabase PostgreSQL/RLS + `pg_cron` + FCM** | **Planned (`1–18 Dec 2026`)** | Scheduled for the Product Improvement sprint & Pilot RW Field Trial per Proposal Section 5.3. |
| **Live SQL `M1–M3` RT Weekly Summary + CSV Export & Recurring Errands** | **Planned Final Day Tasks (`19 Dec 2026`)** | Clearly badged in Screen C as synthetic previews reserved for the Final Day build session (Proposal Section 5.4). |

> **Synthetic Data Notice:** Every account, resident name, street address, phone number, cash record, and receipt placeholder in this repository is **100% synthetic** (`RT 07 / RW 04` demo sandbox). No real resident personal data, ID card (`KTP`) numbers, or API secrets are stored in this repository.

---

## 5. Demo Accounts & Guided Judge Walkthrough

All temporary sandbox accounts share the password **`123456`** (full matrix in [docs/DEMO_ACCOUNTS.md](./docs/DEMO_ACCOUNTS.md)):

| Role | Name | Email | Direct Launch Shortcut (English) | Key Flow to Inspect |
| :--- | :--- | :--- | :--- | :--- |
| **Older Resident (60+)** | Ibu Sari | `sari@terasbantu.id` | `http://localhost:5173/?lang=en&demo=sari` | **Screen A:** Zero-typing 4-tile request, spoken TTS read-back, permanent `112` bar, 1-tap delivery confirmation |
| **Remote Caregiver** | Andi Pratama | `andi@terasbantu.id` | `http://localhost:5173/?lang=en&demo=andi` | **Screen A (Assisted):** Submit remotely for Ibu Sari, pharmacy note block, plain WhatsApp/call resident briefing |
| **Verified Volunteer 1** | Rina Kusuma | `rina@terasbantu.id` | `http://localhost:5173/?lang=en&demo=rina` | **Screen B:** Blind RW 04 queue (`0 PII`), active pharmacy pickup with `FLAG_SECURE: ON` & blocked receipt upload |
| **Verified Volunteer 2** | Budi Santoso | `budi@terasbantu.id` | `http://localhost:5173/?lang=en&demo=budi` | **Screen B:** Claim open grocery task, test concurrent race (`T05`), release task & verify immediate PII revocation |
| **RT 07 Officer** | Pak Hendra | `hendra@terasbantu.id` | `http://localhost:5173/?lang=en&demo=hendra` | **Screen C:** Exception-only queue (15m escalated + 24h unconfirmed), in-person volunteer verification (zero KTP stored), adjustable Rp 200,000 cash cap |
| **Unverified Volunteer** | Dimas Saputra | `dimas@terasbantu.id` | *(Sign in via `1B`)* | **Screen 1E:** Pending in-person RT verification gate & `T03` claim block |
| **Cross-RW Volunteer** | Siti Rahma (`RW 05`) | `siti@terasbantu.id` | *(Switch in Studio)* | **Screen B (`T02`):** Sees `0` tasks from RW 04, proving RW-level isolation |

### Suggested 2-Minute Judge Walkthrough
1. **Zero-Typing Elder Submission & Spoken Read-Back (`Ibu Sari`):** Open `?lang=en&demo=sari`, tap **Daily Groceries** + **Right Away**, listen to the automatic spoken confirmation, and submit. Observe in the right-hand **Live RLS Inspector** how the task enters `open_tasks_public` with `0 PII` columns exposed.
2. **Atomic Concurrent Claim (`Budi vs. Rina`):** Switch to **Budi Santoso** (notice Ibu Rukmini's & Ibu Sari's addresses are hidden in the queue), or click **`Concurrent Race T05 (Budi vs Rina)`** in the Studio panel to verify that exactly one volunteer wins ownership while the second receives an `ALREADY_CLAIMED` lock conflict.
3. **Need-to-Know Unlock, `FLAG_SECURE`, & Pharmacy Guard (`Rina Kusuma`):** Switch to **Rina Kusuma** and open her active **Pharmacy Pickup** for Ibu Sari. Verify `FLAG_SECURE: ON`, confirm that receipt photo upload is blocked for pharmacy tasks (`T07`), and test the `Rp 200,000` hand-to-hand cash cap (`T09`). Try clicking **Release Task** on a claimed task to observe `resident_private` visibility drop back to `0` immediately (`T06`).
4. **Deterministic RT Fallback (`Pak Hendra`):** Click **`Advance +20m`** in the Studio panel to trigger automatic 15-minute escalation on unclaimed urgent requests (`T08`), then switch to **Pak Hendra** to reassign a standby volunteer, verify `Dimas Saputra` in person without storing KTP data, or inspect the clearly labeled **Planned Final Day** weekly summary preview.

---

## 6. Repository Structure

```text
TerasBantu-Stack2026/
├── README.md                          # Project overview, visual showcase, honesty scope & judge guide
├── package.json                       # Root convenience scripts delegating to terasbantu-mobile/
├── docs/
│   ├── assets/                        # High-DPI showcase banners & design foundation previews
│   ├── DEMO_ACCOUNTS.md               # Complete synthetic accounts, seed tasks & test flows
│   └── DESIGN_SYSTEM.md               # UI/UX design tokens, typography, accessibility & Figma links
└── terasbantu-mobile/                 # Interactive React + TypeScript + Vite mobile prototype
    ├── index.html
    ├── package.json
    ├── tsconfig.json
    ├── vite.config.ts
    ├── public/                        # App icon & PWA web manifest
    └── src/
        ├── App.tsx                    # Session state, URL shortcuts (?lang=, ?demo=) & device frame
        ├── core/
        │   ├── types.ts               # Core 4-table data model (profiles, resident_private, tasks, task_events)
        │   ├── seed.ts                # Synthetic RT 07 / RW 04 dataset (is_synthetic = true)
        │   ├── engine.ts              # Deterministic RLS filter views, atomic RPCs & escalation jobs
        │   ├── engine.test.ts         # Automated Vitest suite (T01–T09 invariants)
        │   ├── l10n.ts                # Bilingual Bahasa Indonesia (ID) & English (EN) copy
        │   └── tts.ts                 # Web Speech API read-back & haptic feedback helpers
        ├── components/                # AuthFlow (1A–1E), EmergencyTopBar (112), DemoSidePanel, PushBanner
        ├── screens/                   # RequesterScreen (A), VolunteerScreen (B), RtOfficerScreen (C)
        └── styles/theme.css           # Proposal Forest Green & elder-accessible styling tokens
```

---

## 7. Team `larpathon`

| Member | Role | Core Responsibilities |
| :--- | :--- | :--- |
| **Yusuf Faishal Listyardi** | Team Lead · Product & Field Validation | Scope decisions, RT/RW partnership, discovery interviews, field trial coordination, pitch |
| **Muhammad Haris Putra Sulastianto** | Backend & Data | Database schema, RLS policies, claim/release/confirm functions, escalation job, Edge Function & FCM |
| **Dika Pramudya Nugraha** | Mobile Engineer | Mobile interface across three roles, text-to-speech read-back, accessibility, screenshot blocking |
| **Nathanael Gunawan** | UX Research & QA | Usability testing, end-to-end test scenarios, automated RLS & concurrent-claim tests, trial data analysis |

---

## 8. Third-Party Resources & Material AI Assistance Disclosure

### Third-Party Libraries & Assets
- **React 19 & Vite 6** (MIT License) — Interactive Semifinal web prototype runtime and bundler.
- **Vitest** (MIT License) — Unit testing framework for deterministic dispatch and privacy invariants.
- **Lucide Icons** (`lucide-react`, ISC License) — Accessible high-contrast UI iconography.
- **IBM Plex Sans** (`@fontsource/ibm-plex-sans`, SIL Open Font License 1.1) — Primary typeface across the proposal, Figma design system, and interactive prototype.
- **Planned Production Stack (`1–18 Dec`):** Flutter (BSD-3-Clause), Supabase PostgreSQL / Auth / Storage / Edge Functions / `pg_cron`, and Firebase Cloud Messaging (Google Firebase Terms).

### Material AI Assistance Disclosure
In accordance with the **STACK 2026 Terms and Conditions**:
- **Claude (Anthropic) & Gemini / Antigravity (Google):** Used as AI assistants during the design and prototyping stage to review proposal clarity against judging criteria, generate architecture/service-loop diagrams, build the Figma token/component library, scaffold and refine the interactive synthetic-data prototype (`terasbantu-mobile/`), and review bilingual localization and documentation.
- **Team Accountability & Runtime Scope:** All product decisions, neighborhood field interviews (`RT 07 / RW 04`), privacy/escalation rules, and verification checks were conducted and validated by the registered members of **Team `larpathon`**. **TerasBantu itself contains zero generative AI or LLMs at runtime** — ownership locking, need-to-know disclosure, and escalation rules are 100% deterministic.
