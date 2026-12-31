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

