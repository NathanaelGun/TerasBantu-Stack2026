# TerasBantu — Complete Prototype & Engineering Specification (STACK 2026)

> **Purpose of This Document:** This is the single source of truth for the **Antigravity** coding agent. It contains 100% of the competition rules (STACK 2026 by GDGoC ITB), product context, field research insights, a **High-Fidelity Modern UI/UX Design System**, backend security model, automated QA requirements, and Final Day build boundaries required to implement the **TerasBantu** prototype faithfully without scope creep or architectural drift.
>
> **Important UI Directive:** Treat any monochrome wireframes from the proposal strictly as **functional layout references**, NOT visual styling. Build a **polished, high-fidelity, warm, modern Android application** following the **Warm Civic Care Design System** defined in Section 5 below.

## 1. Executive Context & Non-Negotiable Agent Directives

### 1.1 Identity & Competition Metadata

* **Project Title:** TerasBantu: Accountable, Privacy-First Errand Dispatch for Older Residents, Neighborhood Volunteers and RT/RW Officers
* **Tagline:** *"When a request for help belongs to everyone, it belongs to no one."*
* **Competition:** STACK 2026 by GDGoC ITB (*Agent of the Ocean: Vibing Beyond the Code*)
* **Selected Case:** Case 2 — Stronger Communities and Everyday Services
* **Team Name:** `larpathon`
* **Team Members & Roles:**
  * **Yusuf Faishal Listyardi** — Team Lead, product and field validation
  * **Muhammad Haris Putra Sulastianto** — Backend and data (PostgreSQL, RLS, RPCs, `pg_cron`, Edge Function, FCM)
  * **Dika Pramudya Nugraha** — Mobile engineer (Flutter Android app, TTS read-back, accessibility, `FLAG_SECURE`)
  * **Nathanael Gunawan** — UX research and QA (usability testing, E2E scenarios, automated RLS & concurrent-claim tests, trial data analysis)

### 1.2 Core Product Promise (The Three Invariants)

Every engineering and UX decision must preserve these three deterministic invariants:

1. **One Owner:** Every active request has exactly one named handler at all times (either one RT-verified volunteer or the RT officer). Concurrent claims can never assign two volunteers.
2. **Need-to-Know Privacy:** A resident's name, address, phone number, note, cash record, and receipt photo are unreadable to unassigned volunteers. Details unlock **only** to the assigned volunteer while `status = 'claimed'` and are revoked immediately on release or completion.
3. **Nothing Falls Through:** Every failure path (unclaimed request, volunteer release, dispute, or 24-hour unconfirmed delivery) deterministically returns to a human fallback: the **RT officer**.

### 1.3 Strict Prohibitions (DO NOT IMPLEMENT)

Antigravity **MUST NOT** introduce any of the following into the TerasBantu application:

* **ZERO AI / LLMs / Voice Recognition (STT) in the product:** Do not integrate Gemini, OpenAI, speech-to-text, or chatbot features. Ownership, disclosure, and escalation must remain 100% deterministic and explainable. Use **only** built-in on-device Text-to-Speech (TTS) for read-back.
* **NO GPS or live location tracking.**
* **NO in-app payment gateways or e-wallets:** Errands use direct hand-to-hand cash at the door (default cap Rp 200,000, configurable per RT).
* **NO SMS gateway or WhatsApp Business API** (zero per-message cost).
* **NO KTP / ID card uploads or NIK storage:** Volunteers are verified in person by the RT officer.
* **NO medicine names stored anywhere:** Free-text notes and receipt photo uploads are strictly disabled for `pharmacy` tasks at the UI, database `CHECK` constraint, and Supabase Storage policy levels.
* **NO ratings or reviews of residents.**
* **NO iOS build effort:** Android-first Flutter app targeting budget Android devices.
* **NO hardcoded API keys, service role keys, FCM credentials, or real resident PII in the repository.** All demo and seed data must be 100% synthetic.

### 1.4 Language Policy

* **Deployed App UI Default:** **Bahasa Indonesia** (for real Indonesian RT/RW residents and volunteers). Include a clean localization layer (`AppLocalizations` / toggleable `id` and `en` switch in the top bar or profile settings) so judges can switch to **English** during live pitching or video demos seamlessly, while defaulting to Bahasa Indonesia.
* **Code, Database Identifiers, Comments, Tests, and `README.md`:** **English** (STACK 2026 official competition language).

## 2. Problem Context, Field Evidence & User Personas

### 2.1 Grounded Problem Summary

* **Macro Context (Indonesia & West Java, BPS 2025 / SUPAS 2025):**
  * Adults aged 60+ represent $11.93\%$ of Indonesia's population ($\approx 34$ million people; SUPAS 2025: $11.97\%$).
  * $44.02\%$ had a health complaint in the past month (sensitive health data under UU No. 27/2022).
  * $5.70\%$ of older adults in West Java live alone ($\approx 343{,}000$ people).
  * Only $52.23\%$ use a mobile phone and $34.13\%$ access the internet; $27.28\%$ did not finish primary school and $10.66\%$ never attended school.
* **Triangulated Exploratory Fieldwork (RT 07 / RW 04, $n = 5$):**
  * **R1 (Karang Taruna & Linmas, RW 04):** Urgent asthma medicine pickup arrived via 1-to-1 WhatsApp private chat (PC). When away, R1 felt *sungkan* (socially reluctant) asking peers individually and manually re-posted to youth/Linmas chats without ownership locking. Strong multi-group volunteer pool exists (Karang Taruna, Linmas, PSM, LPM, *kader*).
  * **R2 (Grandchild Caregiver of daytime-alone elderly couple):** $\approx 4$ requests/week (mostly government document printing/admin and remote food). Never posts in RT WA groups; prefers 1-to-1 PC. Struggles to track whether neighbor help arrived. Commercial couriers cause stranger anxiety; seniors only use basic WA text, cannot open tracking links, and **reject unattended doorstep cash** (only direct hand-to-hand handoff to a known person is acceptable).
  * **R3 (RT 07 Official):** 5 to 8 seniors in RT; tight-knit *gotong royong*. Warns against overly rigid bureaucracy. Posbindu and Puskesmas already handle monthly clinical check-ups and ambulance/medical referrals.
  * **R4 (Local Neighbor):** Willing to volunteer optionally, free mainly in the late afternoon after work, motivated by neighbor familiarity.
  * **R5 (Elderly Resident):** Manages routine errands independently; primary barrier to asking for help is ***sungkan*** (hesitant to burden neighbors), even though comfortable receiving local help.

### 2.2 Target Users & Design Constraints

