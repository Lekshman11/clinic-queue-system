# ClinicFlow — Clinic Queue Management (Option A)

ClinicFlow is a walk-in clinic queue management system built for the **JJCET 48-Hour Build Challenge (Option A)** for one clinic with two doctors (`Doctor 1` and `Doctor 2`), a secure front-desk workflow, an isolated doctor queue, and a number-only public waiting-room display.

> **Current Status: Phase 1 — Project Foundation Complete**
>
> Only the application shell, routing, design foundation, Supabase client module, and project documentation are implemented so far. Database tables, RLS policies, Supabase Auth flows, patient registration, queue generation, and doctor actions are **not** implemented yet.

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
   npm.cmd run build
   ```

---

## Deployment & Test Account Handoff

- **Live URL:** Pending first Vercel deployment after Phase 1 review.
- **Test Accounts:** Not yet provisioned in this phase. In Phase 2, four synthetic staff accounts (two front-desk accounts and two doctor accounts) will be created in Supabase Auth. Actual test passwords will **never** be committed to this repository and will be shared separately through the approved TPO handoff channel.

---

## Known Limitations (Phase 1)

- Placeholder routes (`/login`, `/desk`, `/doctor`, `/display`) render static UI shells only.
- No PostgreSQL schema, RLS policies, RPCs, or authentication checks exist yet.
- Synthetic test data only; not intended for clinical production use.
