# ClinicFlow — AI Usage Log

This file records actual tools, prompts, decisions, and actions taken during development.

---

## Tools Used

- **IDE / Agent:** Google Antigravity
- **Runtime / Package Manager:** Node.js `v22.19.0`, npm `10.9.3` (`npm.cmd`)
- **Version Control:** Git `2.50.1.windows.1`

---

## Phase 1 — Project Foundation (01 Dec 2026)

### Prompts & Instructions Given
1. **Plan & Inspect:** Read `docs/ClinicFlow_Option_A_Master_Project_Plan.pdf` completely, inspect the existing repository and environment, and present an implementation plan for Phase 1 only before making edits.
2. **Execute Phase 1:** Approve the implementation plan with requirements for strict TypeScript, clinical design foundation (white/slate/teal), security rules, `AGENTS.md`, `README.md`, `docs/AI_LOG.md`, and local validation (`lint`, `typecheck`, `build`, local dev server check).

### Decisions & Actions Recorded
- **Repository Root:** Confirmed `clinic-queue-system/` is the Git repository root (`main` branch, remote `origin` pointing to `Lekshman11/clinic-queue-system.git`) containing `docs/ClinicFlow_Option_A_Master_Project_Plan.pdf`.
- **Vite Scaffold & Dependencies:** Scaffolded `react-ts` via `create-vite@9.4.0` in a temporary directory and moved files into `clinic-queue-system/` to preserve `.git/` and `docs/`. Installed `react-router-dom`, `@supabase/supabase-js`, `tailwindcss`, `@tailwindcss/vite`, and ESLint packages.
- **Dependency Resolution Fix:** The initial `create-vite` template pinned `typescript@~7.0.2`, which conflicted with `typescript-eslint@8.74.0` (`peer typescript >=4.8.4 <6.1.0`). Updated `typescript` to `^5.9.3` in `package.json` so ESLint and strict TypeScript type-checking resolve cleanly without `--legacy-peer-deps`.
- **Security & Configuration:** Created `.env.example` with empty `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` placeholders, updated `.gitignore` to exclude `.env` and `.env.*` while keeping `!.env.example` trackable, configured `vercel.json` for SPA route fallback, and created `src/lib/supabase.ts` without hardcoded credentials.
- **UI Shell:** Built a calm clinical landing page (`/`) and placeholder shells for `/login`, `/desk`, `/doctor`, `/display`, and `*` (404) using reusable UI components (`Button`, `Card`, `Badge`, `Input`). No database tables, auth flows, or business logic were added.


---

## Phase 1 Final Verification (01 Dec 2026, ~19:35 IST)

### Verification Checks Executed
1. **Environment variables:** Confirmed both `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` are present and non-empty in `.env.local` (values not printed).
2. **Supabase client & Auth connectivity:** Initialized `@supabase/supabase-js` with `.env.local` values (`getSession()` succeeded with `hasSession: false`) and ran a non-mutating `GET /auth/v1/health` request (`HTTP 200`, keys: `version,name,description`).
3. **Git exclusion & secret scan:** `git check-ignore -v` confirmed `.env`, `.env.local`, `.env.development.local`, and `.env.production` are ignored, while `.env.example` is trackable. Source scan across `src/`, `index.html`, `vercel.json`, `README.md`, `AGENTS.md`, and `docs/AI_LOG.md` found zero hardcoded credentials.
4. **Lint, typecheck, build, dependencies:** `npm.cmd run lint`, `npm.cmd run typecheck`, `npm.cmd run build` (77 modules transformed; `dist/index.html` 0.48 kB, CSS 19.87 kB, JS 489.90 kB), and `npm.cmd ls --depth=0` all passed with exit code 0.
5. **Local dev server & browser inspection:** `http://localhost:5173/` was already running (PID 7088) and returned `HTTP 200` on `/`, `/login`, `/desk`, `/doctor`, `/display`, and `/unknown-route` via `curl.exe`. Interactive Chrome DevTools browser inspection (console errors, visual desktop/mobile responsiveness, keyboard navigation, and client-side refresh rendering) could not be run because Chrome remote debugging (`DevToolsActivePort`) was unavailable.

