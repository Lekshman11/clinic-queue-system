# MuraiCare (Option A) — Competitive Enhancements

## 1. Clinic Pulse Operational Analytics (`/desk`)

**Data Source:** Derived purely in the browser from the already-authorized `public.visits` and `public.doctors` records fetched by `useDeskDashboard` (zero additional database tables, RLS changes, RPCs, or extra API requests).

### Metric Formulas (`src/features/desk/clinicPulseAnalytics.ts`)
1. **Average Wait Time:**
   $$\text{avg\_wait} = \frac{1}{N} \sum_{i=1}^{N} (\text{called\_at}_i - \text{registered\_at}_i)$$
   Includes today's `serving` and `completed` visits where `called_at` is non-null and `called_at >= registered_at`. Displays exact sample size $N$, or `"No patients called yet today."` when $N = 0$.
2. **Completion Rate:**
   $$\text{completion\_rate} = \text{round}\left(\frac{\text{completed}}{\text{total}} \times 100\right)\%$$
   Displays both percentage and exact `completed / total` numerator/denominator (`0 / 0` when empty).
3. **Hourly Patient Arrivals (IST):**
   Groups `registered_at` by `Asia/Kolkata` hour (`0..23`) over a dynamic range spanning the earliest to latest arrival hour today (minimum 4-hour span when arrivals cluster), including zero-count hours and an accessible `sr-only` data table alongside the responsive bar chart.
4. **Doctor Workload:**
   Groups today's visits by `doctor_id` across all active seeded doctors (including doctors with `0` visits), rendering stacked horizontal bars (`Waiting`, `Serving`, `Completed`) with a legend and explicit numeric counts.
5. **Longest Current Elapsed Wait:**
   $$\max_{v \in \text{waiting}} (\text{now} - \text{registered\_at}_v)$$
   Clearly labeled as **elapsed waiting time** for the longest-waiting token—never presented as a predicted or estimated consultation start time.

---

## 2. Live Consultation Timer (`/doctor`)

- Implemented in `src/features/doctor/consultationTimer.ts` and `src/features/doctor/CurrentPatientCard.tsx`.
- Computes `Math.max(0, Math.floor((Date.now() - Date.parse(called_at)) / 1000))` on a 1-second local `setInterval`, recalculating from wall-clock time on `focus`/`visibilitychange` so it stays accurate across browser refresh and background tabs.
- Formats as `MM:SS` (or `HH:MM:SS` for 1h+), stops when `currentServing` is completed, and cleans up intervals/listeners on unmount.

---

## 3. English & Tamil Voice Announcements (`/display`)

- Implemented in `src/features/display/speechAnnouncements.ts` and `src/features/display/DisplayPage.tsx` using the browser `SpeechSynthesis` API (disabled by default; enabled only on explicit user click).
- **Privacy:** Speaks only the padded queue token, doctor label, and a short instruction to proceed—never patient names, ages, mobile numbers, or visit IDs.
- **Voice Selection & Fallback:** Prefers local `en-IN`/`en` or `ta-IN`/`ta` voices via `getVoices()` and `voiceschanged`. When no Tamil voice is available on the device/browser, displays a translated notice (`tamilVoiceUnavailable`) and never silently reads Tamil text with an English voice.
- **Reliability:** Establishes an initial baseline on load or sound enable (never re-announces already-serving tokens on refresh), suppresses announcements when `connectionStatus !== 'live'`, deduplicates via `(istDateKey, doctor_label, current_token)`, serializes announcements in a queue, discards obsolete queued items, and calls `speechSynthesis.cancel()` on mute, language change, or unmount.

### Audible Speech Verification Status
- **Automated unit tests (`speechAnnouncements.test.ts`, `DisplayPage.test.tsx`):** Verified with mocked `window.speechSynthesis` / `SpeechSynthesisUtterance` (formatting, voice selection, baseline/duplicate/stale suppression, simultaneous calls, IST rollover, mute cancellation, missing Tamil voice notice).
- **Playwright headless Chromium (`competitive-final.spec.ts`):** Verified sound toggle `aria-pressed` state, Tamil voice fallback behavior, and zero runtime errors.
- **Actual audible OS speaker playback:** **NOT TESTED** in headless CI/automated Chromium; device-dependent OS voice availability should be spot-checked on the presentation laptop/TV speakers.

---

## 4. Actual Validation Summary

- `npm.cmd run lint`: **PASS**
- `npm.cmd run typecheck`: **PASS**
- `npm.cmd test` (Vitest): **34/34 PASS** across 8 test files
- `npm.cmd run build`: **PASS**
- `tests/e2e/auth.spec.ts`: **8/8 PASS** (verified locally and against live production `https://clinicflow-lejju.vercel.app`)
- `tests/e2e/competitive-final.spec.ts`: **1/1 PASS** (verified locally and against live production `https://clinicflow-lejju.vercel.app` on commit `01f4fd2547cf0f25d0d673621273ed562ec1a5fa`: Clinic Pulse, ticking consultation timer, `Done` button visibility above the fold at `1280x800`, TV `1920x1080` English/Tamil active button states & IST clock, mobile `390x844` zero overflow, and 10 screenshots in `docs/evidence/final/`).

