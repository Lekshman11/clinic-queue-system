-- ============================================================================
-- ClinicFlow (Option A) — Migration 0002: RLS Policies & Table Privileges
-- ============================================================================
-- Grants read-only SELECT on public.doctors, public.profiles, and public.visits
-- to `authenticated`. All writes go exclusively through authorized RPCs.
-- `anon` has zero table privileges. `private.daily_counters` has zero API access.
--
-- Policies query public.profiles and public.doctors directly without recursion:
--   - profiles -> auth.uid()
--   - doctors  -> profiles
--   - visits   -> profiles + doctors (active = true)
-- Read policies use statement-level `now()` for Asia/Kolkata business date so
-- the date boundary is consistent across every row in a single statement.
-- ============================================================================

BEGIN;

-- Minimal table read grants for authenticated staff only
GRANT SELECT ON TABLE public.doctors TO authenticated;
GRANT SELECT ON TABLE public.profiles TO authenticated;
GRANT SELECT ON TABLE public.visits TO authenticated;

-- 1. public.profiles: staff can read only their own profile row
CREATE POLICY profiles_select_own
  ON public.profiles
  FOR SELECT
  TO authenticated
  USING (id = (SELECT auth.uid()));

-- 2. public.doctors: desk sees all active doctors; doctor sees only own active doctor
CREATE POLICY doctors_select_staff
  ON public.doctors
  FOR SELECT
  TO authenticated
  USING (
    active = true
    AND EXISTS (
      SELECT 1
      FROM public.profiles AS p
      WHERE p.id = (SELECT auth.uid())
        AND (
          (p.role = 'desk' AND p.doctor_id IS NULL)
          OR (p.role = 'doctor' AND p.doctor_id = doctors.id)
        )
    )
  );

-- 3. public.visits: desk sees all today's IST visits; doctor sees only own today's
--    IST visits while their assigned doctor record is active.
CREATE POLICY visits_select_today_staff
  ON public.visits
  FOR SELECT
  TO authenticated
  USING (
    service_date = (SELECT (now() AT TIME ZONE 'Asia/Kolkata')::date)
    AND EXISTS (
      SELECT 1
      FROM public.profiles AS p
      WHERE p.id = (SELECT auth.uid())
        AND (
          (p.role = 'desk' AND p.doctor_id IS NULL)
          OR (
            p.role = 'doctor'
            AND p.doctor_id = visits.doctor_id
            AND EXISTS (
              SELECT 1
              FROM public.doctors AS d
              WHERE d.id = visits.doctor_id
                AND d.active = true
            )
          )
        )
    )
  );

COMMIT;