| Role Code | User Persona | Core Needs | Design Constraints |
| ----- | ----- | ----- | ----- |
| `resident` | Older resident (60+), living alone or daytime-alone couple | Groceries, permitted pharmacy pickup, small errands (bill counter, post office, laundry, printing/admin) from trusted neighbors | Often no smartphone/internet or WA text only; low literacy; strong *sungkan*; uneasy with strangers or unattended doorstep cash; icon-first UI, zero typing, TTS read-back |
| `caregiver` | Remote family member / relative | Submit errands remotely on behalf of linked senior, see verified volunteer's name, get delivery confirmation | Works/studies away; needs named-volunteer claim alerts to brief the senior via familiar WA text or quick phone call |
| `volunteer` | RT-verified neighbor (Karang Taruna, Linmas, *kader*, PSM, residents) | Accept or release tasks freely around work/study schedules without awkward 1-to-1 delegation | Free mainly late afternoon; needs clear scope, light rules, default Rp 200,000 cash cap, release option, RW-wide queue |
| `rt_officer` | RT/RW officer | Ensure no vulnerable resident is left unhelped; verify volunteers and link caregivers; maintain community log | Unpaid and busy; must see **exceptions only** (escalated unclaimed tasks & 24h unconfirmed reviews); lightweight non-bureaucratic controls |

## 3. Competition Phase Split & Feature Scope (STACK 2026 Compliance)

> **CRITICAL HANDBOOK RULE:** Top 10 teams MUST arrive on **Final Day (19 Dec 2026)** with a working prototype of core features AND **retain 2 to 3 substantive tasks** to complete during the live Final Day Build Session. Do NOT merge the Final Day features into the initial pre-Final-Day commit; keep them cleanly gated or scaffolded as Phase 2 tasks so commit history is traceable.

### 3.1 Phase 1 — Pre-Final Day Core Prototype (**MUST-HAVE**, Build: 1–13 Dec, Field Trial: 14–16 Dec, Package: 17–18 Dec)

1. **Role-based authentication** (Supabase Auth: Email/Password and Google Sign-In; single sign-in persisted for residents; Demo Quick-Switch gated behind `DEMO_MODE`).
2. **RT onboarding & governance:**
   * In-person RT verification toggle for volunteers (`verified_by`, `verified_at`) and suspend toggle (`is_suspended`). No ID card/KTP fields.
   * RT approval/linking of `caregiver_id` to `resident_private` (prevents unauthorized proxy submissions).
   * Configurable RT cash cap (default Rp 200,000) and onboarding consent timestamp (`consent_accepted_at`).
3. **Resident & Caregiver submission (Screen A):**
   * Large 2x2 color-coded, icon-first cards (`Groceries`, `Pharmacy pickup`, `Small errand`, `Other`) + tactile time-window pills (`As soon as possible`, `Today 10-12`, `Tomorrow morning`, `Tomorrow afternoon`). Zero typing required for core errands.
   * Built-in device TTS button: **"Bacakan ulang" / "Read it back to me"** reads selected errand type, time window, and recipient aloud in Bahasa Indonesia (or English).
   * Assisted mode pill (`Meminta untuk: Ibu Sari`) for linked caregivers and RT officers.
   * Optional brief non-medical note for `Other` / `Groceries` / `Small errand` (caregiver/RT only; **strictly hidden and disabled for `Pharmacy pickup`**).
   * Permanent bottom emergency bar: **"Darurat? Hubungi 112, bukan TerasBantu"** (`tel:112` dialer intent) + subtle notice that clinical care stays with Posbindu/Puskesmas.
4. **Blind RW volunteer feed & atomic claiming (Screen B):**
   * Unassigned verified volunteers in the RW see open tasks via restricted view `open_tasks_public`: only errand type, time window, RT number, cash cap, and status (`New` / `Taken`).
   * Single-tap **"Saya ambil" / "I'll take it"** invokes atomic RPC `claim_task()`. First tap wins; concurrent taps fail cleanly and immediately reflect `Taken`.
5. **Active claimed task view & privacy protection:**
   * Only after claiming does the assigned volunteer see `resident_private` (resident name, address, phone, non-medical note).
   * **Android `FLAG_SECURE`** enabled while this screen is mounted so screenshots and screen recordings are blocked on the address screen.
   * **"Lepas tugas" / "Release task"** button returns the task to `open` (or `escalated` if past `escalate_at`) and immediately revokes PII access.
6. **Field execution & delivery logging:**
   * Explicit reminder banner: **"Ambil uang tunai langsung tatap muka di depan pintu (jangan pernah ditinggal tanpa pengawasan). Batas Rp 200.000."**
   * Volunteer records `cash_received_idr`, `change_returned_idr`, and uploads receipt photo to private Supabase Storage (**upload widget disabled & rejected server-side for `pharmacy`**).
