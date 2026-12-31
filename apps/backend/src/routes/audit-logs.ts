import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import type { PrismaClient } from "@prisma/client";
import { API_ROUTES, type AuditLogDTO } from "@hari-home-ai/api-contracts";
import { paginationQuerySchema } from "@hari-home-ai/validation";
import { requireRole } from "../plugins/auth.js";
import { withHouseholdContext } from "../lib/prisma.js";
import { ForbiddenError, ValidationError } from "../lib/errors.js";

export async function registerAuditLogRoutes(
  app: FastifyInstance,
  prisma: PrismaClient,
  requireAuth: (request: FastifyRequest, reply: FastifyReply) => Promise<void>,
): Promise<void> {
  app.get(API_ROUTES.auditLogs.root, { preHandler: [requireAuth] }, async (request) => {
    requireRole(request, ["OWNER", "ADMIN"]);
    const householdId = request.authUser?.hid;
    if (!householdId) throw new ForbiddenError("No active household selected.");

    const query = paginationQuerySchema.safeParse(request.query ?? {});
    if (!query.success) throw new ValidationError("Invalid pagination query.");

    const rows = await withHouseholdContext(prisma, householdId, async (tx) =>
      tx.auditLog.findMany({
        where: { householdId },
        orderBy: { createdAt: "desc" },
        take: query.data.limit + 1,
        ...(query.data.cursor ? { cursor: { id: query.data.cursor }, skip: 1 } : {}),
      }),
    );

    const hasMore = rows.length > query.data.limit;
    const page = hasMore ? rows.slice(0, query.data.limit) : rows;
    const items: AuditLogDTO[] = page.map((entry) => ({
      id: entry.id,
      actorUserId: entry.actorUserId,
      action: entry.action,
      resource: entry.resource,
      resourceId: entry.resourceId,
      createdAt: entry.createdAt.toISOString(),
    }));

    return {
      data: {
        items,
        nextCursor: hasMore ? items[items.length - 1]!.id : null,
        hasMore,
      },
    };
  });
}

