<p align="left">
  <img src="public/favicon.svg" alt="MuraiCare logo" width="36" height="36" />
</p>

# MuraiCare — *Every turn matters.*

**MuraiCare** (originally scaffolded under the working title *ClinicFlow*) is a walk-in clinic queue management system built for the **JJCET 48-Hour Build Challenge (Option A)**. It connects a front-desk check-in workspace, isolated two-doctor consultation queues (`Doctor 1` and `Doctor 2`), and a number-only bilingual (`English` / `தமிழ்`) waiting-room display backed by Supabase PostgreSQL Row Level Security and constrained `SECURITY DEFINER` RPCs.

- **Live Production URL:** https://clinicflow-lejju.vercel.app/
- **Repository:** https://github.com/Lekshman11/clinic-queue-system
- **Status:** Feature-frozen and deployed on `main` (`v1.0-stable` preserved at `1068f27`; `v1.1-pre-cleanup` preserved at `ac11c5e`).

---

## 1. Selected Final Application Screenshots

| Landing Page (`/`) | Front Desk & Clinic Pulse (`/desk`) |
|---|---|
| ![Landing Page](docs/evidence/final/01_landing_page.png) | ![Desk Dashboard](docs/evidence/final/03_desk_dashboard.png) |

| Doctor Consultation & Timer (`/doctor`) | Bilingual Waiting-Room Display (`/display`) |
|---|---|
| ![Doctor Workspace](docs/evidence/final/07_doctor_serving_timer.png) | ![Tamil Waiting Room Display](docs/evidence/final/09_display_tamil_tv.png) |

Additional verified screenshots (login, Clinic Pulse detail, queue slip, expanded timeline, English TV view, and mobile layout) are stored in [`docs/evidence/final/`](docs/evidence/final/).

---

## 2. Core Features (Option A Requirements M1–M6)

- **Role-Based Staff Authentication (M1):** Email/password sign-in via Supabase Auth with database-backed `public.profiles` role resolution (`desk` → `/desk`, `doctor` → `/doctor`), session restoration across refresh, Access Denied screen for unprofiled users, and clean sign-out.
- **Walk-in Registration & Atomic Queue Numbers (M2):** Front-desk registration validates patient name (`1–80` chars), age (`0–120`), 10-digit mobile number (duplicates permitted for families), and active doctor. PostgreSQL issues a clinic-wide daily token starting at `1` each `Asia/Kolkata` (IST) morning with idempotent `request_id` retry protection.
- **Isolated Doctor Queues & FIFO Progression (M3):** Each doctor views only their own assigned queue, calls the oldest waiting patient deterministically (`call_next`), and completes the active consultation (`complete_visit`) before calling the next patient.
- **Live Waiting-Room Display (M4):** Unauthenticated `/display` screen polling every 2 seconds when visible, showing each doctor's current serving token and up to 3 upcoming tokens, with explicit `Live`, `Reconnecting` (stale-data banner), and `Offline` states.
- **Number-Only Public Privacy (M5):** Anonymous callers cannot query `public.visits`, `public.profiles`, `public.doctors`, or `private.daily_counters`. `/display` uses a dedicated non-persisted anonymous client calling only `public.get_public_queue()`.
- **Today's History & IST Timestamps (M6):** Front desk views all today's visits with search/doctor/status filters and `Registered`, `Called`, and `Completed` timestamps formatted in `Asia/Kolkata` (IST).

---

## 3. Competitive Enhancements

- **Clinic Pulse Operational Analytics (`/desk`):** Derives **Average Wait Time**, **Completion Rate**, **Longest Current Elapsed Wait**, **Hourly Patient Arrivals (IST)** (clinic-wide registrations grouped by IST hour), and **Doctor Workload** (separate per-doctor `Waiting`, `Serving`, and `Completed` counts) directly from authorized visits without extra API calls.
- **Expanded Patient Lifecycle Timeline (`/desk`):** Per-visit expandable 3-step timeline (`Registered` → `Called` → `Completed`) with IST timestamps.
- **Live Consultation Timer (`/doctor`):** 1-second wall-clock timer derived from the database `called_at` timestamp, staying accurate across tab switches and page refreshes.
- **Bilingual Public Display & Optional Voice Announcements (`/display`):** Instant `English | தமிழ்` switching persisted in `localStorage` without interrupting polling, plus opt-in `SpeechSynthesis` queue announcements (muted by default; speaks token number and doctor only, never patient PII).

---

## 4. System Architecture

```text
Browser SPA (React + TypeScript + Vite)
  ├── Public Routes (/ , /display)
  │     └── /display uses dedicated anonymous Supabase client (no persisted session)
  │         └── polls public.get_public_queue() every 2s -> doctor_label, current_token, next_tokens[]
  └── Staff Routes (/login, /desk, /doctor)
        └── Supabase Auth session + public.profiles role lookup
              ├── /desk   -> register_visit(p_request_id, ...) + today's visits (RLS)
              └── /doctor -> call_next() / complete_visit(p_visit_id) + own queue (RLS)
```

