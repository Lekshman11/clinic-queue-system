-- ============================================================================
-- ClinicFlow (Option A) — Read-Only Postflight Database Verification
-- ============================================================================
-- Run these read-only queries in Supabase SQL Editor AFTER applying:
--   0001 -> 0002 -> 0003 -> seed/01_doctors.sql
--
-- Also manually verify in Supabase Dashboard -> Project Settings -> Data API
-- that `private` is NOT listed in "Exposed schemas".
-- ============================================================================

-- 1. Expected tables and columns
SELECT table_schema,
       table_name,
       column_name,
       data_type,
       is_nullable
FROM information_schema.columns
WHERE (table_schema = 'public' AND table_name IN ('doctors', 'profiles', 'visits'))
   OR (table_schema = 'private' AND table_name = 'daily_counters')
ORDER BY table_schema, table_name, ordinal_position;

-- 2. Enabled RLS on all four tables
SELECT n.nspname AS schema_name,
       c.relname AS table_name,
       c.relrowsecurity AS rls_enabled,
       c.relforcerowsecurity AS force_rls
FROM pg_class AS c
JOIN pg_namespace AS n ON n.oid = c.relnamespace
WHERE (n.nspname = 'public' AND c.relname IN ('doctors', 'profiles', 'visits'))
   OR (n.nspname = 'private' AND c.relname = 'daily_counters')
ORDER BY schema_name, table_name;

-- 3. Installed RLS policies
SELECT schemaname,
       tablename,
       policyname,
       permissive,
       roles,
       cmd,
       qual
FROM pg_policies
WHERE schemaname IN ('public', 'private')
ORDER BY schemaname, tablename, policyname;

-- 4. Unique constraints, check constraints, and indexes
SELECT n.nspname AS schema_name,
       t.relname AS table_name,
       i.relname AS index_name,
       ix.indisunique AS is_unique,
       pg_get_indexdef(ix.indexrelid) AS index_definition
FROM pg_index AS ix
JOIN pg_class AS t ON t.oid = ix.indrelid
JOIN pg_class AS i ON i.oid = ix.indexrelid
JOIN pg_namespace AS n ON n.oid = t.relnamespace
WHERE (n.nspname = 'public' AND t.relname IN ('doctors', 'profiles', 'visits'))
   OR (n.nspname = 'private' AND t.relname = 'daily_counters')
ORDER BY schema_name, table_name, index_name;

-- 5. Effective SELECT / INSERT / UPDATE / DELETE privileges for anon & authenticated
SELECT table_schema,
       table_name,
       role_name,
       has_table_privilege(role_name, format('%I.%I', table_schema, table_name), 'SELECT') AS can_select,
       has_table_privilege(role_name, format('%I.%I', table_schema, table_name), 'INSERT') AS can_insert,
       has_table_privilege(role_name, format('%I.%I', table_schema, table_name), 'UPDATE') AS can_update,
       has_table_privilege(role_name, format('%I.%I', table_schema, table_name), 'DELETE') AS can_delete
FROM (
  VALUES
    ('public', 'doctors'),
    ('public', 'profiles'),
    ('public', 'visits'),
    ('private', 'daily_counters')
) AS tbl(table_schema, table_name)
CROSS JOIN (VALUES ('anon'), ('authenticated')) AS r(role_name)
ORDER BY table_schema, table_name, role_name;

-- 6. Effective EXECUTE privileges on exact RPC signatures
WITH target_procs AS (
    SELECT
        n.nspname || '.' || p.proname || '(' ||
        pg_get_function_identity_arguments(p.oid) ||
        ')' AS sig,
        p.oid
    FROM pg_proc AS p
    JOIN pg_namespace AS n
        ON n.oid = p.pronamespace
    WHERE n.nspname IN ('public', 'private')
    AND p.proname IN (
        'register_visit',
        'call_next',
        'complete_visit',
        'get_public_queue'
    )
)
SELECT
    tp.sig,
    has_function_privilege(
        'anon', tp.oid, 'EXECUTE'
    ) AS anon_execute,
    has_function_privilege(
        'authenticated', tp.oid, 'EXECUTE'
    ) AS authenticated_execute
FROM target_procs AS tp
ORDER BY tp.sig;

-- 7. Function ownership, SECURITY DEFINER/INVOKER, and search_path
SELECT n.nspname AS schema_name,
       p.proname AS function_name,
       pg_get_function_identity_arguments(p.oid) AS args,
       pg_get_userbyid(p.proowner) AS owner_name,
       p.prosecdef AS is_security_definer,
       p.proconfig AS function_config
FROM pg_proc AS p
JOIN pg_namespace AS n ON n.oid = p.pronamespace
WHERE n.nspname IN ('public', 'private')
  AND p.proname IN ('register_visit', 'call_next', 'complete_visit', 'get_public_queue')
ORDER BY n.nspname, p.proname;

-- 8. Realtime publication exclusion (should return 0 rows for ClinicFlow tables)
SELECT pubname, schemaname, tablename
FROM pg_publication_tables
WHERE pubname = 'supabase_realtime'
  AND tablename IN ('doctors', 'profiles', 'visits', 'daily_counters')
ORDER BY schemaname, tablename;

-- 9. Doctor seed records
SELECT id, display_label, active, created_at
FROM public.doctors
ORDER BY display_label;

-- 10. Empty public snapshot after initial seeding (both active doctors, null current, empty array)
SELECT doctor_label, current_token, next_tokens
FROM public.get_public_queue();

