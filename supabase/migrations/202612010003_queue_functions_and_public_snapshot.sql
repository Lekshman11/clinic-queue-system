-- ============================================================================
-- ClinicFlow (Option A) — Migration 0003: Queue RPCs & Public Snapshot
-- ============================================================================
-- Architecture:
--   - Privileged `SECURITY DEFINER` implementations live in `private.*` with
--     `SET search_path = ''`, schema-qualified names, and zero dynamic SQL.
--   - Thin `public.*` `SECURITY INVOKER` wrappers expose the RPC surface to
--     PostgREST with explicit `REVOKE ALL` + minimal `GRANT EXECUTE`.
--   - `USAGE` on `private` is granted only so wrappers can invoke their
--     authorized `private.*` implementations; no `private` tables are accessible.
-- ============================================================================

BEGIN;

-- ----------------------------------------------------------------------------
-- 1. private.register_visit(...) — Desk atomic registration + idempotency
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION private.register_visit(
  p_patient_name text,
  p_age integer,
  p_mobile text,
  p_doctor_id uuid,
  p_request_id uuid
)
RETURNS TABLE (
  visit_id uuid,
  token_no bigint,
  registered_at timestamptz,
  doctor_id uuid,
  status text
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_uid uuid;
  v_profile_role text;
  v_profile_doctor_id uuid;
  v_name text;
  v_mobile text;
  v_doctor_active boolean;
  v_now timestamptz;
  v_service_date date;
  v_existing public.visits%ROWTYPE;
  v_token_no bigint;
  v_inserted_id uuid;
  v_inserted_at timestamptz;
  v_inserted_status text;
BEGIN
  v_uid := auth.uid();
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required' USING ERRCODE = '42501';
  END IF;

  -- Lock order step 1: lock requesting desk profile row FOR UPDATE
  SELECT p.role, p.doctor_id
    INTO v_profile_role, v_profile_doctor_id
    FROM public.profiles AS p
   WHERE p.id = v_uid
     FOR UPDATE;

  IF NOT FOUND OR v_profile_role <> 'desk' OR v_profile_doctor_id IS NOT NULL THEN
    RAISE EXCEPTION 'Only authorized front-desk staff may register visits'
      USING ERRCODE = '42501';
  END IF;

  -- Normalize and validate all inputs BEFORE touching daily_counters
  IF p_request_id IS NULL THEN
    RAISE EXCEPTION 'request_id is required' USING ERRCODE = '22023';
  END IF;

  IF p_patient_name IS NULL THEN
    RAISE EXCEPTION 'patient_name is required' USING ERRCODE = '22023';
  END IF;
  v_name := pg_catalog.btrim(p_patient_name, E' \t\r\n\f\v');
  IF pg_catalog.char_length(v_name) < 1 OR pg_catalog.char_length(v_name) > 80 THEN
    RAISE EXCEPTION 'patient_name must be 1 to 80 characters' USING ERRCODE = '22023';
  END IF;

  IF p_age IS NULL OR p_age < 0 OR p_age > 120 THEN
    RAISE EXCEPTION 'age must be between 0 and 120' USING ERRCODE = '22023';
  END IF;

  IF p_mobile IS NULL THEN
    RAISE EXCEPTION 'mobile is required' USING ERRCODE = '22023';
  END IF;
  v_mobile := pg_catalog.btrim(p_mobile);
  IF v_mobile !~ '^[0-9]{10}$' THEN
    RAISE EXCEPTION 'mobile must be exactly 10 digits' USING ERRCODE = '22023';
  END IF;

  IF p_doctor_id IS NULL THEN
    RAISE EXCEPTION 'doctor_id is required' USING ERRCODE = '22023';
  END IF;

  -- Lock order step 2: shared lock on target doctor protects active check
  -- against concurrent administrative deactivation without blocking other desks.
  SELECT d.active
    INTO v_doctor_active
    FROM public.doctors AS d
   WHERE d.id = p_doctor_id
     FOR SHARE;

  IF NOT FOUND OR v_doctor_active IS NOT TRUE THEN
    RAISE EXCEPTION 'Selected doctor is invalid or inactive' USING ERRCODE = '22023';
  END IF;

  -- Capture wall-clock timestamp and IST business date after desk profile lock
  v_now := pg_catalog.clock_timestamp();
  v_service_date := (v_now AT TIME ZONE 'Asia/Kolkata')::date;

  -- Idempotency check on (registered_by, request_id)
  SELECT *
    INTO v_existing
    FROM public.visits AS v
   WHERE v.registered_by = v_uid
     AND v.request_id = p_request_id;

  IF FOUND THEN
    IF v_existing.service_date <> v_service_date THEN
      RAISE EXCEPTION 'request_id already used on a previous service date; generate a new request_id'
        USING ERRCODE = '23505';
    END IF;

    IF v_existing.patient_name = v_name
       AND v_existing.age = p_age::smallint
       AND v_existing.mobile = v_mobile
       AND v_existing.doctor_id = p_doctor_id THEN
      RETURN QUERY
      SELECT v_existing.id, v_existing.token_no, v_existing.registered_at, v_existing.doctor_id, v_existing.status;
      RETURN;
    ELSE
      RAISE EXCEPTION 'request_id conflict: payload does not match original registration'
        USING ERRCODE = '23505';
    END IF;
  END IF;

  -- Lock order step 2: atomically upsert clinic-wide daily counter
  INSERT INTO private.daily_counters (service_date, last_no, updated_at)
  VALUES (v_service_date, 1, v_now)
  ON CONFLICT (service_date) DO UPDATE
    SET last_no = private.daily_counters.last_no + 1,
        updated_at = EXCLUDED.updated_at
  RETURNING private.daily_counters.last_no INTO v_token_no;

  -- Insert visit in the same transaction; failure rolls back counter
  INSERT INTO public.visits (
    service_date,
    token_no,
    doctor_id,
    patient_name,
    age,
    mobile,
    status,
    registered_at,
    registered_by,
    request_id
  )
  VALUES (
    v_service_date,
    v_token_no,
    p_doctor_id,
    v_name,
    p_age::smallint,
    v_mobile,
    'waiting',
    v_now,
    v_uid,
    p_request_id
  )
  RETURNING id, public.visits.registered_at, public.visits.status
    INTO v_inserted_id, v_inserted_at, v_inserted_status;

  RETURN QUERY
  SELECT v_inserted_id, v_token_no, v_inserted_at, p_doctor_id, v_inserted_status;
END;
$$;

-- ----------------------------------------------------------------------------
-- 2. private.call_next() — Doctor FIFO call next with doctor row lock
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION private.call_next()
RETURNS TABLE (
  outcome text,
  visit_id uuid,
  token_no bigint,
  patient_name text,
  age smallint,
  mobile text,
  registered_at timestamptz,
  called_at timestamptz
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_uid uuid;
  v_role text;
  v_doctor_id uuid;
  v_doctor_active boolean;
  v_now timestamptz;
  v_service_date date;
  v_serving public.visits%ROWTYPE;
  v_next public.visits%ROWTYPE;
  v_called_at timestamptz;
BEGIN
  v_uid := auth.uid();
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required' USING ERRCODE = '42501';
  END IF;

  -- Lock order step 1: lock authenticated doctor profile FOR UPDATE to prevent
  -- concurrent role/doctor reassignment races during call_next.
  SELECT p.role, p.doctor_id
    INTO v_role, v_doctor_id
    FROM public.profiles AS p
   WHERE p.id = v_uid
     FOR UPDATE;

  IF NOT FOUND OR v_role <> 'doctor' OR v_doctor_id IS NULL THEN
    RAISE EXCEPTION 'Only authorized doctors may call the next patient'
      USING ERRCODE = '42501';
  END IF;

  -- Lock order step 2: lock own doctor row FOR UPDATE to serialize Call next / Done
  SELECT d.active
    INTO v_doctor_active
    FROM public.doctors AS d
   WHERE d.id = v_doctor_id
     FOR UPDATE;

  IF NOT FOUND OR v_doctor_active IS NOT TRUE THEN
    RAISE EXCEPTION 'Assigned doctor is invalid or inactive' USING ERRCODE = '42501';
  END IF;

  v_now := pg_catalog.clock_timestamp();
  v_service_date := (v_now AT TIME ZONE 'Asia/Kolkata')::date;

  -- Recheck after lock: prevent a second serving visit for same doctor/day
  SELECT *
    INTO v_serving
    FROM public.visits AS v
   WHERE v.doctor_id = v_doctor_id
     AND v.service_date = v_service_date
     AND v.status = 'serving'
   LIMIT 1;

  IF FOUND THEN
    RETURN QUERY
    SELECT
      'already_serving'::text,
      v_serving.id,
      v_serving.token_no,
      v_serving.patient_name,
      v_serving.age,
      v_serving.mobile,
      v_serving.registered_at,
      v_serving.called_at;
    RETURN;
  END IF;

  -- Lock order step 2: deterministic FIFO earliest waiting token FOR UPDATE
  SELECT *
    INTO v_next
    FROM public.visits AS v
   WHERE v.doctor_id = v_doctor_id
     AND v.service_date = v_service_date
     AND v.status = 'waiting'
   ORDER BY v.token_no ASC
   LIMIT 1
     FOR UPDATE;

  IF NOT FOUND THEN
    RETURN QUERY
    SELECT
      'empty'::text,
      NULL::uuid,
      NULL::bigint,
      NULL::text,
      NULL::smallint,
      NULL::text,
      NULL::timestamptz,
      NULL::timestamptz;
    RETURN;
  END IF;

  v_called_at := GREATEST(pg_catalog.clock_timestamp(), v_next.registered_at);

  UPDATE public.visits AS v
     SET status = 'serving',
         called_at = v_called_at
   WHERE v.id = v_next.id;

  RETURN QUERY
  SELECT
    'called'::text,
    v_next.id,
    v_next.token_no,
    v_next.patient_name,
    v_next.age,
    v_next.mobile,
    v_next.registered_at,
    v_called_at;
END;
$$;

-- ----------------------------------------------------------------------------
-- 3. private.complete_visit(p_visit_id) — Doctor completion of exact serving visit
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION private.complete_visit(p_visit_id uuid)
RETURNS TABLE (
  outcome text,
  visit_id uuid,
  token_no bigint,
  completed_at timestamptz
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_uid uuid;
  v_role text;
  v_doctor_id uuid;
  v_doctor_active boolean;
  v_now timestamptz;
  v_service_date date;
  v_visit public.visits%ROWTYPE;
  v_completed_at timestamptz;
BEGIN
  v_uid := auth.uid();
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required' USING ERRCODE = '42501';
  END IF;

  IF p_visit_id IS NULL THEN
    RAISE EXCEPTION 'visit_id is required' USING ERRCODE = '22023';
  END IF;

  -- Lock order step 1: lock authenticated doctor profile FOR UPDATE
  SELECT p.role, p.doctor_id
    INTO v_role, v_doctor_id
    FROM public.profiles AS p
   WHERE p.id = v_uid
     FOR UPDATE;

  IF NOT FOUND OR v_role <> 'doctor' OR v_doctor_id IS NULL THEN
    RAISE EXCEPTION 'Only authorized doctors may complete visits'
      USING ERRCODE = '42501';
  END IF;

  -- Lock order step 2: lock own doctor row FOR UPDATE
  SELECT d.active
    INTO v_doctor_active
    FROM public.doctors AS d
   WHERE d.id = v_doctor_id
     FOR UPDATE;

  IF NOT FOUND OR v_doctor_active IS NOT TRUE THEN
    RAISE EXCEPTION 'Assigned doctor is invalid or inactive' USING ERRCODE = '42501';
  END IF;

  v_now := pg_catalog.clock_timestamp();
  v_service_date := (v_now AT TIME ZONE 'Asia/Kolkata')::date;

  -- Lock order step 2: lock target visit scoped to own doctor + today's IST date
  SELECT *
    INTO v_visit
    FROM public.visits AS v
   WHERE v.id = p_visit_id
     AND v.doctor_id = v_doctor_id
     AND v.service_date = v_service_date
     FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Visit not found for your active queue today'
      USING ERRCODE = 'P0002';
  END IF;

  IF v_visit.status = 'completed' THEN
    RETURN QUERY
    SELECT 'already_completed'::text, v_visit.id, v_visit.token_no, v_visit.completed_at;
    RETURN;
  END IF;

  IF v_visit.status <> 'serving' THEN
    RAISE EXCEPTION 'Only the currently serving visit can be completed'
      USING ERRCODE = 'P0001';
  END IF;

  v_completed_at := GREATEST(pg_catalog.clock_timestamp(), v_visit.called_at);

  UPDATE public.visits AS v
     SET status = 'completed',
         completed_at = v_completed_at
   WHERE v.id = v_visit.id;

  RETURN QUERY
  SELECT 'completed'::text, v_visit.id, v_visit.token_no, v_completed_at;
END;
$$;

-- ----------------------------------------------------------------------------
-- 4. private.get_public_queue() — Safe number-only waiting-room projection
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION private.get_public_queue()
RETURNS TABLE (
  doctor_label text,
  current_token bigint,
  next_tokens bigint[]
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_service_date date;
BEGIN
  v_service_date := (pg_catalog.clock_timestamp() AT TIME ZONE 'Asia/Kolkata')::date;

  RETURN QUERY
  SELECT
    d.display_label AS doctor_label,
    (
      SELECT v.token_no
        FROM public.visits AS v
       WHERE v.doctor_id = d.id
         AND v.service_date = v_service_date
         AND v.status = 'serving'
       LIMIT 1
    ) AS current_token,
    COALESCE(
      ARRAY(
        SELECT v.token_no
          FROM public.visits AS v
         WHERE v.doctor_id = d.id
           AND v.service_date = v_service_date
           AND v.status = 'waiting'
         ORDER BY v.token_no ASC
         LIMIT 3
      ),
      ARRAY[]::bigint[]
    ) AS next_tokens
  FROM public.doctors AS d
  WHERE d.active = true
  ORDER BY d.display_label ASC;
END;
$$;

-- ----------------------------------------------------------------------------
-- 5. Thin public SECURITY INVOKER wrappers exposed via PostgREST
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.register_visit(
  p_patient_name text,
  p_age integer,
  p_mobile text,
  p_doctor_id uuid,
  p_request_id uuid
)
RETURNS TABLE (
  visit_id uuid,
  token_no bigint,
  registered_at timestamptz,
  doctor_id uuid,
  status text
)
LANGUAGE sql
SECURITY INVOKER
SET search_path = ''
AS $$
  SELECT r.visit_id, r.token_no, r.registered_at, r.doctor_id, r.status
  FROM private.register_visit(p_patient_name, p_age, p_mobile, p_doctor_id, p_request_id) AS r;
$$;

CREATE OR REPLACE FUNCTION public.call_next()
RETURNS TABLE (
  outcome text,
  visit_id uuid,
  token_no bigint,
  patient_name text,
  age smallint,
  mobile text,
  registered_at timestamptz,
  called_at timestamptz
)
LANGUAGE sql
SECURITY INVOKER
SET search_path = ''
AS $$
  SELECT c.outcome, c.visit_id, c.token_no, c.patient_name, c.age, c.mobile, c.registered_at, c.called_at
  FROM private.call_next() AS c;
$$;

CREATE OR REPLACE FUNCTION public.complete_visit(p_visit_id uuid)
RETURNS TABLE (
  outcome text,
  visit_id uuid,
  token_no bigint,
  completed_at timestamptz
)
LANGUAGE sql
SECURITY INVOKER
SET search_path = ''
AS $$
  SELECT c.outcome, c.visit_id, c.token_no, c.completed_at
  FROM private.complete_visit(p_visit_id) AS c;
$$;

CREATE OR REPLACE FUNCTION public.get_public_queue()
RETURNS TABLE (
  doctor_label text,
  current_token bigint,
  next_tokens bigint[]
)
LANGUAGE sql
SECURITY INVOKER
SET search_path = ''
AS $$
  SELECT q.doctor_label, q.current_token, q.next_tokens
  FROM private.get_public_queue() AS q;
$$;

-- ----------------------------------------------------------------------------
-- 6. Explicit Privilege Hardening (in the same transaction)
-- ----------------------------------------------------------------------------
-- Schema USAGE allows SECURITY INVOKER wrappers to resolve private.* functions.
-- No table privileges exist in private for anon or authenticated.
GRANT USAGE ON SCHEMA private TO anon, authenticated;

-- Revoke default PUBLIC / anon / authenticated execution on exact signatures
REVOKE ALL ON FUNCTION private.register_visit(text, integer, text, uuid, uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION private.call_next() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION private.complete_visit(uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION private.get_public_queue() FROM PUBLIC, anon, authenticated;

REVOKE ALL ON FUNCTION public.register_visit(text, integer, text, uuid, uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.call_next() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.complete_visit(uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.get_public_queue() FROM PUBLIC, anon, authenticated;

-- Staff RPCs: authenticated only (role checked inside private.* SECURITY DEFINER)
GRANT EXECUTE ON FUNCTION private.register_visit(text, integer, text, uuid, uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.register_visit(text, integer, text, uuid, uuid) TO authenticated;

GRANT EXECUTE ON FUNCTION private.call_next() TO authenticated;
GRANT EXECUTE ON FUNCTION public.call_next() TO authenticated;

GRANT EXECUTE ON FUNCTION private.complete_visit(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.complete_visit(uuid) TO authenticated;

-- Public waiting-room snapshot: anon + authenticated
GRANT EXECUTE ON FUNCTION private.get_public_queue() TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_public_queue() TO anon, authenticated;

COMMIT;

