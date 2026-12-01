# ClinicFlow — Clinic Queue Management (Option A)

ClinicFlow is a walk-in clinic queue management system built for the **JJCET 48-Hour Build Challenge (Option A)** for one clinic with two doctors (`Doctor 1` and `Doctor 2`), a secure front-desk workflow, an isolated doctor queue, and a number-only public waiting-room display.

> **Current Status: Phase 4 — Front-Desk Dashboard & Today's Patient History Complete**
>
> Phase 1 (React/Vite/Tailwind foundation), Phase 2 (PostgreSQL schema, RLS, RPCs, and live DB/API integration tests), Phase 3 (Supabase Auth, trusted profile resolution, role guards, `/login`), and Phase 4 (Front-Desk Dashboard with atomic `register_visit`, idempotent retry, token confirmation/print ticket, today's patient history, IST timestamps, and 5-second live polling) are implemented. Doctor queue actions (`/doctor` Call Next / Done) and live `/display` polling are **not** implemented yet.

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

## Known Limitations (Phase 4)

- `/doctor` and `/display` currently render Phase 3/Phase 1 shells only; doctor queue transitions (`call_next` / `complete_visit`) and live 2-second `/display` polling will be implemented in Phases 5–6.
- Synthetic test data only; not intended for clinical production use.
