-- ============================================================================
-- ClinicFlow (Option A) — Idempotent Seed: Two Active Doctors
-- ============================================================================
-- Safe to re-run without duplicating records.
-- Contains no passwords, tokens, or real patient data.
-- ============================================================================

BEGIN;

INSERT INTO public.doctors (display_label, active)
VALUES
  ('Doctor 1', true),
  ('Doctor 2', true)
ON CONFLICT (display_label) DO UPDATE
  SET active = EXCLUDED.active;

COMMIT;

