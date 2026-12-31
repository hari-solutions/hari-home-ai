# Database Migrations

Prisma migrations live in this directory starting in Phase 1 (once a PostgreSQL 17 instance and healthy Node.js runtime are available).

Important conventions:

- Every migration must be backward-compatible where practical and reviewed before production rollout.
- After `prisma migrate deploy`, ensure `database/policies/rls.sql` is applied to any newly added household-scoped table.
- Note: Prisma maps camelCase fields to snake_case only when `@map` is specified. Align `rls.sql` column names with the final generated migration SQL in Phase 1 before enabling RLS in production.
