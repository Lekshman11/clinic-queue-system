# MuraiCare (formerly ClinicFlow) — Clinic Queue Management (Option A)

**MuraiCare** (*Every turn matters.*) is a walk-in clinic queue management system built for the **JJCET 48-Hour Build Challenge (Option A)** for one clinic with two doctors (`Doctor 1` and `Doctor 2`), a secure front-desk workflow, an isolated doctor queue, and a number-only bilingual public waiting-room display.

*(Historical note: Initially built and deployed at `v1.0-stable` as **ClinicFlow**, then rebranded to **MuraiCare** on branch `redesign/muraicare` while preserving all database contracts, RLS policies, RPCs, and test history.)*

> **Current Status: MuraiCare Production Cleanup & Release Complete (`b52dac0`)**
>
> All six mandatory Option A features, the MuraiCare rebrand/design system, competitive enhancements (**Clinic Pulse**, **Live Consultation Timer**, **English/Tamil Voice Announcements**), and final production copy/audio cleanup are merged to `main` (`b52dac00e3fea508194502822d359590e3f1c4c0`) and live at `https://clinicflow-lejju.vercel.app/`. Stable fallback tag `v1.0-stable` (`1068f27`) and pre-cleanup tag `v1.1-pre-cleanup` (`ac11c5e`) are preserved. Verified with `34/34` Vitest unit tests and `9/9` Playwright E2E tests against live production (`lint`, `typecheck`, `build` clean).

---

## Locked Technology Stack

- **Frontend:** React, TypeScript, Vite, Tailwind CSS, React Router
- **Backend / Database / Auth:** Supabase Auth, Supabase PostgreSQL
- **Hosting & VCS:** Vercel, GitHub
- **Testing (upcoming phases):** Vitest, Playwright

---

## Project Structure

```text
clinic-queue-system/
├── docs/
│   ├── ClinicFlow_Option_A_Master_Project_Plan.pdf
│   └── AI_LOG.md
├── public/
├── src/
│   ├── app/            # AppLayout and AppRouter
│   ├── components/ui/  # Reusable clinical UI primitives (Button, Card, Badge, Input)
│   ├── features/       # Feature modules (landing, auth, desk, doctor, display, not-found)
│   ├── lib/            # Reusable Supabase client (supabase.ts)
│   └── types/          # Shared TypeScript types (queue.ts)
├── .env.example        # Empty Supabase environment placeholders
├── .gitignore
├── AGENTS.md           # Architecture, security, concurrency, and workflow rules
├── eslint.config.js
├── index.html
├── package.json
├── tsconfig.json
└── vercel.json         # SPA rewrite fallback for direct deep links
```

---

## Prerequisites

- Node.js LTS (tested with `v22.19.0`)
- npm (tested with `10.9.3`; on Windows PowerShell, use `npm.cmd` if script execution policy restricts `npm.ps1`)
- Git

---

## Local Setup

1. Install dependencies:
   ```bash
   npm.cmd install
   ```
2. Create a local environment file from `.env.example`:
   ```bash
   cp .env.example .env.local
   ```
3. Populate `.env.local` with your Supabase project values (public client values only):
   ```env
   VITE_SUPABASE_URL=
   VITE_SUPABASE_PUBLISHABLE_KEY=
   ```
   > Never place `service_role`, secret keys, or database passwords in `.env.local` or any `VITE_` variable.
4. Start the local development server:
   ```bash
   npm.cmd run dev
   ```
5. Run validation checks:
   ```bash
   npm.cmd run lint
   npm.cmd run typecheck
   npm.cmd test
   npm.cmd run build
   ```

---

## Deployment & Test Account Handoff

- **Live URL (Phase 1 baseline):** https://clinicflow-lejju.vercel.app/
- **Synthetic Test Accounts (Provisioned in Supabase Auth; passwords never committed):**
  - `desk1@example.com` (`desk`)
  - `desk2@example.com` (`desk`)
  - `doctor1@example.com` (`doctor`, `Doctor 1`)
  - `doctor2@example.com` (`doctor`, `Doctor 2`)
  - `unprofiled@example.com` (no profile — Access Denied test)
  Actual test passwords are kept in `.env.test.local` (gitignored) and shared separately through the approved TPO handoff channel.

---

## Known Limitations (Current)

- Overnight `waiting`/`serving` visits from prior `Asia/Kolkata` days remain in historical storage untouched and are excluded from today's active queue (MVP limitation).
-  QR self-check-in is outside the current scope.
- Tamil voice announcements depend on compatible browser or operating-system voices. English audible playback has been manually verified.
- Clinic Pulse provides hourly clinic-wide arrivals and per-doctor daily workload; a per-doctor hourly breakdown is not implemented.
- Synthetic test data only; not intended for clinical production use.