7. **Status notifications & Caregiver–Senior bridge:**
   * Generic high-priority FCM push alerts on submit, claim, delivery, confirmation, and escalation (zero resident PII or health details in notification payload; claim notification to requester includes the verified volunteer's name).
   * On requester's active task screen, show verified volunteer's name + clear visual status stepper + one-tap convenience button (`tel:` / share text) so a remote caregiver can easily inform the older resident via phone or familiar WhatsApp text that the verified neighbor is on the way.
8. **Recipient / Submitter confirmation & dispute:**
   * Large **"Sudah diterima" / "Received"** confirmation button closes the task (`confirmed`) and logs to `task_events`.
   * **"Ada kendala" / "Report issue"** button flags task to `rt_review`.
   * For residents without a phone, the submitting caregiver or RT officer confirms after verifying by phone or in person.
9. **Automatic escalation & 24-hour RT review (Screen C):**
   * `asap` unclaimed tasks auto-escalate to RT officer queue after **15 minutes**.
   * Scheduled window unclaimed tasks auto-escalate **30 minutes before window start**.
   * Delivered tasks unconfirmed after **24 hours** automatically enter `rt_review`.
   * RT Officer exception screen ("Perlu perhatian") lets officer **Assign a volunteer**, **Handle it directly**, or **Call and record outcome** for `rt_review` items.
10. **Append-only audit log (`task_events`) & resident privacy rights:**
    * Every state transition logged via PostgreSQL trigger.
    * Resident/caregiver can view own task history and submit a data deletion request.
    * Automated 90-day retention purge job for personal fields and receipt photos.

### 3.2 Phase 2 — Reserved Final Day Tasks (**SHOULD-HAVE**, Build Session: 19 Dec 2026)

Implement clean hooks/placeholders in Phase 1 (e.g., clearly labeled planned summary card on Screen C), and prepare separate modular implementation plans/branches for Final Day:

1. **RT Weekly Summary & CSV Export (Owner: Haris, Dika):** Live SQL aggregation of M1 (ownership coverage), M2 (median time to owner), and M3 (confirmed completion) for the RT's current week, rendered on Screen C's summary card + one-tap CSV export. *Done when:* reproduces field-trial figures accurately.
2. **Recurring Requests (Owner: Haris, Dika):** Allow caregivers/RT/residents to schedule repeating weekly errands (e.g., weekly groceries), spawning standard task instances via `pg_cron` where every occurrence still enforces a single atomic owner and `escalate_at`. *Done when:* each generated occurrence enforces single-owner claiming.
3. **Top Usability Fix & Regression QA (Owner: Dika, Nathanael):** Dedicated polish slot to resolve the #1 usability friction discovered in Stages B and C. *Done when:* a test participant completes the affected flow unaided.

### 3.3 Post-Final Day (**COULD-HAVE**, Out of MVP Scope)

* Sundanese interface localization.
* Volunteer availability hours schedule.

## 4. Core Workflow, State Machine & Business Rules

### 4.1 Task Lifecycle State Machine

```
[Submitted]
     |
     v
  (open) <------------------ volunteer calls release_task() [PII revoked]
     |   \
     |    \-- unclaimed past escalate_at (15m urgent / 30m pre-window scheduled)
     |          \
     |           v
     |      (escalated)  --> RT Officer queue: Assign volunteer OR Handle directly
     |           |                     |
     |           +---------------------+
     v                                 v
 (claimed) <---------------------------+   [Atomic single owner; PII unlocked; FLAG_SECURE ON]
     |
     | volunteer calls mark_delivered() [cash + change + non-pharmacy receipt]
     v
(delivered) --- dispute OR unconfirmed > 24h ---> (rt_review) [RT calls & resolves]
     |                                                 |
     | requester calls confirm_task()                  | RT calls rt_resolve_task()
     v                                                 v
(confirmed) <------------------------------------------+  [Closed; PII revoked; logged]
```

*(Optional pre-claim state: `cancelled` — requester may cancel only while `status IN ('open', 'escalated')`.)*

### 4.2 Escalation Timestamp Calculation (`escalate_at`)

Computed deterministically on the server inside `create_task()`:

* If `time_window = 'asap'`:
  `escalate_at = created_at + INTERVAL '15 minutes'`
* If `time_window` is a scheduled window (`today_10_12`, `tomorrow_morning` [default 08:00 WIB], `tomorrow_afternoon` [default 15:00 WIB]):
  `escalate_at = window_start_at - INTERVAL '30 minutes'`
* **Release edge case:** When a volunteer calls `release_task()`, if `now() >= escalate_at`, set `status = 'escalated'` immediately so it goes straight to the RT Officer queue; otherwise return to `status = 'open'` and notify verified RW volunteers again.

### 4.3 Scope & Safety Guardrails

* **In-Scope Errands:**
  * `groceries`: Daily necessities and market/warung shopping.
  * `pharmacy`: Permitted representative pickups only (original prescription and authorization letter handed over at door). **Notes and receipt photos strictly forbidden.**
  * `small_errand`: Counter bill payment, post office, laundry drop-off, simple document printing/admin runs.
  * `other`: Volunteer confirms details by phone or at the door, or caregiver enters a brief non-medical note.
* **Out-of-Scope (Redirect/Refuse):**
  * Emergencies -> Permanent **112** call bar.
  * Clinical care, medical advice/dosing, ambulance referrals, narcotics/psychotropics -> Redirect to **Posbindu / Puskesmas** or 112.
  * Personal in-home care or transporting the resident -> Refused.
  * Mandatory out-of-pocket fronting by volunteers -> Default safeguard is direct hand-to-hand cash at the door up to `cash_cap_idr` (default Rp 200,000, RT-adjustable).

## 5. High-Fidelity UI/UX Design System ("Warm Civic Care")

> **Design Philosophy:** Do **NOT** replicate the austere monochrome wireframe from Proposal Figure 2. TerasBantu should feel like a **warm, trustworthy, modern Indonesian neighborhood care app**—combining the calm, reassuring clarity of top healthcare/civic apps with strict **WCAG AAA senior accessibility**. Every screen should reduce *sungkan* (social hesitation), convey institutional RT trust at a glance, and remain effortlessly scannable for users aged 60+ on budget Android screens in bright outdoor daylight.

### 5.1 Color System (Warm Civic Care Palette)

* **Canvas & Surfaces (Eye-Friendly, Zero Glare):**
  * App Background Canvas: `#F8F7F4` (Warm Ivory / Alabaster — softer on aging eyes than stark pure white)
  * Elevated Card Surface: `#FFFFFF` (Crisp White with `1px solid #E6E4DD` hairline border + subtle warm shadow `0 4px 12px rgba(15, 42, 34, 0.06)`)
  * Subtle Tinted Container: `#F1F5F2` (Soft Sage Tint)
* **Brand & Action Colors:**
  * Primary Brand / Trust Green: `#0F5C43` (Deep Civic Emerald — primary buttons, active headers, verified RT badges; contrast ratio $> 8.2:1$ with white text)
  * Primary Hover / Pressed: `#0B4633`
  * Primary Soft Tint: `#E6F4EE` (Selected tile fill, verified volunteer badge background)
  * Secondary Warm Accent: `#D97706` (Warm Amber — "New" badges, pending/attention highlights, non-destructive alerts)
  * Secondary Soft Tint: `#FEF3C7`
* **Semantic & Category Colors (Color + Icon Dual Coding for Low Literacy):**
  * `Groceries` (`Belanja`): Emerald `#0F5C43` icon on `#E6F4EE` circular container
  * `Pharmacy` (`Apotek`): Medical Teal `#0E7490` icon on `#E0F2FE` circular container
  * `Small Errand` (`Urusan Ringan`): Warm Amber `#B45309` icon on `#FEF3C7` circular container
  * `Other` (`Lainnya`): Indigo Slate `#4338CA` icon on `#EEF2FF` circular container
* **Alert & Emergency Colors:**
  * Escalated / Urgent Warning: `#C2410C` (Deep Burnt Orange) on `#FFEDD5` badge
  * Emergency 112 Bar: `#B91C1C` (High-Visibility Crimson) with `#FFFFFF` bold text & icon (visually unmistakable from all other green/neutral buttons)
* **Typography Ink:**
  * Primary Ink: `#14221D` (Deep Forest Charcoal — softer and richer than pure `#000000`)
  * Secondary Ink: `#4B5E57`
  * Muted / Disabled Ink: `#7C8C86`

### 5.2 Typography, Spacing & Tactile Ergonomics

* **Typeface:** **IBM Plex Sans** (bundled `.ttf` assets in `assets/fonts/` for offline reliability).
* **Type Scale (Senior-First):**
  * Hero / Header Greeting: `22sp–24sp`, Bold (`-0.3` letter-spacing)
  * Section Label: `15sp`, SemiBold
  * Errand Tile Title: `17sp`, Bold (plus `13sp` subtle 2-word subtitle like *"Sayur, bahan pokok"*)
  * Primary Button Label: `17sp`, Bold
  * Body Text: `15sp–16sp`, Regular (`1.4` line-height)
* **Shape & Elevation:**
  * Large Errand Tiles: `20dp` border radius, minimum height `124dp`, `2.5dp` `#0F5C43` border + checkmark badge in top-right corner when selected.
  * Primary CTA Buttons: `16dp` border radius, minimum height `58dp` (generous thumb target).
  * Status Pills & Time Chips: `999dp` (full pill), minimum height `44dp`.
  * Consistent `16dp–20dp` horizontal page padding and `14dp` vertical rhythm so screens never feel cramped.
* **Micro-Interactions & Feedback:**
  * Trigger `HapticFeedback.selectionClick()` on tile/chip selection and `HapticFeedback.mediumImpact()` on claim/confirm.
  * Smooth `AnimatedContainer` (200ms ease-out) for tile selection state and active status progress bar.
  * Audio waveform animation on the **"Bacakan ulang"** button while `flutter_tts` is speaking.

### 5.3 High-Fidelity Screen-by-Screen Design

#### 1. Welcome, Consent & Demo Role Switcher (`lib/features/auth/`)
* Warm Emerald header with subtle geometric *teras* (porch/terrace) mark and TerasBantu wordmark.
* Clean white card for Email / Google Sign-In, followed by plain-language UU PDP consent sheet with green shield icon and Android battery-optimization tip card.
* When `DEMO_MODE=true`, display a polished collapsible **"Mode Demo Sintetis (RT 07 / RW 04)"** panel with 5 avatar chips (`Ibu Sari · Lansia`, `Andi · Keluarga`, `Rina · Relawan`, `Budi · Relawan 2`, `Pak Hendra · Ketua RT 07`) so judges or video recordings can jump between roles in 1 tap.

#### 2. Screen A — Resident / Caregiver Home (`lib/features/requester/`)
* **Warm Curved Emerald Top Header:**
  * Compact top row: TerasBantu logo pill, `ID | EN` language toggle, and History/Privacy icon button.
  * Friendly greeting: *"Butuh bantuan apa hari ini?"*
  * Assisted-mode context pill (glassmorphic white-on-emerald): *"Untuk: Ibu Sari (RT 07)"* — tappable for caregivers/RT officers to switch between linked residents.
* **2x2 Tactile Errand Grid:**
  * Four elevated white cards with soft colored circular icon badges (48dp) and bold labels:
    1. **Belanja harian** (*Pasar, warung, kebutuhan rumah*) — Shopping basket icon
    2. **Ambil obat apotek** (*Dengan resep & surat kuasa*) — Pharmacy cross/bag icon
    3. **Urusan ringan** (*Tagihan, pos, laundry, cetak*) — Document/receipt icon
    4. **Lainnya** (*Bantuan ringan sekitar rumah*) — Sparkle/hand-heart icon
  * Selecting **Ambil obat apotek** smoothly expands a reassuring teal privacy banner: *"Privasi terjaga: catatan & foto struk dinonaktifkan otomatis agar nama obat tidak tersimpan."*
  * Selecting **Lainnya** (for caregiver/RT) optionally reveals a clean single-line non-medical note input.
* **Time Window Selector ("Kapan dibutuhkan?"):**
  * 2x2 or wrap grid of high-contrast tactile pills with subtle clock/sun icons: `Secepatnya` (with lightning/clock icon), `Hari ini 10-12`, `Besok pagi`, `Besok sore`.
* **Action Stack:**
  * Secondary outlined button (emerald border, speaker icon + subtle wave animation when playing): **"Bacakan ulang pilihan saya"** (`Read it back to me`).
  * Primary solid emerald button (`#0F5C43`, `58dp` height, gentle shadow): **"Kirim permintaan bantuan"** (`Send request`).
* **Docked Emergency Footer:**
  * Distinct Crimson (`#B91C1C`) bar pinned cleanly at the bottom with phone icon: **"Darurat medis? Hubungi 112 (bukan TerasBantu)"** + micro-caption *"Pemeriksaan rutin & ambulans tetap melalui Posbindu / Puskesmas."*
* **Active Request Status Sheet / Screen (Requester & Caregiver):**
  * Clean 4-step horizontal/vertical Emerald progress stepper (`Menunggu` -> `Relawan menuju rumah` -> `Sudah diantar` -> `Selesai`).
  * Once `claimed`, displays a **Verified Neighbor Card** (avatar initials, name, green check badge *"Terverifikasi RT 07 · Karang Taruna"*).
  * For caregivers, displays a warm secondary button: **"Kabari Ibu Sari (Telepon / WA)"** to alert the senior directly so they are ready at the door without opening tracking links.
  * Once `delivered`, displays clean cash summary (`Uang diterima`, `Kembalian`, plus non-pharmacy receipt thumbnail) and a large Emerald **"Sudah diterima"** (`confirm_task`) CTA + subtle **"Laporkan kendala"** (`dispute_task`) link.

#### 3. Screen B — Verified Volunteer Feed & Execution (`lib/features/volunteer/`)
* **Emerald Trust Header:**
  * Title: *"Bantuan Warga RW 04"*
  * Verification status chip: Green check pill *"Terverifikasi RT 07 · Siap membantu"* (or amber *"Menunggu verifikasi tatap muka RT 07"* if unverified).
  * Clean segmented filter: `Terbuka` (`Open`) | `Tugas Saya` (`My Active Task`).
* **Blind Task Cards (`open_tasks_public`):**
  * Elevated white cards with category icon badge, `Baru` (amber pill) or `Sudah diambil` (muted gray pill), RT tag (`RT 07`), time window (`Hari ini 10-12`), and cash cap (`Maks. Rp 200rb`).
  * Compact soft-sage privacy lock strip inside each open card: Lock icon + *"Nama, alamat, dan telepon terbuka setelah Anda mengambil tugas."*
  * Full-width Emerald CTA: **"Saya ambil tugas ini"** (`claim_task()`). Taken cards appear gracefully dimmed with disabled state.
* **Active Claimed Task Screen (`FLAG_SECURE` ACTIVE):**
  * Top security strip (deep charcoal/emerald): Shield-lock icon + *"Mode Privasi Aktif · Tangkapan layar diblokir"*.
  * Unlocked Resident Card: Resident Name, Street/House Address, large **"Telepon Warga"** (`tel:`) button, and non-medical note (if applicable).
  * Warm Amber safety callout: *"Serah-terima uang tunai langsung tatap muka di depan pintu (maks. Rp 200.000). Jangan tinggalkan uang tanpa pengawasan."*
  * Bottom Actions: Primary Emerald **"Tandai sudah diantar"** (opens clean bottom sheet for cash received, change returned, and non-pharmacy receipt camera capture — camera card replaced by teal privacy lock notice for `pharmacy`) + outlined muted **"Lepas tugas"** button.

#### 4. Screen C — RT Officer Exception Queue & Governance (`lib/features/rt_officer/`)
* **Executive Civic Header (Deep Emerald):**
  * Title: *"Pantauan RT 07"* (`Needs attention`)
  * Live exception counter badge (`2 perlu tindakan`) + tab navigation: `Perlu Tindakan` (Exceptions) | `Kelola Warga` (Verify Volunteers, Link Caregivers, RT Cash Cap, Assisted Request).
* **Exception Cards:**
  * **Escalated Unclaimed Card:** Burnt-orange top accent bar + pill `Belum diambil 17 mnt`, errand icon, resident name, time window, and dual action row: solid Emerald **"Tugaskan relawan"** (opens verified RW volunteer picker) + outlined **"Saya tangani"**.
  * **24h / Dispute Review Card:** Amber accent bar + pill `Belum dikonfirmasi 24 jam`, resident + volunteer names, and action **"Telepon & catat hasil"**.
* **Weekly Summary Card (Bottom Dark Emerald Card `#0B3D2C`):**
  * High-contrast white metrics (`14 permintaan · 14 tertangani · 13 terkonfirmasi`).
  * In Phase 1 (Pre-Final Day), displays a crisp translucent pill `"Pratinjau sintetis · Fitur live & ekspor CSV diselesaikan di Final Day"` to comply 100% with STACK 2026 progress honesty rules.
  * In Phase 2 (Final Day Task #1), activates live M1–M3 metrics + **"Ekspor CSV"** button.

## 6. System Architecture & Tech Stack

```
+-----------------------------------+       HTTPS + JWT       +-----------------------------------------------+
|  Flutter App (Android First)      | <---------------------> |  Supabase Managed Backend (Free Tier)         |
|  - Warm Civic Care High-Fi UI     |                         |  +-------------------------------------------+ |
|  - Single codebase, 3 role views  |                         |  | Supabase Auth (Email / Google Sign-In)    | |
|  - flutter_tts (built-in readback)|                         |  +-------------------------------------------+ |
|  - FLAG_SECURE on address screen  |                         |  | PostgreSQL + RLS + SECURITY DEFINER RPCs  | |
|  - Permanent 112 dialer bar       |                         |  | Tables: profiles, resident_private,       | |
|  - No secrets stored in client    |                         |  |         tasks, task_events (append-only)  | |
|  - Local demo fallback mode       |                         |  | View:   open_tasks_public                 | |
+-----------------------------------+                         |  +-------------------------------------------+ |
                 ^                                            |  | Private Storage ('receipts' bucket)       | |
                 | High-priority FCM Push                     |  +-------------------------------------------+ |
                 | (Generic text, zero PII)                   |  | pg_cron (1-min) + GH Actions Fallback     | |
                 |                                            |  +-------------------+-----------------------+ |
+----------------+------------------+                         |                      | DB Trigger              |
|  Firebase Cloud Messaging (FCM)   | <-----------------------+----------------------+                         |
+-----------------------------------+                         |  | Edge Function: send-task-alert            | |
                                                              |  | (Holds FCM credential server-side)        | |
                                                              +-----------------------------------------------+
```

### 6.1 Concrete Package & Dependency Choices

* **Flutter (Dart 3.x / Flutter 3.24+):**
  * `supabase_flutter` — Auth, PostgREST, RPC, Storage
  * `firebase_core`, `firebase_messaging`, `flutter_local_notifications` — High-priority Android push alerts
  * `flutter_tts` — Built-in offline-capable Indonesian/English text-to-speech read-back
  * `url_launcher` — Native `tel:112` emergency dialer and tap-to-call resident/volunteer
  * `image_picker` + `flutter_image_compress` — Non-pharmacy receipt photo capture
  * `flutter_riverpod` (or `provider`) — Clean, testable state management
  * `go_router` — Role-guarded navigation
  * Bundled `IBM Plex Sans` `.ttf` assets in `assets/fonts/` (ensures crisp typography even in offline demo fallback)
  * Native Android `MethodChannel` (5 lines of Kotlin in `MainActivity.kt`) for `WindowManager.LayoutParams.FLAG_SECURE` toggle
* **Backend:** Supabase CLI migrations (`supabase/migrations/`), Deno Edge Functions (`supabase/functions/`), automated SQL/TypeScript security test suite (`tests/`), and GitHub Actions workflow (`.github/workflows/cron-fallback.yml`).

## 7. Database Schema, RLS, Views, RPCs & Triggers (Canonical Contract)

### 7.1 Core 4 Tables (Frozen Schema Aligned with Architecture)

```sql
-- Extensions
CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "pg_cron";

-- Enums
CREATE TYPE user_role AS ENUM ('resident', 'caregiver', 'volunteer', 'rt_officer');
CREATE TYPE errand_type AS ENUM ('groceries', 'pharmacy', 'small_errand', 'other');
CREATE TYPE time_window_type AS ENUM ('asap', 'today_10_12', 'tomorrow_morning', 'tomorrow_afternoon');
CREATE TYPE task_status AS ENUM ('open', 'claimed', 'delivered', 'confirmed', 'escalated', 'rt_review', 'cancelled');

-- 1. profiles: identity, role, RT/RW membership, RT verification, and FCM token
CREATE TABLE public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    full_name TEXT NOT NULL,
    role user_role NOT NULL DEFAULT 'resident',
    rt_number TEXT NOT NULL,             -- e.g. '07'
    rw_number TEXT NOT NULL,             -- e.g. '04'
    verified_by UUID REFERENCES public.profiles(id),
    verified_at TIMESTAMPTZ,
    is_suspended BOOLEAN NOT NULL DEFAULT FALSE,
    default_cash_cap_idr INTEGER NOT NULL DEFAULT 200000 CHECK (default_cash_cap_idr > 0),
    fcm_token TEXT,                      -- refreshed on sign-in, cleared on sign-out
    consent_accepted_at TIMESTAMPTZ,
    is_synthetic BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 2. resident_private: isolated PII + RT-verified caregiver link (UU PDP separation)
CREATE TABLE public.resident_private (
    resident_id UUID PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
    full_name TEXT NOT NULL,
    address TEXT NOT NULL,
    phone TEXT NOT NULL,
    caregiver_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    linked_by_rt_id UUID REFERENCES public.profiles(id),
    rt_number TEXT NOT NULL,
    rw_number TEXT NOT NULL,
    is_synthetic BOOLEAN NOT NULL DEFAULT FALSE,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 3. tasks: errand dispatch state machine with server-side pharmacy & cash guards
CREATE TABLE public.tasks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    resident_id UUID NOT NULL REFERENCES public.profiles(id),
    submitter_id UUID NOT NULL REFERENCES public.profiles(id),
    assignee_id UUID REFERENCES public.profiles(id),
    rt_number TEXT NOT NULL,
    rw_number TEXT NOT NULL,
    errand_type errand_type NOT NULL,
    time_window time_window_type NOT NULL,
    window_start_at TIMESTAMPTZ,
    status task_status NOT NULL DEFAULT 'open',
    note TEXT,
    cash_cap_idr INTEGER NOT NULL DEFAULT 200000 CHECK (cash_cap_idr > 0),
    cash_received_idr INTEGER CHECK (cash_received_idr IS NULL OR (cash_received_idr >= 0 AND cash_received_idr <= cash_cap_idr)),
    change_returned_idr INTEGER CHECK (change_returned_idr IS NULL OR change_returned_idr >= 0),
    receipt_path TEXT,
    escalate_at TIMESTAMPTZ NOT NULL,
    delivered_at TIMESTAMPTZ,
    confirmed_at TIMESTAMPTZ,
    purged_at TIMESTAMPTZ,
    is_synthetic BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),

    -- SERVER-SIDE PHARMACY PRIVACY GUARD (medicine names & receipts never stored)
    CONSTRAINT chk_pharmacy_no_note_or_receipt
        CHECK (errand_type <> 'pharmacy' OR (note IS NULL AND receipt_path IS NULL))
);

-- 4. task_events: append-only audit trail (NO PII or medicine names in metadata)
CREATE TABLE public.task_events (
    id BIGSERIAL PRIMARY KEY,
    task_id UUID NOT NULL REFERENCES public.tasks(id) ON DELETE CASCADE,
    actor_id UUID REFERENCES public.profiles(id),
    event_type TEXT NOT NULL, -- 'submitted','claimed','released','escalated','rt_assigned','delivered','disputed','rt_review_24h','confirmed','cancelled','purged_90d'
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_tasks_rw_status ON public.tasks(rw_number, status);
CREATE INDEX idx_tasks_escalate ON public.tasks(status, escalate_at);
CREATE INDEX idx_tasks_delivered ON public.tasks(status, delivered_at);
CREATE INDEX idx_task_events_task_id ON public.task_events(task_id, created_at);
```

### 7.2 Restricted Public View (`open_tasks_public`) — Closing PostgreSQL Row-vs-Column RLS Gap

Because PostgreSQL RLS filters rows rather than columns, unassigned RW volunteers MUST NOT have direct `SELECT` access to `public.tasks` rows where `status = 'open'`. Instead, grant access **only** to this restricted view:

```sql
CREATE OR REPLACE VIEW public.open_tasks_public
WITH (security_barrier = true) AS
SELECT
    t.id,
    t.errand_type,
    t.time_window,
    t.window_start_at,
    t.rt_number,
    t.rw_number,
    t.status,
    t.cash_cap_idr,
    t.created_at
FROM public.tasks t
JOIN public.profiles me ON me.id = auth.uid()
WHERE me.role = 'volunteer'
  AND me.verified_by IS NOT NULL
  AND me.is_suspended = FALSE
  AND me.rw_number = t.rw_number
  AND t.status IN ('open', 'claimed');
```

### 7.3 Row-Level Security (RLS) Access Control Matrix

Enable RLS on all 4 tables (`ALTER TABLE ... ENABLE ROW LEVEL SECURITY;`). Block all direct client `INSERT`/`UPDATE`/`DELETE` on `tasks` and `task_events` (all mutations go through audited `SECURITY DEFINER` RPCs).

| Table / View | Resident / Linked Caregiver | Unassigned Verified Volunteer | Assigned Volunteer (`assignee_id = auth.uid()`) | RT Officer (Same RT) |
| ----- | ----- | ----- | ----- | ----- |
| `open_tasks_public` | No (uses own `tasks`) | `SELECT` same RW (`open`/`claimed`, no PII/note/cash/receipt) | `SELECT` same RW | No (uses `tasks`) |
| `tasks` | `SELECT` own or linked resident's tasks | **DENY** | `SELECT` own assigned tasks only | `SELECT` same RT tasks |
| `resident_private` | `SELECT` own or RT-linked resident | **DENY** | `SELECT` **ONLY** while linked task has `status = 'claimed' AND assignee_id = auth.uid()` | `SELECT` / `UPDATE` same RT |
| `task_events` | `SELECT` events for own tasks | **DENY** | `SELECT` own actions / own tasks | `SELECT` same RT |
| `tasks` Direct `UPDATE` | **DENY** (use RPC) | **DENY** (use RPC) | **DENY** (use RPC) | **DENY** (use RPC) |
| `task_events` `UPDATE`/`DELETE` | **DENY** (append-only) | **DENY** | **DENY** | **DENY** |

Key RLS policy for `resident_private`:

```sql
CREATE POLICY resident_private_select_policy ON public.resident_private
FOR SELECT TO authenticated
USING (
    resident_id = auth.uid()
    OR (caregiver_id = auth.uid() AND linked_by_rt_id IS NOT NULL)
    OR EXISTS (
        SELECT 1 FROM public.profiles p
        WHERE p.id = auth.uid()
          AND p.role = 'rt_officer'
          AND p.rt_number = resident_private.rt_number
          AND p.rw_number = resident_private.rw_number
    )
    OR EXISTS (
        SELECT 1 FROM public.tasks t
        WHERE t.resident_id = resident_private.resident_id
          AND t.assignee_id = auth.uid()
          AND t.status = 'claimed'
    )
);
```

### 7.4 `SECURITY DEFINER` RPC Functions (Atomic & Tamper-Proof)

Every RPC must set `SET search_path = public` and verify `auth.uid()` explicitly:

1. **`create_task(p_resident_id, p_errand_type, p_time_window, p_window_start_at, p_note)`** — Validates caller is `p_resident_id`, RT-verified `caregiver_id`, or same-RT `rt_officer`. Forces `p_note = NULL` for `pharmacy`. Computes `escalate_at` (`+15 min` for `asap`; `-30 min` pre-window for scheduled). Logs `'submitted'`.
2. **`claim_task(target_id UUID)`** — Verifies `role = 'volunteer'`, `verified_by IS NOT NULL`, `is_suspended = FALSE`, and matching `rw_number`. Executes atomic single-transaction `UPDATE public.tasks SET status = 'claimed', assignee_id = auth.uid(), updated_at = now() WHERE id = target_id AND status = 'open' AND rw_number = v_caller_rw RETURNING *;`. Logs `'claimed'`.
3. **`release_task(target_id UUID)`** — Verifies `assignee_id = auth.uid()` and `status = 'claimed'`. Sets `assignee_id = NULL`, `status = CASE WHEN now() >= escalate_at THEN 'escalated' ELSE 'open' END`. Logs `'released'`.
4. **`mark_delivered(target_id UUID, p_cash_received INTEGER, p_change_returned INTEGER, p_receipt_path TEXT)`** — Verifies `assignee_id = auth.uid()` and `status = 'claimed'`. Rejects `p_receipt_path IS NOT NULL` for `pharmacy`. Validates `p_cash_received <= cash_cap_idr`. Sets `status = 'delivered'`, `delivered_at = now()`. Logs `'delivered'`.
5. **`confirm_task(target_id UUID)`** — Verifies caller is `resident_id`, `submitter_id` (while `delivered`), or same-RT `rt_officer` (while `delivered` or `rt_review`). Sets `status = 'confirmed'`, `confirmed_at = now()`. Logs `'confirmed'`.
6. **`dispute_task(target_id UUID, p_reason_code TEXT)`** — Verifies caller is `resident_id` or `submitter_id` while `delivered`. Sets `status = 'rt_review'`. Logs `'disputed'`.
7. **`rt_assign_or_handle_task(target_id UUID, p_volunteer_id UUID)`** — Verifies caller is same-RT `rt_officer` and task is `open` or `escalated`. Assigns verified RW volunteer or self. Logs `'rt_assigned'`.
8. **RT Governance RPCs:** `rt_verify_volunteer(p_volunteer_id)`, `rt_suspend_volunteer(p_volunteer_id, p_suspended)`, `rt_link_caregiver(p_resident_id, p_caregiver_id)`, `rt_update_cash_cap(p_new_cap)`.

### 7.5 Supabase Storage Policy (`receipts` Private Bucket)

* Bucket `receipts` MUST be **private** (signed URLs only). Path: `{rw_number}/{rt_number}/{task_id}.jpg`.
* **`INSERT` Policy:** Allowed ONLY if caller is `tasks.assignee_id`, `tasks.status = 'claimed'`, AND **`tasks.errand_type <> 'pharmacy'`**.
* **`SELECT` Policy:** Allowed ONLY if caller is task's `resident_id`, `submitter_id`, `assignee_id`, or same-RT `rt_officer`.

### 7.6 Scheduled Jobs (`pg_cron` + GitHub Actions Fallback)

One scheduled maintenance function `run_scheduled_maintenance()` invoked every minute by `pg_cron` (and mirrored via `.github/workflows/cron-fallback.yml` hitting a secret-authenticated Edge Function `scheduled-maintenance` as fallback and Supabase keep-alive):

1. **Unclaimed Escalation:** `status = 'open' AND now() >= escalate_at` -> `status = 'escalated'` + `'escalated'` event.
2. **24h Confirmation Review:** `status = 'delivered' AND now() >= delivered_at + interval '24 hours'` -> `status = 'rt_review'` + `'rt_review_24h'` event.
3. **90-Day UU PDP Retention Purge (daily):** Confirmed tasks older than 90 days -> clear `note` & `receipt_path`, delete Storage object, set `purged_at = now()`, log `'purged_90d'`.

## 8. Push Notifications & Budget-Phone Reliability

* **Trigger -> Edge Function (`send-task-alert`) -> FCM:**
  * Database trigger on `task_events` insert invokes Edge Function using server secret.
  * Edge Function holds FCM HTTP v1 credential as a Supabase Secret and queries `profiles.fcm_token`.
* **Strict Zero-PII Notification Copy Templates:**
  * On `submitted` (verified RW volunteers): `"Permintaan baru di RT 07"` / `"Jenis: Belanja harian · Hari ini 10-12. Buka TerasBantu untuk mengambil."`
  * On `claimed` (resident/submitter): `"Relawan sedang menuju rumah"` / `"[Nama Relawan] (terverifikasi RT 07) mengambil permintaan Anda."`
  * On `escalated` (same-RT officer): `"Perlu perhatian di RT 07"` / `"Ada permintaan yang belum diambil. Ketuk untuk menugaskan relawan."`
  * On `delivered` (resident/submitter): `"Bantuan sudah diantar"` / `"Mohon konfirmasi penerimaan di aplikasi TerasBantu."`
  * On `rt_review_24h` / `disputed` (same-RT officer): `"Tinjauan RT diperlukan"` / `"Ada tugas yang menunggu konfirmasi atau tindak lanjut."`
* **Budget Android Reliability:** High-priority FCM channel (`terasbantu_alerts`), onboarding battery-optimization tip, and automatic list refresh on app open / `AppLifecycleState.resumed`.

## 9. Privacy, UU PDP (Law No. 27/2022) & Data Governance

* Treat pharmacy-related errands with maximum minimization under Indonesia's Law No. 27/2022 (UU PDP).
* Record `profiles.consent_accepted_at` at onboarding before allowing task submission.
* Caregivers submit only for residents linked by an RT officer (`linked_by_rt_id IS NOT NULL`).
* Include a "Riwayat & Privasi" screen allowing residents/caregivers to inspect their own events and request deletion (`request_data_deletion()`).
* All screenshots, seed SQL, automated tests, and video/live demos use strictly synthetic accounts flagged `is_synthetic = true`.

## 10. Mandatory Automated QA & Verification Suite

Antigravity MUST generate an executable automated test suite (`tests/security_and_concurrency.test.ts`) covering the **0-failure privacy & concurrency guardrail**:

| Test ID | Verification Target | Expected Result (Pass/Fail) |
| ----- | ----- | ----- |
| `T01_RLS_UNASSIGNED_BLOCK` | Unassigned verified volunteer queries `resident_private` and `tasks` directly | **0 rows returned**; only `open_tasks_public` returns non-PII summary fields |
| `T02_RLS_CROSS_RW_BLOCK` | Verified volunteer from RW 05 queries RW 04 `open_tasks_public` and calls `claim_task()` | **0 rows returned**; `claim_task()` rejected |
| `T03_RPC_UNVERIFIED_BLOCK` | Unverified volunteer, suspended volunteer, and resident attempt `claim_task()` | **All rejected** by `SECURITY DEFINER` guard |
| `T04_DIRECT_UPDATE_BLOCK` | Authenticated client attempts raw `UPDATE public.tasks SET status = 'claimed'` | **Rejected** by RLS |
| `T05_ATOMIC_CONCURRENCY` | Two verified volunteers in RW 04 invoke `claim_task(same_id)` simultaneously via `Promise.all` | **Exactly 1 succeeds**, 1 returns conflict; `assignee_id` equals winner |
| `T06_PII_UNLOCK_AND_REVOKE` | Winning volunteer reads `resident_private` (succeeds), then calls `release_task()` and reads again | **1 row while claimed -> 0 rows immediately after release** (and 0 rows after `confirm_task()`) |
| `T07_PHARMACY_GUARD` | Attempt `create_task` with `errand_type = 'pharmacy'` and non-null `note`, OR `mark_delivered` with `receipt_path`, OR Storage upload to `receipts` for pharmacy task | **All rejected** by DB `CHECK` constraint & Storage policy |
| `T08_ESCALATION_AND_24H` | Seed overdue `asap` (+15m), overdue scheduled (-30m before window), and delivered > 24h tasks; run `run_scheduled_maintenance()` | `asap` & scheduled move to `escalated`; delivered > 24h moves to `rt_review`; `task_events` appended |
| `T09_CASH_CAP_GUARD` | Volunteer attempts `mark_delivered()` with `cash_received_idr > cash_cap_idr` | **Rejected** by DB `CHECK` constraint |
| `T10_EVENT_APPEND_ONLY` | Any role attempts `UPDATE` or `DELETE` on `task_events` | **Rejected** by RLS |

Include Flutter widget tests verifying: resident submission in $\le 3$ taps, `pharmacy` hides note & receipt upload UI, and `112` emergency bar is always visible on Screen A.

## 11. Synthetic Demo Data, Local Fallback & STACK 2026 Deliverables

### 11.1 Synthetic Seed Dataset (`supabase/seed.sql`)

Model after **RT 07 / RW 04** with strictly synthetic personas (`is_synthetic = true`):

* **RT Officer:** Pak Hendra (`rt07.officer@demo.terasbantu.local`, RT 07 / RW 04)
* **Residents:** Ibu Sari (linked to Caregiver Andi), Pak Darto (no smartphone — RT-assisted), Ibu Rukmini
* **Caregiver:** Andi (`andi.caregiver@demo.terasbantu.local`, RT-linked to Ibu Sari)
* **Volunteers:** Rina (verified, Karang Taruna RW 04), Budi (verified, Linmas RW 04 — concurrent claim demo), Dimas (unverified — RT verification demo)
* **Sample Tasks:** 1 open grocery task, 1 claimed pharmacy task, 1 escalated urgent task (17 min unclaimed), and 1 delivered task unconfirmed for 24h.

### 11.2 Local Demonstration Fallback (Handbook Final Phase Requirement)

1. Support running Supabase locally via `supabase start` OR an in-app **`LOCAL_DEMO_MODE=true`** repository in Flutter that simulates all 4 tables, atomic claim lock, privacy unlock/revoke, escalation timer, pharmacy guard, and instant role switching completely offline on one Android device.
2. Display a clear badge `"Offline Demo Fallback (Synthetic Data)"` when running offline so simulated behavior is 100% transparent to judges.

### 11.3 Required Repository `README.md` Sections (Handbook Checklist)

Generate an English `README.md` covering: project overview & team `larpathon`, setup & APK build commands, synthetic demo accounts & 3-role walkthrough, `T01`–`T10` test commands, Third-Party Resources (Flutter, Supabase, FCM, IBM Plex Sans), Material AI Assistance disclosure (**Antigravity**, **Claude**, **Gemini** — reiterating TerasBantu itself has zero AI), known limitations, and `FINAL_DAY_CHANGELOG.md` template.

## 12. Recommended Repository Structure & Build Order for Antigravity

```
terasbantu/
├── README.md
├── FINAL_DAY_CHANGELOG.md
├── .env.example
├── .github/workflows/cron-fallback.yml
├── supabase/
│   ├── config.toml
│   ├── migrations/
│   │   ├── 001_schema_and_constraints.sql
│   │   ├── 002_views_and_rls.sql
│   │   ├── 003_security_definer_rpcs.sql
│   │   ├── 004_triggers_and_cron.sql
│   │   └── 005_storage_policies.sql
│   ├── functions/
│   │   ├── send-task-alert/index.ts
│   │   └── scheduled-maintenance/index.ts
│   └── seed.sql
├── tests/security_and_concurrency.test.ts
└── app/
    ├── pubspec.yaml
    ├── assets/fonts/                # Bundled IBM Plex Sans (.ttf)
    ├── android/app/src/main/kotlin/.../MainActivity.kt  # FLAG_SECURE channel
    ├── lib/
    │   ├── main.dart
    │   ├── core/
    │   │   ├── config/              # AppConfig, DEMO_MODE, LOCAL_DEMO_MODE
    │   │   ├── theme/               # Warm Civic Care theme (Emerald/Ivory/Amber/Crimson)
    │   │   ├── l10n/                # Bahasa Indonesia (default) + English toggle
    │   │   ├── services/            # tts_service.dart, fcm_service.dart, secure_screen_service.dart
    │   │   └── repositories/        # TaskRepository + SupabaseTaskRepository + LocalDemoTaskRepository
    │   ├── features/
    │   │   ├── auth/                # Login, UU PDP consent, battery tip, Demo Role Switcher
    │   │   ├── requester/           # Screen A (Warm 2x2 tiles, TTS, 112 bar) + Status Stepper & Confirm
    │   │   ├── volunteer/           # Screen B (Blind RW feed) + Claimed Address (FLAG_SECURE) + Deliver
    │   │   └── rt_officer/          # Screen C (Exception queue) + Verify + Link Caregiver + Admin
    │   └── shared/widgets/
    └── test/
```

**Execution Order:** (1) SQL migrations `001`–`005` + `seed.sql` -> (2) Automated `T01`–`T10` test suite -> (3) Edge Functions + `cron-fallback.yml` -> (4) Flutter Warm Civic Care theme, `id`/`en` l10n, TTS, `FLAG_SECURE`, & repositories -> (5) Screens A, B, C + Demo Switcher (with Phase 2 Final Day hooks clearly marked) -> (6) Widget tests, APK release check, `README.md`, and `FINAL_DAY_CHANGELOG.md`.