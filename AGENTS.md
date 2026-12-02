# AGENTS.md — MuraiCare (formerly ClinicFlow, Option A)

Standing implementation contract for AI coding agents and developers working on **MuraiCare** (*Every turn matters.*, formerly ClinicFlow — JJCET 48-Hour Build Challenge, Option A).

Read `docs/ClinicFlow_Option_A_Master_Project_Plan.pdf` and inspect the repository before making changes.

---

## 1. Locked Technology Stack

- **Frontend:** React, TypeScript (strict), Vite, Tailwind CSS, React Router
- **Backend / Auth / Database:** Supabase Auth, Supabase PostgreSQL (RLS + constrained `SECURITY DEFINER` RPCs)
- **Hosting / VCS:** Vercel (SPA rewrite), GitHub
- **Testing:** Vitest (unit), Playwright (E2E & concurrency)

Do not introduce alternative frameworks, ORMs, custom backend servers, or unapproved libraries.

---

## 2. Option A Requirements (M1–M6)

One clinic, two pre-provisioned doctors (`Doctor 1`, `Doctor 2`), two pre-provisioned desk accounts, and one public number-only waiting-room display:

- **M1. Two roles:** Email/password sign-in; `desk` lands at `/desk`, `doctor` lands at `/doctor`; logout clears private state; unauthorized routes are blocked in UI and forbidden calls are denied in PostgreSQL.
- **M2. Register and issue number:** Desk validates name (trimmed 1–80 chars), age (integer 0–120), mobile (10-digit synthetic number; duplicates allowed for families), and active doctor at both UI and DB. Server issues a clinic-wide daily token atomically.
- **M3. Doctor calls / finishes:** Doctor sees only their own assigned today queue. `call_next` selects the oldest waiting token (deterministic FIFO); `complete_visit` targets the active `serving` visit. Cross-doctor reads and mutations are refused by PostgreSQL.
- **M4. Public live display:** `/display` requires no sign-in, shows two doctor panels (current token + up to 3 next waiting tokens), updates automatically via 2-second polling when visible, and displays an explicit stale banner on connection failure.
- **M5. Public privacy:** Anonymous callers cannot read patient names, mobile numbers, ages, or staff rows via REST, RPC, GraphQL, or Realtime. Public RPC returns only doctor label, nullable current token, and next token array.
- **M6. Today's list and times:** Desk sees all today's visits with registration/called/done timestamps in `Asia/Kolkata` (IST), state, doctor, and token. Doctor sees only their own today visits.

---

## 3. Architecture & Folder Structure

- **Static SPA:** Vercel serves the Vite bundle; `vercel.json` rewrites all routes to `/index.html`.
- **Database as security boundary:** Never rely on frontend route guards or UI button disabling for authorization or concurrency safety.
- **Polling over Realtime:** `/display` uses a dedicated anonymous Supabase client (no persisted staff session) polling every 2 seconds after the previous request settles. Never stream raw `visits` rows over Realtime.
- **Feature-based layout:**
  - `src/app/` — router, layout, auth guards
  - `src/components/ui/` — shared clinical UI primitives
  - `src/features/` — `landing/`, `auth/`, `desk/`, `doctor/`, `display/`, `not-found/`
  - `src/lib/` — `supabase.ts`, `publicClient.ts`, `time.ts`
  - `src/types/` — shared TypeScript types
  - `supabase/migrations/` — versioned SQL schema, RLS, grants, RPCs
  - `tests/` — integration, concurrency, and Playwright E2E tests

---

## 4. Security Constraints (Non-Negotiable)

- **Never hardcode credentials** or commit `.env`, `.env.local`, passwords, JWTs, or secret keys.
- **Frontend keys:** Only `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` are allowed in frontend config. Never use `service_role` or secret keys in the browser or frontend tests that simulate denials.
- **RLS & Grants:** Enable RLS on all tables (`profiles`, `doctors`, `daily_counters`, `visits`). Revoke default table grants from `PUBLIC`, `anon`, and `authenticated`. Grant `authenticated` `SELECT` only on `profiles`, `doctors`, and `visits` as scoped by RLS. Deny all direct `INSERT`, `UPDATE`, `DELETE`, and all `daily_counters` access.
- **`SECURITY DEFINER` RPCs:** All writes and the public queue projection run through narrowly scoped `SECURITY DEFINER` functions with:
  - `SET search_path = ''` (empty string) and schema-qualified object names
  - Fixed return types and no dynamic SQL
  - Explicit `auth.uid()` and trusted `profiles` role/doctor checks inside the function
  - `REVOKE ALL ON FUNCTION ... FROM PUBLIC, anon, authenticated;` followed by minimal explicit `GRANT EXECUTE`
