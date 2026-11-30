# TerasBantu — UI/UX Grand Design System & Accessibility Specification

- **Figma Design System & Clickable Prototype:** [figma.com/design/h7awAPuJ8bBGyrMJZ79ZYB](https://www.figma.com/design/h7awAPuJ8bBGyrMJZ79ZYB)
- **Interactive Prototype Stylesheet:** [`terasbantu-mobile/src/styles/theme.css`](../terasbantu-mobile/src/styles/theme.css)

<p align="center">
  <img src="./assets/design-foundations.png" alt="TerasBantu Design System Foundations — Proposal Forest Green, IBM Plex Sans & UU PDP Guardrails" width="100%" />
</p>

<p align="center">
  <img src="./assets/role-screens-showcase.png" alt="TerasBantu Role Screens Showcase" width="100%" />
</p>

---

## 1. Design Philosophy & Reference Synthesis

TerasBantu's visual language combines **neighborhood warmth and institutional trust** with **strict senior-accessibility ergonomics**:

1. **Proposal Forest Green Identity (`#0B3D2C` – `#0F5C43` – `#1E7F61`):** Mirrors the Semifinal Proposal's forest-green visual identity, signaling calm local accountability rather than commercial gig-delivery urgency.
2. **Tactile Zero-Typing Category Tiles (Schedule Platform Reference Adaptation):** Adapts clean botanical headers, `28–30px` curved white content sheets, organic corner circles, and high-contrast rounded category cards into **4 Large Elder Errand Tiles** so older adults (`60+`) tap recognizable icons and colors without ever typing.
3. **Deterministic Privacy & Safety Signifiers:** Uses consistent semantic badges for **`FLAG_SECURE` screenshot blocking**, **PostgreSQL RLS blind queues (`0 PII`)**, **Pharmacy note/receipt locks**, and a **permanent top `112` medical emergency bar**.

---

## 2. Color Tokens

### Brand & Neutral Surfaces
| Token | Hex | Role |
| :--- | :---: | :--- |
| `--brand-dark` / `forest-900` | `#0B3D2C` / `#0E3B2E` | Deep botanical hero headers & splash backdrop |
| `--brand-primary` / `forest-700` | `#0F5C43` / `#18644E` | Primary `>= 56dp` CTAs, active navigation & verified badges |
| `--emerald-active` | `#1E7F61` | **Claimed (1 Sole Owner)** active dispatch card highlight |
| `--brand-soft` | `#E6F4EE` | Locality (`RT 07 · RW 04`) & verified status pills |
| `--bg-canvas` | `#F8F7F4` | Warm low-glare paper canvas for older eyes |
| `--bg-card` | `#FFFFFF` | Elevated cards & curved bottom sheets |
| `--ink-primary` | `#14221D` | AAA high-contrast primary text (`> 12:1` on white) |
| `--ink-secondary` | `#4B5E57` | AA/AAA supporting metadata & timestamps |

### Errand Category & Guardrail Accents
| Category / State | Primary Hex | Soft Tint | Purpose |
| :--- | :---: | :---: | :--- |
| **Daily Groceries (`groceries`)** | `#DF582B` | `#FDECE6` | Groceries tile & urgent `ASAP (15m)` window highlight |
| **Pharmacy Pickup (`pharmacy`)** | `#3258E8` | `#E9EEFD` | Pharmacy tile & UU PDP / RLS privacy lock indicators |
| **Documents & Bills (`small_errand`)** | `#D17300` | `#FEF0DC` | Printing/counter tile & 15-minute RT escalation actions |
| **Other Errands (`other`)** | `#0B706B` | `#E3F3F2` | Post/laundry/counter tile & delivered status |
| **Emergency `112` & Disputes** | `#B91C1C` | `#FDEAEA` | Permanent top `112` bar, overdue escalation borders & release alerts |

---

## 3. Typography (`IBM Plex Sans`)

Aligned with Section 7.1 of the Semifinal Proposal (`IBM Plex Sans`, SIL Open Font License 1.1), scaled for older residents and outdoor mobile readability:

| Role | Weight | Size / Line Height | Accessibility Rule |
| :--- | :--- | :--- | :--- |
| **Hero Greeting** | Bold (`700`) | `23–24px / 1.25` | High-contrast white on deep forest green |
| **Section Prompt** | Bold (`700`) | `18–20px / 1.3` | Short imperative phrasing (`<= 5` words) |
| **Elder Errand Tile Title** | Bold (`700`) | `16.5–17px / 1.25` | Paired with `24–28px` distinct vector glyph |
| **TTS Read-Back Transcript** | Medium (`500`) | `15.5–16px / 1.45` | Paired with automatic spoken Web Speech API playback |
| **Primary CTA Button** | Bold (`700`) | `16px / 1.3` | Minimum `54–56dp` touch height, full-width container |
| **Operational Body & Badges** | Regular–SemiBold | `12–14px / 1.4` | Used in Volunteer & RT Officer exception views |

---

## 4. UX & Privacy Guardrails Enforced in the UI

1. **Zero Typing for Seniors:** Residents complete submission in two taps (*Errand Tile* → *Time Window*) followed by spoken Text-to-Speech read-back.
2. **Assisted Mode as a First-Class Door:** Linked family caregivers and RT officers submit on behalf of offline older adults (`65.87%` of Indonesian seniors do not access the internet, BPS 2025) and notify them via familiar plain WhatsApp text or phone call.
3. **Blind-Until-Claimed Queue:** Unassigned RW volunteers never see resident names, street addresses, notes, or phone numbers.
4. **Pharmacy Guard (`UU No. 27/2022`):** Selecting **Pharmacy Pickup** automatically hides free-text notes on submission and disables receipt photo capture on delivery so sensitive medication details never touch storage.
5. **Hand-to-Hand Cash Cap (`Rp 200,000`):** Enforces direct doorstep handoff (never unattended cash) with recorded cash received and change returned.
6. **Permanent `112` Emergency Redirect:** Pinned across every role screen so urgent medical distress is never routed into a volunteer errand queue.