---

## Phase 2 — Database Architecture & Security (01 Dec 2026, ~20:39 IST)

### Decisions & Actions Recorded
- **Migrations Created:**
  - `supabase/migrations/202612010001_initial_schema.sql`: `private` schema, `public.doctors`, `public.profiles`, `private.daily_counters`, `public.visits`, lifecycle/domain/uniqueness constraints, partial unique index for one serving patient per doctor/day, and immediate RLS + `REVOKE ALL` in the same transaction.
  - `supabase/migrations/202612010002_rls_and_privileges.sql`: minimal `SELECT` grants for `authenticated`, self-only `profiles` policy, and non-recursive `doctors` / `visits` policies scoped to today's `Asia/Kolkata` date.
  - `supabase/migrations/202612010003_queue_functions_and_public_snapshot.sql`: hardened `SECURITY DEFINER` implementations in `private.*` (`SET search_path = ''`, `clock_timestamp()` after locks, normalized input validation, idempotent `request_id` handling, deterministic FIFO `call_next`, exact-ID `complete_visit`, safe `get_public_queue`), exposed via thin `public.*` `SECURITY INVOKER` wrappers with explicit `REVOKE ALL` and minimal `GRANT EXECUTE`.
- **Preflight, Seed, Tests & Docs:** Created `supabase/preflight/01_inspect_existing_db.sql`, idempotent `supabase/seed/01_doctors.sql`, executable API/RLS/concurrency test script `tests/db-api-integration.mjs`, and `docs/DATABASE.md`.
- **Execution Status:** Migrations have not been executed against the live Supabase project yet; integration tests are prepared and pending migration + synthetic account provisioning.

### Phase 2 Audit Corrections (01 Dec 2026, ~20:52 IST)
- **Schema (`0001`):** Removed redundant `ix_visits_service_date_token` index (already covered by `UNIQUE (service_date, token_no)`); updated `btrim(..., E' \t\r\n\f\v')` to reject tabs/newlines/CRs.
- **RLS (`0002`):** Added `doctors.active = true` check for doctor visit reads and switched `visits` read date filter to statement-level `(SELECT (now() AT TIME ZONE 'Asia/Kolkata')::date)`.
- **RPCs (`0003`):** Added `FOR SHARE` lock on `public.doctors` during `register_visit` active-doctor check, `FOR UPDATE` lock on `public.profiles` in `call_next`/`complete_visit`, whitespace-only (`\t\n\r\f\v`) normalization, and documented the midnight lock-wait cutoff policy.
- **Preflight, Postflight & Tests:** Extended `supabase/preflight/01_inspect_existing_db.sql`, created `supabase/verification/01_verify_database.sql`, expanded `tests/db-api-integration.mjs` (16 scenarios with role/error-code assertions and starting-queue precondition check), and documented controlled SQL fixtures + safe synthetic cleanup in `docs/DATABASE.md`.

### Postflight Verification SQL Fix (01 Dec 2026, ~21:39 IST)
- **Live Migration Status:** Migrations `0001`, `0002`, `0003`, and `seed/01_doctors.sql` were executed in Supabase.
- **Verification Error Observed:** Running `supabase/verification/01_verify_database.sql` failed in Section 6 with `ERROR 42601: invalid type name "p_visit_id uuid"` because `pg_get_function_identity_arguments(p.oid)` includes parameter names and cannot be passed as a text signature to `has_function_privilege()`.
- **Fix Applied:** Section 6 of `supabase/verification/01_verify_database.sql` now passes `tp.oid` to both `has_function_privilege()` calls while retaining `tp.sig` for display. Re-execution of the corrected verification script in Supabase is pending user confirmation.

### Phase 2 Live Database Integration Testing (01 Dec 2026, ~21:56 IST)
- **Environment Check:** Verified `.env.local` and `.env.test.local` are ignored by `.gitignore` and all 12 required variables are present (no values printed).
- **Live Integration Run:** Executed `node --env-file=.env.local --env-file=.env.test.local tests/db-api-integration.mjs` using the publishable key and 5 synthetic user sessions (`desk1`, `desk2`, `doctor1`, `doctor2`, `unprofiled`). Exited `0` with `ALL DB & API INTEGRATION CHECKS PASSED` (22 `visits` rows created across both doctors, tokens `1..22`).
- **Results Logged:** Created `docs/DB_TEST_RESULTS.md` and updated `docs/DATABASE.md` distinguishing live-executed tests from controlled-SQL-fixture tests (`NOT TESTED`).

