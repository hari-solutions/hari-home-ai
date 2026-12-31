# Database & Multi-Tenant Isolation

- Engine: **PostgreSQL 17**
- Primary keys: UUID (`@default(uuid()) @db.Uuid`)
- Schema: `database/prisma/schema.prisma`
- Tenant isolation: Every household-owned table carries `household_id` (`@map("household_id")`) and is protected by PostgreSQL Row-Level Security in `database/policies/rls.sql`.
- Per-transaction context requirement: `SET LOCAL app.current_household_id = '<uuid>';`
- Tables default-deny if `app.current_household_id` is unset or empty.

