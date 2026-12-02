# ClinicFlow (Option A) — Public Waiting-Room Display Architecture

## 1. Overview

The Public Waiting-Room Display (`/display`) is an unauthenticated, high-contrast TV and mobile screen showing only doctor labels (`Doctor 1`, `Doctor 2`), the current serving token, and up to three upcoming waiting tokens.

---

## 2. Core Modules & Privacy Controls

- **`src/lib/publicClient.ts`**: Dedicated anonymous Supabase client with `persistSession: false`, `autoRefreshToken: false`, and `detectSessionInUrl: false` so it never reuses staff sessions or browser storage.
- **`src/features/display/displayApi.ts`**: Calls **only** `public.get_public_queue()` and validates/strips each row to `{ doctor_label, current_token, next_tokens }` (max 3 tokens). Never queries `public.visits`, `public.profiles`, `public.doctors`, or `private.daily_counters`, and never subscribes to Realtime.
- **`src/features/display/usePublicQueue.ts`**: Non-overlapping 2-second polling (`setTimeout` scheduled after prior request settles) while visible, monotonic `requestSeqRef` stale-response guard, focus/visibility refresh, and explicit `live` / `reconnecting` (stale-data banner) / `error` connection states.
- **`src/features/display/DisplayPage.tsx`**: Deep forest-green TV-ready UI with `clamp()` oversized `#D0E787` lime tokens, independent IST wall-clock & date, subtle token-change highlight (`prefers-reduced-motion` respected), waiting-room instruction, Fullscreen API toggle with safe fallback, `English | தமிழ்` language switch, and optional `SpeechSynthesis` voice announcements (`speechAnnouncements.ts`).
- **`src/features/display/displayTranslations.ts`**: Lightweight typed English/Tamil translation dictionary (`en` | `ta`), doctor label localization (`Doctor 1` → `மருத்துவர் 1`) without altering database values, `lang` attribute updates, and `localStorage` language persistence (`clinicflow_display_lang` — contains no private data). Switching language does not interrupt 2-second polling or reset queue state.

---

## 3. Bilingual Voice Announcements & Known Device Behavior

- **Muted by default:** Sound requires explicit staff/user activation via the `Sound: On / Muted` toggle (`sound-toggle-btn`). The `Test Sound` button was removed in the production cleanup (`b52dac0`) to keep TV controls minimal and focused.
- **Voice discovery & normalization (`speechAnnouncements.ts`):** Normalizes locale tags (`ta_IN`, `ta-IN`, `ta-LK`, `ta-*`, or Tamil voice name match) via `voiceschanged`, `onvoiceschanged`, and user-gesture `getVoices()` refresh. Uses Tamil digit words (`பூஜ்ஜியம்`–`ஒன்பது`) for clear pronunciation (`"வரிசை எண் பூஜ்ஜியம் பூஜ்ஜியம் ஏழு. மருத்துவர் ஒன்று அறைக்குச் செல்லவும்."`).
- **Honest fallback:** If no Tamil voice is installed on the browser/OS (common on default Windows installations without the Tamil Speech Pack) or `utterance.onerror` fires in Tamil mode, the display shows `tamilVoiceUnavailable` and never silently reads Tamil script with an English voice.
- **Verified playback status:** English audible playback was confirmed live on the owner's laptop; Tamil audible playback remains dependent on an OS/browser Tamil voice and is **NOT TESTED** as audible speaker output in headless CI.