---

## Phase 2 Checkpoint & Phase 3 Authentication (01 Dec 2026, ~22:08 IST)

### Phase 2 Checkpoint
- Recorded postflight verification `tp.oid` fix in `supabase/verification/01_verify_database.sql` and confirmed manual Supabase verification + 5 synthetic account mappings (`desk1@example.com`, `desk2@example.com`, `doctor1@example.com`, `doctor2@example.com`, `unprofiled@example.com`).
- Committed Phase 2 (`2d52909`: `feat(db): implement secure clinic queue database and integration tests`) and pushed to `origin/main`.

### Phase 3 Implementation & Test Results
- **Authentication & Guards:** Implemented `AuthProvider`, `useAuth`, `RequireRole`, `PublicOnlyLoginRoute`, `AuthStateViews`, `StaffLayout`, `LoginPage`, `DeskDashboardShell`, and `DoctorDashboardShell`. Deferred profile resolution outside `onAuthStateChange` with a monotonic `requestSeqRef` to prevent lock re-entrancy and stale responses.
- **Vitest Component Tests (`src/features/auth/__tests__/RouteGuards.test.tsx`):** **9/9 passed** (loading state, unauthenticated redirect, Access Denied for unprofiled/inactive doctor, error retry, cross-role redirects, already-authenticated `/login` redirect, show/hide password toggle, generic error display).
- **Playwright E2E Tests (`tests/e2e/auth.spec.ts`):** **8/8 passed** in headless Chromium against `http://localhost:5173` and live Supabase Auth (`desk1`, `desk2`, `doctor1`, `doctor2`, `unprofiled`, invalid password, unauthenticated `/desk` & `/doctor` redirects, refresh persistence, cross-role redirects, sign-out, `/display` without auth, desktop & 390px mobile overflow check, zero console/page errors).
- **Documentation:** Created `docs/AUTH.md` and updated `README.md`.

---

## Phase 3 Checkpoint & Phase 4 Front-Desk Dashboard (01 Dec 2026, ~22:24 IST)

### Phase 3 Checkpoint
- Committed Phase 3 (`4a81872`: `feat(auth): implement staff authentication and protected role routes`) and pushed to `origin/main`.
- Verified Vercel deployment (`https://clinicflow-lejju.vercel.app/` and `/login` both returned `HTTP 200`).

### Phase 4 Implementation & Test Results
- **Front-Desk Workspace:** Implemented `src/lib/time.ts` (IST date/time & padded token formatting), `deskTypes.ts`, `deskValidation.ts` (name/age-0/mobile/doctor validation, stats, filtering), `deskApi.ts` (paginated `public.visits` reads, `public.doctors` read, `register_visit` RPC with error classification), `useDeskDashboard.ts` (5-second polling, overlap guard, focus/visibility refresh, stale warning, de-auth cleanup), `DashboardStats.tsx`, `PatientRegistrationForm.tsx` (UUID `request_id`, uncertain-outcome retry preserving same `request_id` & payload), `QueueTokenConfirmation.tsx` (with print-only CSS ticket), `PatientTimeline.tsx`, `TodayPatientsTable.tsx` (desktop table + mobile cards, search/doctor/status filters), and `DeskDashboardPage.tsx`.
- **Vitest (`npm.cmd test`):** **15/15 passed** across 3 test files (`RouteGuards.test.tsx` 9, `deskValidation.test.ts` 5, `PatientRegistrationForm.test.tsx` 1).
- **Playwright (`npm.cmd run test:e2e`):** **10/10 passed** across `auth.spec.ts` (8) and `desk.spec.ts` (2), creating **1** synthetic patient visit (`Synthetic Desk E2E ...`) via `register_visit` and verifying token confirmation, today's history, filters, mobile layout (`390x844`), and doctor access denial to `/desk`.