- **Database as Security Boundary:** Authorization, FIFO ordering, single-serving-per-doctor constraints, and daily IST token counters are enforced inside PostgreSQL (`supabase/migrations/`), never solely in React UI state.
- **Polling Over Realtime:** `/display` intentionally polls `get_public_queue()` every 2 seconds rather than subscribing to Realtime on `visits`, preventing any accidental PII broadcast.

---

## 5. Technology Stack

- **Frontend:** React 19, TypeScript (strict), Vite 8, Tailwind CSS v4, React Router 7, Lucide Icons, `@fontsource` (`Manrope`, `Inter`, `Space Grotesk`, `Noto Sans Tamil`)
- **Backend / Auth / Database:** Supabase Auth, Supabase PostgreSQL (RLS + `SECURITY DEFINER` RPCs)
- **Hosting / VCS:** Vercel (SPA rewrite via `vercel.json`), GitHub
- **Testing:** Vitest + Testing Library (unit), Playwright (E2E), Node.js (`tests/db-api-integration.mjs`)

---

## 6. Local Setup Instructions

1. **Install dependencies:**
   ```bash
   npm.cmd install
   ```
2. **Configure environment:**
   ```bash
   cp .env.example .env.local
   ```
   Populate `.env.local` with your Supabase project values (public client values only):
   ```env
   VITE_SUPABASE_URL=
   VITE_SUPABASE_PUBLISHABLE_KEY=
   ```
   > Never place `service_role`, secret keys, or database passwords in `.env.local` or any `VITE_` variable.
3. **Start the development server:**
   ```bash
   npm.cmd run dev
   ```
4. **Run static checks, unit tests, and production build:**
   ```bash
   npm.cmd run lint
   npm.cmd run typecheck
   npm.cmd test
   npm.cmd run build
   ```

---

## 7. Demo Accounts & Secure Credential Handoff

Synthetic staff accounts are provisioned administratively in Supabase Auth and mapped in `public.profiles` (public sign-up and self-service role switching are disabled):

- `desk1@example.com` (`desk`)
- `desk2@example.com` (`desk`)
- `doctor1@example.com` (`doctor`, `Doctor 1`)
- `doctor2@example.com` (`doctor`, `Doctor 2`)
- `unprofiled@example.com` (no profile — Access Denied verification)

Actual test passwords are stored only in gitignored `.env.test.local` and are never committed to the repository.

---

## 8. Testing and Validation

Each verification suite is reported separately (never combined into misleading totals):

- **Live Database Integration & RLS (`tests/db-api-integration.mjs`):** **20** executed live test groups passed (covering anonymous isolation, cross-role/cross-doctor denials, atomic token sequencing, concurrent `register_visit`, idempotency, FIFO `call_next`, `complete_visit`, and public snapshot privacy). **3** controlled SQL fixture scenarios (previous-day `request_id` reuse, IST midnight rollover, post-allocation rollback) remain **NOT TESTED** on the live database to preserve demo history.
- **Unit & Component Tests (`npm.cmd test` / Vitest):** **34** passed tests across 8 test files.
- **Latest Production E2E Regression (`PLAYWRIGHT_BASE_URL=https://clinicflow-lejju.vercel.app npx.cmd playwright test tests/e2e/auth.spec.ts tests/e2e/competitive-final.spec.ts`):** **9** passed tests (all 5 staff/unprofiled auth flows, role isolation, Clinic Pulse, consultation timer, bilingual display, `Test Sound` removal, mobile zero horizontal overflow).
- **Live IST Midnight Reset Observation:** On `02 December 2026` IST, `get_public_queue()` was observed empty at `09:50 IST` and the first registration received token `001`.

---

## 9. Security and Privacy

- Row Level Security is enabled on `public.doctors`, `public.profiles`, `public.visits`, and `private.daily_counters`.
- Anonymous users have zero `SELECT`, `INSERT`, `UPDATE`, or `DELETE` privileges on `public.visits`, `public.profiles`, or `private.daily_counters`.
- Public display exposes only `{ doctor_label, current_token, next_tokens }` via `public.get_public_queue()`.
- `service_role` keys and test credentials are never present in frontend code, Vite bundles (`dist/`), or Git history.

---

## 10. Current Project Structure

