-- ==============================================================================
-- Hari Home AI — Automated PostgreSQL 17 RLS Isolation Verification Script
--
-- Run as a NON-SUPERUSER application role against a staging/test database AFTER
-- running Prisma migrations and applying database/policies/rls.sql.
-- Everything runs inside a transaction that rolls back cleanly.
-- ==============================================================================

BEGIN;

DO $$
DECLARE
  h1 uuid := gen_random_uuid();
  h2 uuid := gen_random_uuid();
  u1 uuid := gen_random_uuid();
  visible_count integer;
BEGIN
  INSERT INTO users (id, email, "passwordHash", "displayName", "preferredLocale", "isActive", "createdAt", "updatedAt")
  VALUES (u1, 'rls-test@example.com', 'not-a-real-hash', 'RLS Tester', 'en-IN', true, now(), now());

  INSERT INTO households (id, name, "defaultLocale", timezone, settings, "createdAt", "updatedAt")
  VALUES
    (h1, 'Household One', 'en-IN', 'Asia/Kolkata', '{}'::jsonb, now(), now()),
    (h2, 'Household Two', 'en-IN', 'Asia/Kolkata', '{}'::jsonb, now(), now());

  PERFORM set_config('app.current_household_id', h1::text, true);
  INSERT INTO household_members (id, household_id, "userId", role, "joinedAt")
  VALUES (gen_random_uuid(), h1, u1, 'OWNER', now());

  -- Switch tenant context to Household Two and verify zero leakage from Household One.
  PERFORM set_config('app.current_household_id', h2::text, true);
  SELECT count(*) INTO visible_count FROM household_members WHERE household_id = h1;
  IF visible_count <> 0 THEN
    RAISE EXCEPTION 'RLS VIOLATION: Household Two read % rows from Household One', visible_count;
  END IF;

  -- Unset tenant context and verify default-deny.
  PERFORM set_config('app.current_household_id', '', true);
  SELECT count(*) INTO visible_count FROM household_members;
  IF visible_count <> 0 THEN
    RAISE EXCEPTION 'RLS VIOLATION: Empty tenant context read % rows', visible_count;
  END IF;

  RAISE NOTICE 'RLS isolation check passed.';
END $$;

ROLLBACK;