---

## Phase 4 Checkpoint, Phase 5 Doctor Dashboard & Phase 6 Public Display (01 Dec 2026, ~22:41 IST)

### Phase 4 Checkpoint
- Created `docs/DESK.md`, committed Phase 4 (`eb4f0c7`: `feat(desk): implement patient registration and daily patient history`), pushed to `origin/main`, and verified Vercel deployment (`/` and `/desk` -> `HTTP 200`).

### Phase 5 — Doctor Dashboard
- Implemented `doctorTypes.ts`, `doctorLogic.ts`, `doctorApi.ts`, `useDoctorDashboard.ts` (4-second polling, focus/visibility refresh, overlap & stale guards, uncertain-outcome reconciliation), `DoctorStats.tsx`, `CurrentPatientCard.tsx`, `UpcomingPatientsQueue.tsx`, `DoctorPatientHistory.tsx`, `DoctorDashboardPage.tsx`, and `docs/DOCTOR.md`.
- Validated with Vitest (`doctorLogic.test.ts`: 4/4 passed) and Playwright (`tests/e2e/doctor.spec.ts`: 2/2 passed; created 3 synthetic visits via desk for Doctor 1 & Doctor 2 isolation and FIFO `Call Next` / `Done` verification).

### Phase 6 — Public Waiting-Room Display
- Implemented dedicated anonymous client `src/lib/publicClient.ts` (`persistSession: false`, `autoRefreshToken: false`), `displayTypes.ts`, `displayApi.ts` (`get_public_queue` RPC + strict field sanitization), `usePublicQueue.ts` (non-overlapping 2-second polling, stale/reconnecting recovery), `DisplayPage.tsx` (dark slate/teal TV & mobile UI, Fullscreen toggle), and `docs/DISPLAY.md`.
- Validated with Vitest (`DisplayPage.test.tsx`: 3/3 passed; total **22/22** Vitest tests passed) and Playwright (`tests/e2e/display.spec.ts`: 1/1 passed, creating 1 synthetic visit; observed automatic display update latencies: `2234 ms` on `Call Next`, `2205 ms` on `Done`; verified zero private table requests and zero PII in DOM; captured 6 screenshots in `docs/evidence/`).
- Updated `tests/e2e/auth.spec.ts` heading assertion to `'ClinicFlow Waiting Room'` and re-ran non-mutating auth regression suite.

---

## Core Product Checkpoint, Production Smoke Testing, UI Refinements & Bilingual Display (01 Dec 2026, ~22:55 IST)

- **Core Product Checkpoint:** Committed Phases 5–6 (`1ad21dc`: `feat(queue): implement doctor workspace and live public waiting-room display`), pushed to `origin/main`, and verified Vercel routes (`/`, `/login`, `/desk`, `/doctor`, `/display` -> `HTTP 200`).
- **Production Smoke Verification (`https://clinicflow-lejju.vercel.app/`):** Executed `tests/e2e/production.spec.ts` (**2/2 passed** in 22.6s) across separate `anon`, `desk1`, and `doctor1` contexts; created **1** synthetic visit (`Synthetic Prod E2E ...`), verified session restoration on refresh, role isolation, zero console errors, mobile layout, and observed public display update latencies of `1377 ms` (`Call Next`) and `2203 ms` (`Done`). Logged in `docs/PRODUCTION_TEST_RESULTS.md`.
- **UI Refinements & Bilingual Display (`English | தமிழ்`):** Refined Landing, Login, Front-Desk table spacing/placeholders, Doctor terminology/primary button emphasis, and added lightweight typed English/Tamil translations (`displayTranslations.ts`), Tamil font stack, `lang` attribute switching, `localStorage` persistence, and `prefers-reduced-motion` token-change highlight on `/display`.
- **Validation & Screenshots:** **22/22** Vitest tests passed, `auth.spec.ts` (**8/8**), `bilingual-and-screenshots.spec.ts` (**2/2**), and captured 8 updated screenshots in `docs/evidence/` (creating 1 synthetic visit `Synthetic UI Verify ...` during the `04_token_confirmation.png` capture).

