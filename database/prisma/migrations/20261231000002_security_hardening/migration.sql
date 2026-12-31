-- AlterTable
ALTER TABLE "memory_items" ADD COLUMN IF NOT EXISTS "owner_user_id" UUID;

-- CreateIndex
CREATE INDEX IF NOT EXISTS "memory_items_household_id_owner_user_id_idx" ON "memory_items"("household_id", "owner_user_id");

-- AddForeignKey
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'memory_items_owner_user_id_fkey') THEN
    ALTER TABLE "memory_items" ADD CONSTRAINT "memory_items_owner_user_id_fkey"
      FOREIGN KEY ("owner_user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;


-- ==============================================================================
-- Hari Home AI — PostgreSQL 17 Row-Level Security (RLS) Policies
--
-- Idempotent: safe to re-run. Shipped inside Prisma migration
-- 20261231000002_security_hardening; keep both in sync.
--
-- Application transactions MUST set the tenant (and optionally user) context:
--   SELECT set_config('app.current_household_id', '<household-uuid>', true);
--   SELECT set_config('app.current_user_id',      '<user-uuid>',      true);
--
-- Tables are default-deny when app.current_household_id is unset or empty.
-- ==============================================================================

CREATE OR REPLACE FUNCTION app_current_household_id() RETURNS uuid AS $$
  SELECT NULLIF(current_setting('app.current_household_id', true), '')::uuid;
$$ LANGUAGE sql STABLE;

CREATE OR REPLACE FUNCTION app_current_user_id() RETURNS uuid AS $$
  SELECT NULLIF(current_setting('app.current_user_id', true), '')::uuid;
$$ LANGUAGE sql STABLE;

-- Standard household isolation for every household-scoped table.
DO $$
DECLARE
  t text;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'devices', 'conversations', 'messages', 'emergency_contacts', 'emergency_events',
    'notifications', 'media_assets', 'ai_inference_nodes', 'inference_jobs', 'audit_logs'
  ] LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('ALTER TABLE %I FORCE ROW LEVEL SECURITY', t);
    EXECUTE format('DROP POLICY IF EXISTS %I ON %I', t || '_isolation', t);
    EXECUTE format(
      'CREATE POLICY %I ON %I USING (household_id = app_current_household_id()) '
      'WITH CHECK (household_id = app_current_household_id())',
      t || '_isolation', t
    );
  END LOOP;
END $$;

-- household_members: a user may READ their own memberships (login, refresh,
-- household switcher) via app.current_user_id; all writes and cross-member
-- reads stay locked to app.current_household_id.
ALTER TABLE household_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE household_members FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS household_members_isolation ON household_members;
DROP POLICY IF EXISTS household_members_select ON household_members;
DROP POLICY IF EXISTS household_members_write ON household_members;
CREATE POLICY household_members_select ON household_members
  FOR SELECT
  USING (household_id = app_current_household_id() OR "userId" = app_current_user_id());
CREATE POLICY household_members_write ON household_members
  FOR ALL
  USING (household_id = app_current_household_id())
  WITH CHECK (household_id = app_current_household_id());

-- memory_items: household isolation PLUS personal items visible only to their owner.
ALTER TABLE memory_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE memory_items FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS memory_items_isolation ON memory_items;
CREATE POLICY memory_items_isolation ON memory_items
  USING (
    household_id = app_current_household_id()
    AND (scope <> 'personal' OR owner_user_id = app_current_user_id())
  )
  WITH CHECK (
    household_id = app_current_household_id()
    AND (scope <> 'personal' OR owner_user_id = app_current_user_id())
  );

-- AI node authentication: resolve a node by token hash BEFORE any household
-- context exists. SECURITY DEFINER (owned by the migration role) so the lookup
-- is not blocked by RLS; it returns only the node id and its household id.
CREATE OR REPLACE FUNCTION hari_ai_node_by_token_hash(p_token_hash text)
RETURNS TABLE (node_id uuid, node_household_id uuid)
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT n.id, n.household_id
  FROM ai_inference_nodes n
  WHERE n."tokenHash" = p_token_hash
  LIMIT 1;
$$;
REVOKE ALL ON FUNCTION hari_ai_node_by_token_hash(text) FROM PUBLIC;

-- ==============================================================================
-- Least-privilege runtime role for the backend (idempotent).
-- The role is created NOLOGIN here; operators set its password out-of-band:
--   ALTER ROLE hari_runtime LOGIN PASSWORD '<secret>';
-- ==============================================================================

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'hari_runtime') THEN
    CREATE ROLE hari_runtime NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOBYPASSRLS;
  END IF;
  EXECUTE format('GRANT CONNECT ON DATABASE %I TO hari_runtime', current_database());
END $$;

GRANT USAGE ON SCHEMA public TO hari_runtime;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO hari_runtime;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO hari_runtime;

-- Future tables/sequences created by the migration role are granted automatically.
ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO hari_runtime;
ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT USAGE, SELECT ON SEQUENCES TO hari_runtime;

-- The runtime role must never touch migration history.
DO $$
BEGIN
  IF to_regclass('public._prisma_migrations') IS NOT NULL THEN
    REVOKE ALL ON TABLE public._prisma_migrations FROM hari_runtime;
  END IF;
END $$;

GRANT EXECUTE ON FUNCTION hari_ai_node_by_token_hash(text) TO hari_runtime;

