# ClinicFlow (Option A) — Authentication & Role-Based Routing Architecture

## 1. Overview

ClinicFlow uses **Supabase Auth** for identity and **`public.profiles` + `public.doctors`** in PostgreSQL as the trusted source of truth for application roles and doctor assignments. Frontend route guards prevent UI flicker and guide navigation, while PostgreSQL RLS and `SECURITY DEFINER` RPCs remain the authoritative security boundary.

---

## 2. Core Components

- **`src/features/auth/AuthProvider.tsx`**:
  - Restores existing sessions via `supabase.auth.getSession()` and subscribes once to `supabase.auth.onAuthStateChange(...)`.
  - Defers profile resolution outside the `onAuthStateChange` callback to avoid Supabase auth lock re-entrancy.
  - Uses a monotonic `requestSeqRef` counter so stale async profile responses cannot overwrite newer sign-in/sign-out state.
  - Queries `public.profiles` (`id, role, doctor_id`) and, for `doctor` accounts, validates `public.doctors` (`active = true`).
  - Fails closed (`unauthorized` for missing/invalid profiles or inactive doctors; `error` with safe retry/sign-out on transient query errors).
- **`src/features/auth/RouteGuards.tsx`**:
  - `RequireRole`: blocks protected content during `loading`, redirects `unauthenticated` users to `/login`, renders `AccessDeniedView` for `unauthorized`/inactive doctors, renders `AuthErrorView` on lookup errors, and redirects mismatched roles (`desk` ↔ `doctor`) to their own dashboard.
  - `PublicOnlyLoginRoute`: redirects already-authorized staff visiting `/login` to `/desk` or `/doctor`.
- **`src/app/StaffLayout.tsx`**:
  - Authenticated shell displaying ClinicFlow branding, trusted role badge, assigned doctor label (when applicable), and `Sign out` button.
- **`src/features/auth/LoginPage.tsx`**:
  - Email/password form with show/hide password toggle, loading state, generic error alerts (`Invalid email or password.`), synthetic-demo notice, and link to `/display`. Public sign-up and password reset are intentionally omitted.

---

## 3. Route Behavior Matrix

| Route | Unauthenticated | `desk` | `doctor` (active) | Unprofiled / Inactive Doctor |
|---|---|---|---|---|
| `/` | Public Landing | Public Landing | Public Landing | Public Landing |
| `/display` | Public Display | Public Display | Public Display | Public Display |
| `/login` | Login Page | Redirect → `/desk` | Redirect → `/doctor` | Access Denied |
| `/desk` | Redirect → `/login` | Desk Shell | Redirect → `/doctor` | Access Denied |
| `/doctor` | Redirect → `/login` | Redirect → `/desk` | Doctor Shell | Access Denied |
| `*` | 404 Not Found | 404 Not Found | 404 Not Found | 404 Not Found |

---

## 4. Verified Synthetic Role Mappings (No Passwords Stored)

- `desk1@example.com` → `desk`
- `desk2@example.com` → `desk`
- `doctor1@example.com` → `doctor` (`Doctor 1`)
- `doctor2@example.com` → `doctor` (`Doctor 2`)
- `unprofiled@example.com` → no `public.profiles` row (fails closed with Access Denied)