### Final UI Checkpoint & Post-Deploy Production Verification (01 Dec 2026, ~23:03 IST)
- Committed final UI & bilingual display (`3be2f4f`: `feat(ui): finalize ClinicFlow interface and bilingual waiting-room display`) and pushed to `origin/main`.
- Ran non-mutating Playwright verification against `https://clinicflow-lejju.vercel.app/` (`auth.spec.ts` 8/8 + `bilingual-and-screenshots.spec.ts` bilingual test 1/1 = **9/9 passed** in 26.6s, zero new synthetic records created).
- Feature development frozen.

---

## MuraiCare Rebranding & UI/UX Redesign (`redesign/muraicare` — 02 Dec 2026, ~10:00 IST)

### Preparation & Baseline
- Tagged verified baseline `1068f27c36dd6678ff4be915633f2d881d8373c9` as `v1.0-stable` and branched `redesign/muraicare`.
- Confirmed today's IST (`02 Dec 2026`) production public queue is cleanly empty via non-mutating `get_public_queue()`.

### Redesign & Validation
- **Brand & Tokens:** Created `BrandMark`, `BrandLogo`, `public/favicon.svg`, and semantic tokens (`#173D36` forest, `#F5F2EB` ivory, `#DCE7D7` sage, `#D0E787` lime, `#182320` charcoal, `#C77C59` terracotta) with locally bundled `@fontsource` fonts (`Manrope`, `Inter`, `Space Grotesk`, `Noto Sans Tamil`) and `lucide-react` icons.
- **Screens Redesigned:** Editorial `LandingPage`, split-screen `LoginPage`, forest-green sidebar `StaffLayout`, `AuthStateViews`, `NotFoundPage`, Front-Desk Command Center (including clinic-slip `QueueTokenConfirmation` and 3-step `PatientTimeline`), Doctor Consultation Workspace (`CurrentPatientCard`, `UpcomingPatientsQueue`, `DoctorPatientHistory`), and deep-forest/lime bilingual `DisplayPage`.
- **Validation:** `lint`, `typecheck`, `Vitest` (**22/22 passed**), `vite build`, `auth.spec.ts` (**8/8 passed**), and `redesign-verify.spec.ts` (**1/1 passed** across `1440x900`, `1280x800`, `768x1024`, `390x844`, `360x800`, `1920x1080`, zero console errors, capturing 12 screenshots in `docs/evidence/redesign/` and creating **1** synthetic visit `Synthetic MuraiCare ...` which was called and completed).
- **Documentation:** Created `docs/DESIGN_SYSTEM.md` and updated `README.md`.
- **Daily Reset Observation (02 Dec 2026):** During morning verification on `02 Dec 2026` IST, the first synthetic registration (`Synthetic MuraiCare ...`) received token `001` (matching `get_public_queue()` returning empty queues at `09:50 IST`). This confirms the `Asia/Kolkata` daily counter reset in live operation; it does not replace controlled midnight concurrency or historical-idempotency SQL fixture tests.

### Competitive Enhancements & Final Polish (`redesign/muraicare` — 02 Dec 2026, ~10:15 IST)
- **Local Checkpoint:** Committed MuraiCare redesign (`af6ce8a`: `feat(brand): rebrand ClinicFlow as MuraiCare with custom responsive design system`) on `redesign/muraicare` (preserving `v1.0-stable` and `main`).
- **Clinic Pulse (`/desk`):** Implemented `clinicPulseAnalytics.ts` and `ClinicPulseSection.tsx` (Average Wait Time, Completion Rate, Longest Current Elapsed Wait, Hourly IST Arrivals bar chart + accessible table, Doctor Workload stacked bars) from existing authorized visits.
- **Consultation Timer (`/doctor`):** Implemented `consultationTimer.ts` and integrated live 1-second wall-clock `MM:SS` / `HH:MM:SS` timer in `CurrentPatientCard.tsx`, tightened vertical spacing so `Done` stays above the fold at `1280x800`.
- **Voice Announcements & TV Polish (`/display`):** Implemented `speechAnnouncements.ts` (serialized Web Speech API queue, `en-IN`/`ta-IN` voice selection, baseline/duplicate/stale suppression, missing Tamil voice notice, mute cancellation), added independent IST clock/date, widened TV layout (`max-w-[1680px]`), and verified active-language button contrast.
- **Visual Refinements:** Stacked `QueueTokenConfirmation` buttons cleanly, added tablet horizontal-scroll hint on `TodayPatientsTable`, added queue-flow illustration to `LoginPage` brand panel, and updated `LandingPage` capabilities.
- **Validation:** `lint`, `typecheck`, **34/34** Vitest tests, `vite build`, `auth.spec.ts` (**8/8**), and `competitive-final.spec.ts` (**1/1**, creating **1** synthetic visit `Synthetic Final Demo ...`, called and completed cleanly, capturing 10 screenshots in `docs/evidence/final/`). Created `docs/ENHANCEMENTS.md` and updated feature docs.

