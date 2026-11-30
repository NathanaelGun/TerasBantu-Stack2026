# Synthetic Demo Accounts & Test Scenarios (`RT 07 / RW 04`)

> **100% Synthetic Sandbox Notice:** Every user profile, street address, phone number, cash entry, and receipt placeholder below is **completely synthetic (`is_synthetic = true`)** and created solely to demonstrate TerasBantu's role flows and privacy guardrails. Seed records are defined in [`terasbantu-mobile/src/core/seed.ts`](../terasbantu-mobile/src/core/seed.ts) and stored locally in browser `localStorage` (`terasbantu_temp_auth_db_v2`) until reset via **Reset Temp DB**.

---

## 1. Demo Sign-In Accounts (All Roles)

Default password for all pre-seeded accounts: **`123456`**

| # | Role (`profiles.role`) | Full Name | Email | Password | Neighborhood | Verification Status | Primary Test Scenario |
| :-: | :--- | :--- | :--- | :---: | :--- | :--- | :--- |
| 1 | `resident` (Older Resident) | **Ibu Sari** | `sari@terasbantu.id` | `123456` | RT 07 / RW 04 | Active (linked to Andi) | **Screen A:** Zero-typing `<= 3` tap submission, spoken TTS read-back, permanent `112` emergency bar, active pharmacy pickup status |
| 2 | `resident` (Older Resident) | **Ibu Rukmini** | `rukmini@terasbantu.id` | `123456` | RT 07 / RW 04 | Active | **Screen A:** Has 1 open grocery request & 1 delivery awaiting 24h confirmation |
| 3 | `resident` (No Smartphone) | **Pak Darto** | `darto@terasbantu.id` | `123456` | RT 07 / RW 04 | Active (RT-assisted) | **Screen A:** Has 1 urgent document errand already escalated after 17 minutes unclaimed |
| 4 | `caregiver` (Remote Relative) | **Andi Pratama** | `andi@terasbantu.id` | `123456` | RT 07 / RW 04 | Linked by RT to Ibu Sari | **Screen A (Assisted Mode):** Submit remotely on Ibu Sari's behalf, non-medical notes, pharmacy note block, plain WhatsApp/call briefing button |
| 5 | `volunteer` (Verified #1) | **Rina Kusuma** | `rina@terasbantu.id` | `123456` | RT 07 / RW 04 (Karang Taruna) | Verified by RT 07 | **Screen B:** Blind RW 04 queue (`0 PII`) + holds 1 active pharmacy pickup (`FLAG_SECURE: ON`, receipt photo blocked by `T07`) |
| 6 | `volunteer` (Verified #2) | **Budi Santoso** | `budi@terasbantu.id` | `123456` | RT 06 / RW 04 (Linmas RW 04) | Verified by RT 07 | **Screen B:** Claim open grocery errand, test atomic concurrent race (`T05`), and verify immediate PII revocation on release (`T06`) |
| 7 | `rt_officer` (RT Chair) | **Pak Hendra** | `hendra@terasbantu.id` | `123456` | RT 07 / RW 04 | Active (RT 07 Chair) | **Screen C:** Exception-only queue (escalated & 24h review), in-person volunteer verification (zero KTP stored), caregiver linking, adjustable Rp 200,000 cash cap, RT-assisted submission |
| 8 | `volunteer` (Unverified) | **Dimas Saputra** | `dimas@terasbantu.id` | `123456` | RT 07 / RW 04 | **Pending RT 07 check** | **Screen 1E:** Pending verification gate & `T03` unverified claim block |
| 9 | `volunteer` (Cross-RW) | **Siti Rahma** | `siti@terasbantu.id` | `123456` | RT 02 / **RW 05** | Verified in RW 05 | **Screen B (`T02` Isolation):** Sees **0 tasks** from RW 04, proving strict RW boundary isolation |

### Direct URL Query Shortcuts
Append `?lang=en` (or `?lang=id`) and optional `&demo=<persona>` when opening `http://localhost:5173/`:
- `http://localhost:5173/?lang=en` — Starts at `1A Splash` → `1B Sign In` in English
- `http://localhost:5173/?lang=en&demo=sari` — Opens directly as **Ibu Sari** (Older Resident)
- `http://localhost:5173/?lang=en&demo=andi` — Opens directly as **Andi Pratama** (Remote Caregiver)
- `http://localhost:5173/?lang=en&demo=rina` — Opens directly as **Rina Kusuma** (Verified Volunteer)
- `http://localhost:5173/?lang=en&demo=budi` — Opens directly as **Budi Santoso** (Verified Volunteer)
- `http://localhost:5173/?lang=en&demo=hendra` — Opens directly as **Pak Hendra** (RT 07 Officer)

---

## 2. Synthetic Private Household Records (`resident_private`)

Protected by simulated Row-Level Security (`queryResidentPrivate()`): readable only by the resident, their RT-linked caregiver, their same-RT officer, or **the single assigned volunteer solely while `tasks.status = 'claimed'`**:

| Resident ID | Synthetic Name | Synthetic Door Address | Synthetic Phone | RT-Linked Caregiver | Has Smartphone |
| :--- | :--- | :--- | :---: | :--- | :---: |
| `prof-sari-rt07` | Ibu Sari Widyastuti | Jl. Melati No. 14, RT 07 / RW 04 (Green Gate) | `0812-0000-0714` | Andi Pratama (`andi@terasbantu.id`) | Yes |
| `prof-darto-rt07` | Pak Darto Suherman | Gg. Kenanga No. 5, RT 07 / RW 04 (Near Guard Post) | `0812-0000-0705` | *(Unlinked — RT-assisted)* | No |
| `prof-rukmini-rt07` | Ibu Rukmini Hasan | Jl. Melati No. 22, RT 07 / RW 04 (Beside Mushola) | `0812-0000-0722` | *(Unlinked)* | Yes |

---

## 3. Initial Seed Tasks (`tasks`)

| Task ID | Errand Type | Resident | Current Handler | Initial Status | Demonstration Purpose |
| :--- | :--- | :--- | :--- | :---: | :--- |
| `task-open-grocery-01` | Daily Groceries (`today_10_12`) | Ibu Rukmini | *(None)* | `open` | Ready to be claimed in Screen B or raced via **Concurrent Race `T05`** |
| `task-claimed-pharmacy-02` | Pharmacy Pickup (`asap`) | Ibu Sari (via Andi) | Rina Kusuma | `claimed` | Demonstrates **`FLAG_SECURE: ON`**, temporary PII unlock, and server-side pharmacy receipt/note block (`T07`) |
| `task-escalated-urgent-03` | Documents & Bills (`asap`) | Pak Darto (via RT) | *(Escalated after 17m)* | `escalated` | Appears immediately in Pak Hendra's **Needs Action** queue (*Assign Volunteer* / *Handle Directly*) |
| `task-review-24h-04` | Daily Groceries | Ibu Rukmini | Budi Santoso | `rt_review` | Delivered >24h ago without confirmation; routed to RT review for a quick phone follow-up |
| `task-confirmed-history-05` | Daily Groceries | Ibu Sari | Budi Santoso | `confirmed` | Closed audit-log example with recorded cash/change & 90-day UU PDP retention controls |

---

## 4. End-to-End Onboarding & Live RT Verification Test (`1A → 1E → Screen C`)

1. Open `http://localhost:5173/?lang=en` and proceed from **1A Splash** to **1B Sign In**.
2. Click **Sign Up (`1C`)**, register a new neighbor account (e.g., `slamet@terasbantu.id`), and choose **Volunteer** on **1D Role Selection** → the app routes to **1E Pending RT Verification** (blocking access to resident tasks).
3. Switch to **Pak Hendra (`hendra@terasbantu.id` / `123456`)** → open the **Residents & Pool** tab → toggle verification ON for your newly registered volunteer (in-person check, zero KTP stored).
4. Sign back in as the new volunteer and accept the **UU PDP Privacy Consent** prompt → the account now accesses the RW 04 blind queue in **Screen B**.
