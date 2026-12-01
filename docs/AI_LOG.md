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
