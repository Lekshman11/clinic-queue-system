# ClinicFlow (Option A) — Database Architecture & Security

> **Status:** Migrations `0001`–`0003`, doctor seeding, postflight verification, and live API/RLS/concurrency integration tests (`tests/db-api-integration.mjs`) have been **executed and passed** on 01 December 2026. See [DB_TEST_RESULTS.md](file:///c:/Users/senth/OneDrive/Desktop/projects/vortexsolutions/clinic-queue-system/docs/DB_TEST_RESULTS.md) for full results.

---

## 1. Schema & Entity Relationships

```mermaid
erDiagram
    AUTH_USERS ||--|| PROFILES : "1:1 (id)"
    DOCTORS ||--o| PROFILES : "0..1 (doctor_id)"
    DOCTORS ||--o{ VISITS : "1:N (doctor_id)"
    PROFILES ||--o{ VISITS : "1:N (registered_by)"

    DOCTORS {
        uuid id PK
        text display_label UK
        boolean active
        timestamptz created_at
    }
    PROFILES {
        uuid id PK_FK
        text role
        uuid doctor_id FK
        timestamptz created_at
    }
    PRIVATE_DAILY_COUNTERS {
        date service_date PK
        bigint last_no
        timestamptz updated_at
    }
    VISITS {
        uuid id PK
        date service_date
        bigint token_no
        uuid doctor_id FK
        text patient_name
        smallint age
        text mobile
        text status
        timestamptz registered_at
        timestamptz called_at
        timestamptz completed_at
        uuid registered_by FK
        uuid request_id
    }
```

### Table Definitions & Constraints

1. **`public.doctors`**
   - `id uuid PRIMARY KEY DEFAULT gen_random_uuid()`
   - `display_label text NOT NULL UNIQUE` (`char_length(btrim(display_label)) BETWEEN 1 AND 60`)
   - `active boolean NOT NULL DEFAULT true`
   - `created_at timestamptz NOT NULL DEFAULT now()`

2. **`public.profiles`**
   - `id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE RESTRICT`
   - `role text NOT NULL` (`CHECK (role IN ('desk', 'doctor'))`)
   - `doctor_id uuid NULL REFERENCES public.doctors(id) ON DELETE RESTRICT`
   - `created_at timestamptz NOT NULL DEFAULT now()`
   - **Invariant:** `(role = 'doctor' AND doctor_id IS NOT NULL) OR (role = 'desk' AND doctor_id IS NULL)`
   - **Index:** `ux_profiles_doctor_id` (`UNIQUE (doctor_id) WHERE doctor_id IS NOT NULL`)

3. **`private.daily_counters`** *(non-exposed schema)*
   - `service_date date PRIMARY KEY`
   - `last_no bigint NOT NULL CHECK (last_no > 0)`
   - `updated_at timestamptz NOT NULL DEFAULT now()`

4. **`public.visits`**
   - `id uuid PRIMARY KEY DEFAULT gen_random_uuid()`
   - `service_date date NOT NULL`
   - `token_no bigint NOT NULL CHECK (token_no > 0)`
   - `doctor_id uuid NOT NULL REFERENCES public.doctors(id) ON DELETE RESTRICT`
   - `patient_name text NOT NULL CHECK (char_length(btrim(patient_name, E' \t\r\n\f\v')) BETWEEN 1 AND 80)`
   - `age smallint NOT NULL CHECK (age BETWEEN 0 AND 120)`
   - `mobile text NOT NULL CHECK (mobile ~ '^[0-9]{10}$')` *(stored as `text`; duplicates allowed for families)*
   - `status text NOT NULL DEFAULT 'waiting' CHECK (status IN ('waiting', 'serving', 'completed'))`
   - `registered_at timestamptz NOT NULL DEFAULT now()`
   - `called_at timestamptz NULL`
   - `completed_at timestamptz NULL`
   - `registered_by uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT`
   - `request_id uuid NOT NULL`
   - **Unique constraints:** `(service_date, token_no)` *(also serves desk today timeline queries)* and `(registered_by, request_id)`
   - **Partial unique index:** `ux_visits_one_serving_per_doctor_day` on `(doctor_id, service_date) WHERE status = 'serving'`
   - **Composite index:** `ix_visits_doctor_day_status_token` on `(doctor_id, service_date, status, token_no)` (doctor FIFO queue & public snapshot)

### Staff Deletion & Historical Preservation
- `visits.registered_by` and `profiles.id` both use `ON DELETE RESTRICT`. Deleting a staff user or profile who has registered historical visits is blocked rather than cascading-deleting clinical queue history.

---

## 2. Role-Permission Matrix

| Resource / Operation | `anon` | `desk` (`authenticated`) | `doctor` (`authenticated`) | Unprofiled `authenticated` |
|---|---|---|---|---|
| `public.profiles` `SELECT` | Deny | Own row only | Own row only | Deny (0 rows) |
| `public.doctors` `SELECT` | Deny | All active doctors | Own assigned active doctor | Deny (0 rows) |
| `public.visits` `SELECT` | Deny | Today's IST visits (all doctors) | Today's IST visits (own `doctor_id`) | Deny (0 rows) |
| `private.daily_counters` (any) | Deny | Deny | Deny | Deny |
| Direct `INSERT` / `UPDATE` / `DELETE` | Deny | Deny | Deny | Deny |
| `public.register_visit(...)` | Deny | Allow | Deny | Deny |
| `public.call_next()` / `complete_visit(...)` | Deny | Deny | Allow (own `doctor_id` only) | Deny |
| `public.get_public_queue()` | Allow | Allow | Allow | Allow |

---

## 3. RPC Signatures & Return Contracts

Public RPCs are thin `SECURITY INVOKER` wrappers in `public` that delegate to hardened `SECURITY DEFINER` implementations in the non-exposed `private` schema (`SET search_path = ''`, fully schema-qualified names, zero dynamic SQL).

1. **`public.register_visit(p_patient_name text, p_age integer, p_mobile text, p_doctor_id uuid, p_request_id uuid)`**
   - Returns: `(visit_id uuid, token_no bigint, registered_at timestamptz, doctor_id uuid, status text)`
   - **Frontend retry contract:** The frontend must generate one `request_id` (UUID) per registration submission attempt and reuse that exact `request_id` on network timeout/retry. A fresh `request_id` must be generated for each new patient registration.
   - **Same-day retry:** Identical normalized payload returns the original `(visit_id, token_no, registered_at, doctor_id, status)` without incrementing `daily_counters`. Conflicting payload raises `23505`. Previous-day `request_id` reuse raises `23505` without leaking prior-day data.

2. **`public.call_next()`**
   - Returns: `(outcome text, visit_id uuid, token_no bigint, patient_name text, age smallint, mobile text, registered_at timestamptz, called_at timestamptz)`
   - `outcome`: `'called'` | `'empty'` | `'already_serving'`

3. **`public.complete_visit(p_visit_id uuid)`**
   - Returns: `(outcome text, visit_id uuid, token_no bigint, completed_at timestamptz)`
   - `outcome`: `'completed'` | `'already_completed'`
   - Refuses missing, foreign-doctor, previous-day, or non-serving (`waiting`) visits.

4. **`public.get_public_queue()`**
   - Returns: `(doctor_label text, current_token bigint, next_tokens bigint[])`
   - Always returns both active doctors ordered by `display_label`, with `NULL` for absent `current_token`, `ARRAY[]::bigint[]` (never `NULL`) when no waiting tokens exist, and at most 3 waiting tokens ordered by `token_no ASC`.

---

## 4. Concurrency, Timestamps & Business-Date Rules

- **`Asia/Kolkata` business date & midnight cutoff policy:**
  - Read policies (`0002`) use statement-level `(SELECT (now() AT TIME ZONE 'Asia/Kolkata')::date)` so every row in a `SELECT` sees the same business date.
  - Write RPCs (`0003`) capture `v_now := clock_timestamp()` **after** acquiring profile/doctor row locks and derive `v_service_date := (v_now AT TIME ZONE 'Asia/Kolkata')::date` from that same `v_now`. If a `register_visit` request waits on a lock across midnight IST, it receives the new day's `service_date` and `registered_at = v_now` consistently.
  - `call_next` and `complete_visit` clamp `called_at >= registered_at` and `completed_at >= called_at` via `GREATEST(...)`.
- **Lock ordering (deadlock-free):**
  - `register_visit`: locks caller's `public.profiles` row `FOR UPDATE` → locks target `public.doctors` row `FOR SHARE` (blocks concurrent doctor deactivation without blocking other desks) → upserts/locks `private.daily_counters` row → inserts `public.visits` (acquires implicit PostgreSQL `FOR KEY SHARE` FK locks on `doctors` and `profiles`).
  - `call_next` / `complete_visit`: locks caller's `public.profiles` row `FOR UPDATE` (prevents concurrent role/doctor reassignment) → locks own `public.doctors` row `FOR UPDATE` → locks target `public.visits` row `FOR UPDATE`.
  - No reverse lock order exists anywhere in the schema.
- **Overnight carryover (MVP limitation):** At midnight IST, previous-day `waiting` or `serving` rows remain in historical storage untouched and are excluded from today's queue. Today's `daily_counters` restarts at `1`.

---

## 5. Security Architecture

- RLS enabled and default privileges revoked from `PUBLIC`, `anon`, and `authenticated` in `0001_initial_schema.sql` so no intermediate migration state exposes data.
- `private` schema is not exposed to PostgREST Data API; `USAGE` on `private` is granted only so `SECURITY INVOKER` wrappers can invoke `private.*` functions, with zero `private` table privileges.
- Non-recursive RLS policies on `doctors` and `visits` query `public.profiles` directly without needing an extra `SECURITY DEFINER` helper.
- Raw `visits`, `profiles`, `doctors`, and `daily_counters` tables are **not** added to `supabase_realtime`.

---

## 6. Ordered Migration Application Guide (Supabase SQL Editor)

Because `supabase` CLI is not installed locally, apply SQL scripts in **exact order** using the Supabase Dashboard → **SQL Editor**:

1. **Preflight (read-only):** Run [01_inspect_existing_db.sql](file:///c:/Users/senth/OneDrive/Desktop/projects/vortexsolutions/clinic-queue-system/supabase/preflight/01_inspect_existing_db.sql) and verify no conflicting tables/functions exist and `visits` is not in `supabase_realtime`.
2. **Migration 0001:** Run [202612010001_initial_schema.sql](file:///c:/Users/senth/OneDrive/Desktop/projects/vortexsolutions/clinic-queue-system/supabase/migrations/202612010001_initial_schema.sql).
3. **Migration 0002:** Run [202612010002_rls_and_privileges.sql](file:///c:/Users/senth/OneDrive/Desktop/projects/vortexsolutions/clinic-queue-system/supabase/migrations/202612010002_rls_and_privileges.sql).
4. **Migration 0003:** Run [202612010003_queue_functions_and_public_snapshot.sql](file:///c:/Users/senth/OneDrive/Desktop/projects/vortexsolutions/clinic-queue-system/supabase/migrations/202612010003_queue_functions_and_public_snapshot.sql).
5. **Doctor Seed:** Run [01_doctors.sql](file:///c:/Users/senth/OneDrive/Desktop/projects/vortexsolutions/clinic-queue-system/supabase/seed/01_doctors.sql) (idempotent).
6. **Postflight Verification (read-only):** Run [01_verify_database.sql](file:///c:/Users/senth/OneDrive/Desktop/projects/vortexsolutions/clinic-queue-system/supabase/verification/01_verify_database.sql) and manually confirm in **Supabase Dashboard → Project Settings → Data API** that `private` is **not** in **Exposed schemas**.

---

## 7. Administrator-Only Staff Provisioning Guide

1. In Supabase Dashboard → **Authentication → Providers → Email**, **disable public user signups** ("Confirm email" / "Allow new users to sign up" off, or invite/create users only via Dashboard) because staff accounts are provisioned administratively.
2. In **Authentication → Users → Add user**, create four synthetic staff accounts (never store passwords in Git):
   - `desk1.demo@clinicflow.test` (Front Desk 1 — for concurrency testing)
   - `desk2.demo@clinicflow.test` (Front Desk 2 — for concurrency testing)
   - `doctor1.demo@clinicflow.test` (Doctor 1)
   - `doctor2.demo@clinicflow.test` (Doctor 2)
3. Map their generated `auth.users.id` UUIDs into `public.profiles` via SQL Editor:
   ```sql
   INSERT INTO public.profiles (id, role, doctor_id)
   VALUES
     ('<DESK_1_AUTH_UUID>', 'desk', NULL),
     ('<DESK_2_AUTH_UUID>', 'desk', NULL),
     ('<DOCTOR_1_AUTH_UUID>', 'doctor', (SELECT id FROM public.doctors WHERE display_label = 'Doctor 1')),
     ('<DOCTOR_2_AUTH_UUID>', 'doctor', (SELECT id FROM public.doctors WHERE display_label = 'Doctor 2'));
   ```
4. *(Optional for negative testing)* Create `unprofiled.demo@clinicflow.test` in `auth.users` **without** inserting a row into `public.profiles`.

---

## 8. Database & API Testing

Prepared executable integration test: [db-api-integration.mjs](file:///c:/Users/senth/OneDrive/Desktop/projects/vortexsolutions/clinic-queue-system/tests/db-api-integration.mjs) (uses the publishable key and real synthetic user JWTs, never `service_role`).

After applying migrations and provisioning the four synthetic accounts, set `TEST_DESK1_EMAIL`, `TEST_DESK1_PASSWORD`, `TEST_DESK2_EMAIL`, `TEST_DESK2_PASSWORD`, `TEST_DOC1_EMAIL`, `TEST_DOC1_PASSWORD`, `TEST_DOC2_EMAIL`, `TEST_DOC2_PASSWORD` in your local shell (or ignored `.env.local`) and run:

```bash
node tests/db-api-integration.mjs
```

### Checks Requiring Controlled SQL Fixtures
The API integration script tests live RPCs and RLS boundaries against today's IST date. The following scenarios require controlled SQL fixtures in an isolated test transaction or non-production database (and are **not** proved merely by rejecting invalid inputs before counter allocation):
- **Previous-day records & `request_id` reuse:** Insert a historical `visits` row with `service_date = current_ist_date - 1`, then verify RLS hides it from today's `SELECT`, `get_public_queue()` excludes it, and `register_visit` with that `request_id` fails with `23505` without leaking prior-day data.
- **IST midnight boundary:** Verify `(timestamptz AT TIME ZONE 'Asia/Kolkata')::date` around `18:29:59 UTC` vs `18:30:00 UTC` (`23:59:59` vs `00:00:00 IST`) resets `daily_counters` to `1`.
- **Counter rollback on post-allocation failure:** Simulate a constraint violation or `RAISE EXCEPTION` *after* the `private.daily_counters` upsert inside a transaction and confirm `last_no` rolls back atomically.

### Safe Administrator-Only Synthetic Cleanup
Never use unrestricted `DELETE`, `TRUNCATE`, or database resets. To clean up synthetic test runs from a specific test day in Supabase SQL Editor:
```sql
BEGIN;
DELETE FROM public.visits
 WHERE service_date = (now() AT TIME ZONE 'Asia/Kolkata')::date
   AND patient_name LIKE 'Synthetic %'
   AND mobile ~ '^9[0-9]{9}$';
-- Only reset today's counter if zero visits remain for today:
DELETE FROM private.daily_counters
 WHERE service_date = (now() AT TIME ZONE 'Asia/Kolkata')::date
   AND NOT EXISTS (
     SELECT 1 FROM public.visits
      WHERE service_date = (now() AT TIME ZONE 'Asia/Kolkata')::date
   );
COMMIT;
```

### Known Limitations
- Live API/RLS/concurrency integration tests (`tests/db-api-integration.mjs`) passed on 01 December 2026; controlled SQL fixture tests (previous-day `request_id` reuse, IST midnight rollover, and post-allocation rollback) remain **NOT TESTED** on the live project to avoid altering production/demo history.
- Overnight carryover: unfinished `waiting`/`serving` rows from a prior IST day remain in history untouched and are excluded from today's active queue.

