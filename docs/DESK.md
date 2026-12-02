# ClinicFlow (Option A) — Front-Desk Dashboard Architecture

## 1. Overview

The Front-Desk Workspace (`/desk`) allows authenticated `desk` staff to register walk-in patients, issue atomic clinic-wide daily queue tokens, and monitor today's visit timeline in `Asia/Kolkata` (IST).

---

## 2. Core Modules

- **`src/features/desk/DeskDashboardPage.tsx`**: Main responsive workspace (4 live summary cards, registration form / token confirmation panel, and today's patient history).
- **`src/features/desk/PatientRegistrationForm.tsx`**: Validates patient name (trimmed 1–80, rejecting whitespace/tabs/newlines), integer age (`0..120`), 10-digit numeric mobile (`text`), and active doctor. Generates a UUID `request_id` (`crypto.randomUUID()`) per registration and preserves both the `request_id` and normalized payload for safe retry if a network failure leaves the outcome uncertain.
- **`src/features/desk/QueueTokenConfirmation.tsx`**: Displays the server-issued padded token (`001`, `002`, etc.), assigned doctor, and IST registration time, plus a print-only ticket (`@media print`) containing only ClinicFlow branding, token number, doctor label, and IST date/time (no mobile number).
- **`src/features/desk/TodayPatientsTable.tsx` & `PatientTimeline.tsx`**: Displays explicit columns from `public.visits`, name/token search, doctor and status filters, clear filters, manual refresh, discoverable horizontal-scroll desktop table + mobile card layout, and expandable 3-step IST timeline (`Registered` → `Called` → `Completed`).
- **`src/features/desk/ClinicPulseSection.tsx` & `clinicPulseAnalytics.ts`**: Operational analytics derived from today's authorized visits (Average Wait Time, Completion Rate, Longest Current Elapsed Wait, Hourly IST Arrivals chart + accessible table, and Doctor Workload stacked bars).
- **`src/features/desk/deskApi.ts` & `useDeskDashboard.ts`**: Paginates `public.visits` in 500-row `.range()` batches, polls every 5 seconds while visible, refreshes on focus/visibility regain, prevents overlapping/stale responses, and clears sensitive state on de-auth.

---

## 3. Security & Concurrency Guarantees

- Never generates queue numbers in the browser or directly inserts into `public.visits`.
- All registrations invoke `public.register_visit(...)` RPC.
- No patient data is stored in `localStorage` or `sessionStorage`.

