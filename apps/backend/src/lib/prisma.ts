import { Prisma, PrismaClient } from "@prisma/client";

export type PrismaTx = Prisma.TransactionClient;

export function createPrismaClient(databaseUrl: string): PrismaClient {
  return new PrismaClient({
    datasources: {
      db: { url: databaseUrl },
    },
    log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
  });
}

/**
 * Executes a callback inside a PostgreSQL transaction with the tenant context
 * set via parameterized `set_config(..., true)` so Row-Level Security policies
 * strictly isolate all queries to the given household (and optional user for
 * personal-scoped records).
 */
export async function withHouseholdContext<T>(
  prisma: PrismaClient,
  householdId: string,
  fn: (tx: PrismaTx) => Promise<T>,
  userId?: string,
): Promise<T> {
  return prisma.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT set_config('app.current_household_id', ${householdId}, true)`;
    if (userId) {
      await tx.$executeRaw`SELECT set_config('app.current_user_id', ${userId}, true)`;
    }
    return fn(tx);
  });
}

export async function probeDatabase(prisma: PrismaClient): Promise<boolean> {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return true;
  } catch {
    return false;
  }
}