- **No self-signup:** Disable public signup; accounts are provisioned via Supabase dashboard with manual `profiles` mapping. No user-editable role metadata.
- **Synthetic data only:** Never use real patient names, phone numbers, or clinical records in code, tests, screenshots, or logs.

---

## 5. `Asia/Kolkata` Queue Date Boundary

- `service_date` is always derived in PostgreSQL: `(now() AT TIME ZONE 'Asia/Kolkata')::date`.
- Never trust browser-supplied dates, timestamps, token numbers, actor IDs, or statuses.
- UI must format `timestamptz` values explicitly in `Asia/Kolkata` (IST).
- At midnight IST, previous-day rows remain in historical storage (no automatic completion or deletion) and are excluded from today's active queue.

---

## 6. Queue Concurrency Requirements

- **Never** use `SELECT MAX(token_no) + 1`, browser counters, or separate HTTP calls to increment and insert.
- **`register_visit(name, age, mobile, doctor_id, request_id)`:**
  1. Verify `auth.uid()` has `desk` role and target doctor is active.
  2. Lock the requesting desk's `profiles` row `FOR UPDATE`.
  3. Check existing `(registered_by, request_id)` for idempotent retry (return existing visit if payload matches; reject if payload mismatches).
  4. Atomically upsert `daily_counters` for today's IST `service_date` (`INSERT ... ON CONFLICT (service_date) DO UPDATE SET last_no = daily_counters.last_no + 1 RETURNING last_no`).
  5. Insert into `visits` within the same transaction; failed insert rolls back the counter.
- **`call_next()`:**
  1. Derive `doctor_id` from trusted `profiles` (never accept `doctor_id` from client).
  2. Lock the doctor's row in `doctors` `FOR UPDATE`.
  3. Reject if already serving today.
  4. Select earliest `waiting` visit for `(doctor_id, today)` `ORDER BY token_no ASC LIMIT 1 FOR UPDATE` (no `SKIP LOCKED`; deterministic FIFO).
  5. Update to `serving` with `called_at = now()`.
- **`complete_visit(visit_id)`:**
  1. Same doctor lock and role check; update only matching `visit_id` belonging to caller's `doctor_id`, today's `service_date`, and `status = 'serving'`.
  2. Allow idempotent retry if already `done` for that same own visit; refuse stale or foreign visits.
- **Schema guard:** Maintain partial unique index `visits(doctor_id, service_date) WHERE status = 'serving'` and unique index `visits(service_date, token_no)`.

---

## 7. Coding & Design Standards

- Strict TypeScript (`strict: true`, `noUnusedLocals`, `noUnusedParameters`, `@typescript-eslint/no-explicit-any: error`).
- Keep modules small, readable, and explainable under live assessment.
- Calm clinical UI: white/slate backgrounds, teal primary accents, amber waiting/stale, green completed. Never rely on color alone.
- Minimum `44px` touch targets, visible focus rings, high contrast, mobile-first responsive layouts, and no fake metrics or decorative medical imagery.
- Use generic safe error messages in UI; never log passwords, tokens, or patient fields.

---

## 8. Testing Requirements

- **Vitest:** Input validation, IST date/time formatting, queue display mapping, and empty/stale states.
- **Direct DB/API integration tests:** Use real user JWTs and publishable key (never `service_role` to simulate denials).
- **Playwright:** Independent browser contexts for desk, doctor, and anonymous `/display` using ignored local env vars.
- **Official 10-case test sheet (T01–T10):** Priority on T03 (concurrent two-desk registration), T06 (public display live polling), T07 (anonymous raw API/GraphQL/RPC denial), and T08 (cross-doctor isolation). Never claim a test passed without executing it and recording actual observed output.

---

## 9. Phase-by-Phase Workflow & Scope Guardrails

- Work one phase/milestone at a time. Before editing, state files, approach, and assumptions; after editing, run `npm.cmd run lint`, `npm.cmd run typecheck`, and `npm.cmd run build`, report actual results, and stop for review.
- Never commit, push, reset remote DB, or deploy without explicit user approval.
- Record actual prompts, decisions, and outputs in `docs/AI_LOG.md`.
- **Explicitly out of scope (do not build):** Option B or Option C features, EHR/medical records, diagnosis, pharmacy, billing, insurance, appointments, QR self-check-in, real patient data, SMS notifications, admin dashboard, multi-clinic tenancy, queue transfers, skip/cancel, or manual priority.

