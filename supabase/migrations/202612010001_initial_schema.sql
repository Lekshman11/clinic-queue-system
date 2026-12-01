-- ============================================================================
-- ClinicFlow (Option A) — Migration 0001: Initial Schema, Constraints & Locks
-- ============================================================================
-- Creates the non-exposed `private` schema and the four core tables:
--   - public.doctors
--   - public.profiles
--   - private.daily_counters
--   - public.visits
--
-- Security-by-default: RLS is enabled and default table privileges are revoked
-- in this same transaction so no intermediate state ever exposes data.
-- ============================================================================

BEGIN;

-- 1. Non-exposed private schema for internal counters and SECURITY DEFINER logic
CREATE SCHEMA IF NOT EXISTS private;
REVOKE ALL ON SCHEMA private FROM PUBLIC, anon, authenticated;

-- 2. Doctors table (pre-provisioned, two active doctors for Option A)
CREATE TABLE public.doctors (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  display_label text NOT NULL UNIQUE,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT chk_doctors_label_not_blank CHECK (char_length(btrim(display_label, E' \t\r\n\f\v')) BETWEEN 1 AND 60)
);

-- 3. Staff profiles linked 1:1 to auth.users (role + doctor mapping)
CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE RESTRICT,
  role text NOT NULL,
  doctor_id uuid NULL REFERENCES public.doctors(id) ON DELETE RESTRICT,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT chk_profiles_role CHECK (role IN ('desk', 'doctor')),
  CONSTRAINT chk_profiles_role_doctor_mapping CHECK (
    (role = 'doctor' AND doctor_id IS NOT NULL)
    OR (role = 'desk' AND doctor_id IS NULL)
  )
);

-- At most one active staff profile mapped per doctor for Option A MVP
CREATE UNIQUE INDEX ux_profiles_doctor_id
  ON public.profiles (doctor_id)
  WHERE doctor_id IS NOT NULL;

-- 4. Internal clinic-wide daily queue counter (hidden in private schema)
CREATE TABLE private.daily_counters (
  service_date date PRIMARY KEY,
  last_no bigint NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT chk_daily_counters_positive CHECK (last_no > 0)
);

-- 5. Patient registrations & queue entries
CREATE TABLE public.visits (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  service_date date NOT NULL,
  token_no bigint NOT NULL,
  doctor_id uuid NOT NULL REFERENCES public.doctors(id) ON DELETE RESTRICT,
  patient_name text NOT NULL,
  age smallint NOT NULL,
  mobile text NOT NULL,
  status text NOT NULL DEFAULT 'waiting',
  registered_at timestamptz NOT NULL DEFAULT now(),
  called_at timestamptz NULL,
  completed_at timestamptz NULL,
  registered_by uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  request_id uuid NOT NULL,

  -- Uniqueness & idempotency constraints
  CONSTRAINT uq_visits_service_date_token UNIQUE (service_date, token_no),
  CONSTRAINT uq_visits_registered_by_request UNIQUE (registered_by, request_id),

  -- Domain validation constraints
  CONSTRAINT chk_visits_token_positive CHECK (token_no > 0),
  CONSTRAINT chk_visits_name_length CHECK (char_length(btrim(patient_name, E' \t\r\n\f\v')) BETWEEN 1 AND 80),
  CONSTRAINT chk_visits_age_range CHECK (age BETWEEN 0 AND 120),
  CONSTRAINT chk_visits_mobile_digits CHECK (mobile ~ '^[0-9]{10}$'),
  CONSTRAINT chk_visits_status CHECK (status IN ('waiting', 'serving', 'completed')),

  -- Lifecycle & chronological timestamp invariants
  CONSTRAINT chk_visits_lifecycle_timestamps CHECK (
    (
      status = 'waiting'
      AND called_at IS NULL
      AND completed_at IS NULL
    )
    OR (
      status = 'serving'
      AND called_at IS NOT NULL
      AND completed_at IS NULL
      AND called_at >= registered_at
    )
    OR (
      status = 'completed'
      AND called_at IS NOT NULL
      AND completed_at IS NOT NULL
      AND called_at >= registered_at
      AND completed_at >= called_at
    )
  )
);

-- Hard guarantee: at most one 'serving' patient per doctor per Asia/Kolkata service_date
CREATE UNIQUE INDEX ux_visits_one_serving_per_doctor_day
  ON public.visits (doctor_id, service_date)
  WHERE status = 'serving';

-- Supports doctor FIFO queue, public snapshot aggregation, and date-scoped reads
CREATE INDEX ix_visits_doctor_day_status_token
  ON public.visits (doctor_id, service_date, status, token_no);

-- 6. Fail-closed security baseline in the same migration
ALTER TABLE public.doctors ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE private.daily_counters ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.visits ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.doctors FROM PUBLIC, anon, authenticated;
REVOKE ALL ON TABLE public.profiles FROM PUBLIC, anon, authenticated;
REVOKE ALL ON TABLE private.daily_counters FROM PUBLIC, anon, authenticated;
REVOKE ALL ON TABLE public.visits FROM PUBLIC, anon, authenticated;

COMMIT;

