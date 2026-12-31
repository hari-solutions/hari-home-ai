import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import type { PrismaClient } from "@prisma/client";
import { API_ROUTES, type RoutineDTO } from "@hari-home-ai/api-contracts";
import {
  createRoutineSchema,
  routineIdParamSchema,
  updateRoutineSchema,
} from "@hari-home-ai/validation";
import { withHouseholdContext } from "../lib/prisma.js";
import { requireRole } from "../plugins/auth.js";
import { ForbiddenError, NotFoundError, ValidationError } from "../lib/errors.js";

function toDto(row: {
  id: string;
  name: string;
  scheduleTime: string;
  repeatRule: string;
  actionSummary: string;
  isActive: boolean;
  lastRunAt: Date | null;
  createdAt: Date;
}): RoutineDTO {
  return {
    id: row.id,
    name: row.name,
    scheduleTime: row.scheduleTime,
    repeatRule: row.repeatRule as RoutineDTO["repeatRule"],
    actionSummary: row.actionSummary,
    isActive: row.isActive,
    lastRunAt: row.lastRunAt?.toISOString() ?? null,
    createdAt: row.createdAt.toISOString(),
  };
}

export async function registerRoutineRoutes(
  app: FastifyInstance,
  prisma: PrismaClient,
  requireAuth: (request: FastifyRequest, reply: FastifyReply) => Promise<void>,
): Promise<void> {
  app.get(API_ROUTES.routines.root, { preHandler: [requireAuth] }, async (request) => {
    const householdId = request.authUser?.hid;
    if (!householdId) throw new ForbiddenError("No active household selected.");

    const rows = await withHouseholdContext(prisma, householdId, async (tx) =>
      tx.routine.findMany({
        where: { householdId },
        orderBy: [{ scheduleTime: "asc" }, { createdAt: "desc" }],
      }),
    );
    return { data: rows.map(toDto) };
  });

  app.post(API_ROUTES.routines.root, { preHandler: [requireAuth] }, async (request, reply) => {
    requireRole(request, ["OWNER", "ADMIN", "ADULT"]);
    const householdId = request.authUser?.hid;
    if (!householdId) throw new ForbiddenError("No active household selected.");

    const parsed = createRoutineSchema.safeParse(request.body);
    if (!parsed.success) {
      throw new ValidationError(parsed.error.issues.map((i) => i.message).join("; "));
    }

    const created = await withHouseholdContext(prisma, householdId, async (tx) =>
      tx.routine.create({
        data: {
          householdId,
          createdById: request.authUser!.sub,
          name: parsed.data.name,
          scheduleTime: parsed.data.scheduleTime,
          repeatRule: parsed.data.repeatRule,
          actionSummary: parsed.data.actionSummary,
        },
      }),
    );
    return reply.status(201).send({ data: toDto(created) });
  });

  app.patch(
    `${API_ROUTES.routines.root}/:routineId`,
    { preHandler: [requireAuth] },
    async (request) => {
      requireRole(request, ["OWNER", "ADMIN", "ADULT"]);
      const householdId = request.authUser?.hid;
      if (!householdId) throw new ForbiddenError("No active household selected.");

      const params = routineIdParamSchema.safeParse(request.params);
      if (!params.success) throw new ValidationError("Invalid routine ID.");

      const parsed = updateRoutineSchema.safeParse(request.body ?? {});
      if (!parsed.success) {
        throw new ValidationError(parsed.error.issues.map((i) => i.message).join("; "));
      }

      const updated = await withHouseholdContext(prisma, householdId, async (tx) => {
        const existing = await tx.routine.findFirst({
          where: { id: params.data.routineId, householdId },
        });
        if (!existing) return null;

        return tx.routine.update({
          where: { id: existing.id },
          data: {
            ...(parsed.data.name !== undefined ? { name: parsed.data.name } : {}),
            ...(parsed.data.scheduleTime !== undefined
              ? { scheduleTime: parsed.data.scheduleTime }
              : {}),
            ...(parsed.data.repeatRule !== undefined ? { repeatRule: parsed.data.repeatRule } : {}),
            ...(parsed.data.actionSummary !== undefined
              ? { actionSummary: parsed.data.actionSummary }
              : {}),
            ...(parsed.data.isActive !== undefined ? { isActive: parsed.data.isActive } : {}),
          },
        });
      });

      if (!updated) throw new NotFoundError("Routine not found.");
      return { data: toDto(updated) };
    },
  );

  app.delete(
    `${API_ROUTES.routines.root}/:routineId`,
    { preHandler: [requireAuth] },
    async (request, reply) => {
      requireRole(request, ["OWNER", "ADMIN", "ADULT"]);
      const householdId = request.authUser?.hid;
      if (!householdId) throw new ForbiddenError("No active household selected.");

      const params = routineIdParamSchema.safeParse(request.params);
      if (!params.success) throw new ValidationError("Invalid routine ID.");

      const deleted = await withHouseholdContext(prisma, householdId, async (tx) => {
        const res = await tx.routine.deleteMany({
          where: { id: params.data.routineId, householdId },
        });
        return res.count > 0;
      });
      if (!deleted) throw new NotFoundError("Routine not found.");
      return reply.status(204).send();
    },
  );
}

