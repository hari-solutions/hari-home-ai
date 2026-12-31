-- CreateTable
CREATE TABLE IF NOT EXISTS "routines" (
    "id" UUID NOT NULL,
    "household_id" UUID NOT NULL,
    "created_by_id" UUID NOT NULL,
    "name" VARCHAR(120) NOT NULL,
    "schedule_time" VARCHAR(16) NOT NULL,
    "repeat_rule" VARCHAR(32) NOT NULL DEFAULT 'Daily',
    "action_summary" VARCHAR(240) NOT NULL DEFAULT 'Voice reminder',
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "last_run_at" TIMESTAMPTZ(6),
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "routines_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "routines_household_id_is_active_idx" ON "routines"("household_id", "is_active");

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'routines_household_id_fkey') THEN
    ALTER TABLE "routines" ADD CONSTRAINT "routines_household_id_fkey"
      FOREIGN KEY ("household_id") REFERENCES "households"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;

ALTER TABLE routines ENABLE ROW LEVEL SECURITY;
ALTER TABLE routines FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS routines_isolation ON routines;
CREATE POLICY routines_isolation ON routines
  USING (household_id = app_current_household_id())
  WITH CHECK (household_id = app_current_household_id());

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE routines TO hari_runtime;

