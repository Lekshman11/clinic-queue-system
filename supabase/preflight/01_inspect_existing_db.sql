-- ============================================================================
-- ClinicFlow (Option A) — Read-Only Preflight Inspection
-- ============================================================================
-- Run these read-only queries in Supabase SQL Editor BEFORE applying
-- migrations 0001..0003 to inspect existing schemas, objects, and privileges.
-- ============================================================================

-- 1. Existing non-system schemas and owners
SELECT n.nspname AS schema_name,
       pg_get_userbyid(n.nspowner) AS owner_name
FROM pg_namespace AS n
WHERE n.nspname NOT LIKE 'pg_%'
  AND n.nspname <> 'information_schema'
ORDER BY n.nspname;

-- 2. Existing tables in public and private (plus conflicting names)
SELECT t.schemaname,
       t.tablename,
       t.tableowner,
       t.rowsecurity
FROM pg_tables AS t
WHERE t.schemaname IN ('public', 'private')
   OR t.tablename IN ('doctors', 'profiles', 'daily_counters', 'visits')
ORDER BY t.schemaname, t.tablename;

-- 3. Existing functions in public and private (ownership, SECURITY DEFINER, search_path)
SELECT n.nspname AS schema_name,
       p.proname AS function_name,
       pg_get_function_identity_arguments(p.oid) AS args,
       pg_get_userbyid(p.proowner) AS owner_name,
       p.prosecdef AS is_security_definer,
       p.proconfig AS function_config
FROM pg_proc AS p
JOIN pg_namespace AS n ON n.oid = p.pronamespace
WHERE n.nspname IN ('public', 'private')
ORDER BY n.nspname, p.proname;

-- 4. Existing table privileges for PUBLIC, anon, and authenticated in public/private
SELECT table_schema,
       table_name,
       grantee,
       privilege_type
FROM information_schema.role_table_grants
WHERE table_schema IN ('public', 'private')
  AND grantee IN ('PUBLIC', 'anon', 'authenticated')
ORDER BY table_schema, table_name, grantee, privilege_type;

-- 5. Existing default privileges (pg_default_acl) in public and private
SELECT pg_get_userbyid(d.defaclrole) AS owner_role,
       n.nspname AS schema_name,
       d.defaclobjtype AS object_type,
       d.defaclacl AS default_acl
FROM pg_default_acl AS d
LEFT JOIN pg_namespace AS n ON n.oid = d.defaclnamespace
WHERE n.nspname IN ('public', 'private') OR d.defaclnamespace = 0
ORDER BY schema_name, object_type;

-- 6. Tables currently published to supabase_realtime (visits must NOT appear)
SELECT pubname, schemaname, tablename
FROM pg_publication_tables
WHERE pubname = 'supabase_realtime'
ORDER BY schemaname, tablename;
