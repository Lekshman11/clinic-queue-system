# ClinicFlow (Option A) — Public Waiting-Room Display Architecture

## 1. Overview

The Public Waiting-Room Display (`/display`) is an unauthenticated, high-contrast TV and mobile screen showing only doctor labels (`Doctor 1`, `Doctor 2`), the current serving token, and up to three upcoming waiting tokens.

---

## 2. Core Modules & Privacy Controls

- **`src/lib/publicClient.ts`**: Dedicated anonymous Supabase client with `persistSession: false`, `autoRefreshToken: false`, and `detectSessionInUrl: false` so it never reuses staff sessions or browser storage.
- **`src/features/display/displayApi.ts`**: Calls **only** `public.get_public_queue()` and validates/strips each row to `{ doctor_label, current_token, next_tokens }` (max 3 tokens). Never queries `public.visits`, `public.profiles`, `public.doctors`, or `private.daily_counters`, and never subscribes to Realtime.
- **`src/features/display/usePublicQueue.ts`**: Non-overlapping 2-second polling (`setTimeout` scheduled after prior request settles) while visible, monotonic `requestSeqRef` stale-response guard, focus/visibility refresh, and explicit `live` / `reconnecting` (stale-data banner) / `error` connection states.
- **`src/features/display/DisplayPage.tsx`**: Dark slate/teal TV-ready UI with `clamp()` oversized token numerals, empty-state messages (`No patient currently serving` / `No patients waiting`), IST update timestamp, and Fullscreen API toggle with safe fallback.