### Phase 10 — Final Audit, Production Release & Feature Freeze (`01f4fd2547cf0f25d0d673621273ed562ec1a5fa`)
- **Final Corrections:** Fixed `computeLongestCurrentWait` (`nowMs < regMs` clamping to `0`s) with a new unit test (`34/34` Vitest passing), made the horizontal-scroll hint in `TodayPatientsTable.tsx` visible on desktop/tablet (`md:block`) with `tabIndex={0}`, sharpened active vs. inactive `English | தமிழ்` button contrast, and standardized `Sound: On` / `Sound: Muted` labels.
- **Release & Live Verification:** Committed on `redesign/muraicare` (`0e86a5f`), merged to `main` (`01f4fd2547cf0f25d0d673621273ed562ec1a5fa`) while preserving `v1.0-stable` (`1068f27`), pushed to `origin/main`, and verified `https://clinicflow-lejju.vercel.app/` (`HTTP 200`, title `MuraiCare — Every turn matters.`) with **9/9** Playwright E2E tests passing in `26.7s`.
- **Known Limitations:** Audible OS speaker playback of `SpeechSynthesis` was verified via mocked unit tests and headless Playwright toggle/fallback assertions only (actual speaker output is **NOT TESTED** in headless Chromium).

### Phase 11 — Final Production Experience Cleanup (`b52dac00e3fea508194502822d359590e3f1c4c0`)
- **Copy & UX Cleanup:** Removed all visible competition (`JJCET`, `48-Hour Build Challenge`, `Option A`), synthetic/test-account, and engineering jargon (`Database RLS Enforced`, `atomically`, `authoritative database`) across `AppLayout.tsx`, `StaffLayout.tsx`, `LandingPage.tsx`, `LoginPage.tsx`, `PatientRegistrationForm.tsx`, `ClinicPulseSection.tsx`, and `doctorApi.ts`, while retaining discreet demo privacy notices (`"Demo mode · Please do not enter real patient information."` and `"Demo mode. Use fictional patient details only."`).
- **Display & Tamil Audio Refinement:** Removed `Test Sound` (`handleTestSound`, `testSound` translations, and button) from `/display`. Diagnosed Tamil audio failure as missing default OS/browser `ta-IN` speech voices combined with unnormalized `ta_IN`/gesture voice refresh; added `normalizeLangTag`, `onvoiceschanged` + click-time `getVoices()` refresh, `utterance.onerror` fallback notice, and Tamil digit-by-digit speech formatting (`வரிசை எண் பூஜ்ஜியம் பூஜ்ஜியம் ஏழு...`) without fabricating external audio assets.
- **Validation & Release:** Pre-cleanup tag `v1.1-pre-cleanup` created at `ac11c5e`; `lint`, `typecheck`, `34/34` Vitest, `vite build`, `dist/` credential scan, and **9/9** Playwright E2E tests passed locally (`29.5s`) and live against `https://clinicflow-lejju.vercel.app/` (`23.9s`, `HTTP 200`), capturing refreshed screenshots in `docs/evidence/final/`. Owner confirmed English audible playback on laptop; Tamil audible playback depends on OS/browser Tamil voice availability and is **NOT TESTED** as audible speaker output in automated runs.