```text
clinic-queue-system/
├── .env.example                                  # Public Supabase env var template
├── .gitignore                                    # Ignores .env*.local, dist, node_modules, artifacts
├── AGENTS.md                                     # Architecture, security, and workflow contract
├── README.md                                     # Project overview and evaluation guide
├── index.html                                    # SPA entry HTML (MuraiCare title & favicon)
├── package.json / package-lock.json              # Dependencies and scripts
├── playwright.config.ts / vitest.config.ts       # Test runner configurations
├── vercel.json                                   # SPA rewrite fallback for direct deep links
├── public/
│   └── favicon.svg                               # MuraiCare brand mark
├── docs/
│   ├── ClinicFlow_Option_A_Master_Project_Plan.pdf
│   ├── AI_LOG.md                                 # Chronological AI implementation log
│   ├── AUTH.md                                   # Authentication & role-guard documentation
│   ├── DATABASE.md                               # Schema, RLS, RPCs, and provisioning guide
│   ├── DB_TEST_RESULTS.md                        # Live 20-group DB integration results
│   ├── DESIGN_SYSTEM.md                          # MuraiCare colors, typography, and layout tokens
│   ├── DESK.md                                   # Front-desk workspace & idempotency notes
│   ├── DISPLAY.md                                # Bilingual public display & speech notes
│   ├── DOCTOR.md                                 # Doctor workspace & FIFO consultation notes
│   ├── ENHANCEMENTS.md                           # Clinic Pulse, timer, and voice documentation
│   ├── PRODUCTION_TEST_RESULTS.md                # Live Vercel verification reports
│   └── evidence/
│       └── final/                                # 10 final MuraiCare production screenshots
├── src/
│   ├── App.tsx / main.tsx / index.css
│   ├── app/                                      # AppLayout, AppRouter, StaffLayout
│   ├── components/
│   │   ├── brand/                                # BrandLogo, BrandMark
│   │   └── ui/                                   # Badge, Button, Card, Input
│   ├── features/
│   │   ├── auth/                                 # AuthProvider, LoginPage, RouteGuards, tests
│   │   ├── desk/                                 # Registration, Clinic Pulse, Today table, tests
│   │   ├── display/                              # Public TV display, i18n, speech, tests
│   │   ├── doctor/                               # Current patient, timer, upcoming queue, tests
│   │   ├── landing/                              # Editorial public landing page
│   │   └── not-found/                            # 404 fallback view
│   ├── lib/                                      # supabase.ts, publicClient.ts, time.ts
│   ├── test/                                     # Vitest setup
│   └── types/                                    # Shared TypeScript queue/config types
├── supabase/
│   ├── migrations/                               # 0001 schema, 0002 RLS, 0003 RPC functions
│   ├── preflight/                                # Read-only DB inspection SQL
│   ├── seed/                                     # Idempotent Doctor 1 & Doctor 2 seed SQL
│   └── verification/                             # Postflight DB verification SQL
└── tests/
    ├── db-api-integration.mjs                    # Live Supabase API/RLS/concurrency test script
    └── e2e/                                      # Playwright E2E specs (auth, desk, doctor, display, prod)
```

---

## 11. Known Limitations

- **Voice Announcements:** English audible playback on `/display` was manually confirmed by the product owner on a laptop. Tamil audio requires a compatible browser or OS Tamil speech voice (`ta-IN` / `ta-*`); when unavailable, `/display` displays a translated notice and never reads Tamil text with an English voice. Audible Tamil speaker playback remains unverified.
- **Overnight Visits:** Unfinished `waiting` or `serving` visits from prior `Asia/Kolkata` days remain in historical storage untouched and do not carry over into today's active queue.
- **Controlled SQL Fixture Tests:** Three SQL edge-case scenarios (previous-day `request_id` reuse, IST midnight rollover, and post-allocation rollback) remain untested against the live database.
- **Clinic Pulse Granularity:** Hourly arrivals are clinic-wide by `Asia/Kolkata` hour with separate per-doctor daily workload totals; a per-doctor hourly breakdown is not implemented.
- **Scope Boundary:** QR self-check-in is outside the implemented Option A scope.
- **Demo Mode Only:** Intended for demonstration with fictional patient details only; not approved for real clinical patient records.

---

## 12. Technical Documentation Links

- [Master Project Plan (PDF)](docs/ClinicFlow_Option_A_Master_Project_Plan.pdf)
- [Engineering Contract (`AGENTS.md`)](AGENTS.md)
- [Database Architecture & Security (`docs/DATABASE.md`)](docs/DATABASE.md)
- [Live Database Test Results (`docs/DB_TEST_RESULTS.md`)](docs/DB_TEST_RESULTS.md)
- [Authentication & Role Routing (`docs/AUTH.md`)](docs/AUTH.md)
- [Front Desk Workspace (`docs/DESK.md`)](docs/DESK.md)
- [Doctor Workspace (`docs/DOCTOR.md`)](docs/DOCTOR.md)
- [Public Waiting-Room Display (`docs/DISPLAY.md`)](docs/DISPLAY.md)
- [MuraiCare Design System (`docs/DESIGN_SYSTEM.md`)](docs/DESIGN_SYSTEM.md)
- [Competitive Enhancements (`docs/ENHANCEMENTS.md`)](docs/ENHANCEMENTS.md)
- [Production Verification Results (`docs/PRODUCTION_TEST_RESULTS.md`)](docs/PRODUCTION_TEST_RESULTS.md)
- [AI Usage & Development Log (`docs/AI_LOG.md`)](docs/AI_LOG.md)
