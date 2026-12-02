# ClinicFlow (Option A) — Doctor Dashboard Architecture

## 1. Overview

The Doctor Queue Workspace (`/doctor`) gives each authenticated doctor an isolated view of their own today's queue (`Asia/Kolkata`), enforcing deterministic FIFO consultation order and single-serving-patient safety via PostgreSQL RLS and RPCs.

---

## 2. Core Modules

- **`src/features/doctor/DoctorDashboardPage.tsx`**: Displays assigned doctor label, IST business date, 3 summary cards (`Waiting`, `In Consultation`, `Completed Today`), `CurrentPatientCard` (with live wall-clock consultation elapsed timer derived from `called_at`), `UpcomingPatientsQueue` (ordered by queue token), and `DoctorPatientHistory`.
- **`src/features/doctor/doctorApi.ts` & `useDoctorDashboard.ts`**:
  - Reads `public.visits` with explicit columns and 500-row pagination (relying 100% on PostgreSQL RLS for per-doctor isolation).
  - Invokes `public.call_next()` (no client-supplied doctor or visit ID) and `public.complete_visit(p_visit_id)` (exact current serving visit ID).
  - Polls every 4 seconds while visible, refreshes on focus/visibility regain, prevents overlapping reads/mutations, reconciles authoritative DB state on uncertain RPC outcomes without blindly repeating `call_next`, and clears private state on sign-out.
- **`src/features/doctor/doctorLogic.ts`**: Pure partitioning (`currentServing`, FIFO `waitingQueue`, `completedHistory`) and action availability rules (`Call Next` disabled while serving or empty; `Done` disabled when idle).

