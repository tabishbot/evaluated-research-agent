-- ============================================
-- Migration: Least-privilege grants for service_role
-- Run this in Supabase SQL Editor (Dashboard → SQL Editor → New Query)
-- ============================================
--
-- Background:
--   Earlier setup ran `GRANT ALL ON <table> TO service_role` so the server-side
--   service client (which bypasses RLS in the streaming context where cookies
--   aren't available) could read/write these tables.
--
--   `ALL` also grants TRUNCATE, REFERENCES, and TRIGGER — privileges the
--   application code never uses. This migration tightens the grants to exactly
--   the four DML operations the app performs (SELECT, INSERT, UPDATE, DELETE),
--   following the principle of least privilege.
--
-- Risk / impact:
--   Low. The service-role key is server-only and never shipped to the client.
--   This is defense-in-depth hygiene, not a fix for a live hole. The app keeps
--   working unchanged after running this — it only ever does CRUD on these
--   tables. RLS still governs the anon/authenticated roles as before; this only
--   affects the service_role's table-level privileges.
--
-- Idempotent: REVOKE + GRANT can be re-run safely.
-- ============================================

DO $$
DECLARE
  t text;
  app_tables text[] := ARRAY[
    'profiles',
    'conversations',
    'messages',
    'memories',
    'traces',
    'eval_results',
    'knowledge_docs',
    'feedback',
    'retrieval_tests'
  ];
BEGIN
  FOREACH t IN ARRAY app_tables LOOP
    -- Only touch tables that actually exist (retrieval_tests etc. may not be
    -- present in every environment).
    IF EXISTS (
      SELECT 1 FROM information_schema.tables
      WHERE table_schema = 'public' AND table_name = t
    ) THEN
      EXECUTE format('REVOKE ALL ON public.%I FROM service_role;', t);
      EXECUTE format('GRANT SELECT, INSERT, UPDATE, DELETE ON public.%I TO service_role;', t);
    END IF;
  END LOOP;
END $$;

-- Verify (optional): list service_role's remaining table privileges.
-- SELECT table_name, privilege_type
-- FROM information_schema.role_table_grants
-- WHERE grantee = 'service_role' AND table_schema = 'public'
-- ORDER BY table_name, privilege_type;
