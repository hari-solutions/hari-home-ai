import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import type { PrismaClient } from "@prisma/client";
import { API_ROUTES, type MemoryItemDTO } from "@hari-home-ai/api-contracts";
import {
  type BackendEnv,
  createMemoryItemSchema,
  memoryIdParamSchema,
} from "@hari-home-ai/validation";
import { decryptField, encryptField, parseMasterKey } from "../lib/crypto.js";
import { withHouseholdContext } from "../lib/prisma.js";
import { ForbiddenError, NotFoundError, ValidationError } from "../lib/errors.js";
import { requireRole } from "../plugins/auth.js";

export async function registerMemoryRoutes(
  app: FastifyInstance,
  env: BackendEnv,
  prisma: PrismaClient,
  requireAuth: (request: FastifyRequest, reply: FastifyReply) => Promise<void>,
): Promise<void> {
  const masterKey = parseMasterKey(env.ENCRYPTION_MASTER_KEY_BASE64);

  app.get(API_ROUTES.memory.root, { preHandler: [requireAuth] }, async (request) => {
    const householdId = request.authUser?.hid;
    if (!householdId) throw new ForbiddenError("No active household selected.");

    const rows = await withHouseholdContext(
      prisma,
      householdId,
      async (tx) =>
        tx.memoryItem.findMany({
          where: { householdId },
          orderBy: { updatedAt: "desc" },
        }),
      request.authUser!.sub,
    );

    const items: MemoryItemDTO[] = rows.map((row) => ({
      id: row.id,
      scope: row.scope,
      key: row.key,
      value: decryptField(row.valueEnc, masterKey),
      expiresAt: row.expiresAt?.toISOString() ?? null,
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
    }));
    return { data: items };
  });

  app.post(API_ROUTES.memory.root, { preHandler: [requireAuth] }, async (request, reply) => {
    const householdId = request.authUser?.hid;
    if (!householdId) throw new ForbiddenError("No active household selected.");

    const parsed = createMemoryItemSchema.safeParse(request.body);
    if (!parsed.success) {
      throw new ValidationError(parsed.error.issues.map((i) => i.message).join("; "));
    }

    if (parsed.data.scope === "household") {
      requireRole(request, ["OWNER", "ADMIN", "ADULT"]);
    }

    const encryptedValue = encryptField(parsed.data.value, masterKey);
    const created = await withHouseholdContext(
      prisma,
      householdId,
      async (tx) => {
        const item = await tx.memoryItem.create({
          data: {
            householdId,
            scope: parsed.data.scope,
            ownerUserId: parsed.data.scope === "personal" ? request.authUser!.sub : null,
            key: parsed.data.key,
            valueEnc: encryptedValue,
            expiresAt: parsed.data.expiresAt ? new Date(parsed.data.expiresAt) : null,
          },
        });
        await tx.auditLog.create({
          data: {
            householdId,
            actorUserId: request.authUser!.sub,
            action: "memory.create",
            resource: "memory_item",
            resourceId: item.id,
          },
        });
        return item;
      },
      request.authUser!.sub,
    );

    const dto: MemoryItemDTO = {
      id: created.id,
      scope: created.scope,
      key: created.key,
      value: parsed.data.value,
      expiresAt: created.expiresAt?.toISOString() ?? null,
      createdAt: created.createdAt.toISOString(),
      updatedAt: created.updatedAt.toISOString(),
    };
    return reply.status(201).send({ data: dto });
  });

  app.delete(
    `${API_ROUTES.memory.root}/:memoryId`,
    { preHandler: [requireAuth] },
    async (request, reply) => {
      const householdId = request.authUser?.hid;
      if (!householdId) throw new ForbiddenError("No active household selected.");

      const params = memoryIdParamSchema.safeParse(request.params);
      if (!params.success) throw new ValidationError("Invalid memory item ID.");

      const deleted = await withHouseholdContext(
        prisma,
        householdId,
        async (tx) => {
          const existing = await tx.memoryItem.findFirst({
            where: { id: params.data.memoryId, householdId },
          });
          if (!existing) return false;
          if (existing.scope === "household") {
            requireRole(request, ["OWNER", "ADMIN", "ADULT"]);
          }
          const result = await tx.memoryItem.deleteMany({
            where: { id: params.data.memoryId, householdId },
          });
          if (result.count > 0) {
            await tx.auditLog.create({
              data: {
                householdId,
                actorUserId: request.authUser!.sub,
                action: "memory.delete",
                resource: "memory_item",
                resourceId: params.data.memoryId,
              },
            });
          }
          return result.count > 0;
        },
        request.authUser!.sub,
      );

      if (!deleted) throw new NotFoundError("Memory item not found.");
      return reply.status(204).send();
    },
  );
}

