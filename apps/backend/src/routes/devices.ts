import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import type { PrismaClient } from "@prisma/client";
import type { Redis } from "ioredis";
import { API_ROUTES, type DeviceDTO } from "@hari-home-ai/api-contracts";
import { type BackendEnv, deviceIdParamSchema } from "@hari-home-ai/validation";
import { withHouseholdContext } from "../lib/prisma.js";
import { ForbiddenError, NotFoundError, ValidationError } from "../lib/errors.js";
import { markSessionsRevoked } from "../plugins/auth.js";

export async function registerDeviceRoutes(
  app: FastifyInstance,
  env: BackendEnv,
  prisma: PrismaClient,
  requireAuth: (request: FastifyRequest, reply: FastifyReply) => Promise<void>,
  redis?: Redis,
): Promise<void> {
  app.get(API_ROUTES.devices.root, { preHandler: [requireAuth] }, async (request) => {
    const householdId = request.authUser!.hid;
    if (!householdId) {
      throw new ForbiddenError("No active household selected.");
    }

    const devices = await withHouseholdContext(prisma, householdId, async (tx) =>
      tx.device.findMany({
        where: { userId: request.authUser!.sub, householdId },
        orderBy: { createdAt: "desc" },
      }),
    );

    const items: DeviceDTO[] = devices.map((d) => ({
      id: d.id,
      householdId: d.householdId,
      name: d.name,
      platform: d.platform,
      lastSeenAt: d.lastSeenAt?.toISOString() ?? null,
      revokedAt: d.revokedAt?.toISOString() ?? null,
      createdAt: d.createdAt.toISOString(),
    }));
    return { data: items };
  });

  app.post(
    `${API_ROUTES.devices.root}/:deviceId/revoke`,
    { preHandler: [requireAuth] },
    async (request, reply) => {
      const params = deviceIdParamSchema.safeParse(request.params);
      if (!params.success) throw new ValidationError("Invalid device ID.");

      const householdId = request.authUser!.hid;
      if (!householdId) {
        throw new ForbiddenError("No active household selected.");
      }

      const revoked = await withHouseholdContext(prisma, householdId, async (tx) => {
        const device = await tx.device.findFirst({
          where: {
            id: params.data.deviceId,
            userId: request.authUser!.sub,
            householdId,
          },
        });
        if (!device) return false;

        const activeSessions = await tx.session.findMany({
          where: { deviceId: device.id, revokedAt: null },
          select: { id: true },
        });
        await tx.device.update({
          where: { id: device.id },
          data: { revokedAt: new Date() },
        });
        await tx.session.updateMany({
          where: { deviceId: device.id, revokedAt: null },
          data: { revokedAt: new Date() },
        });
        await tx.auditLog.create({
          data: {
            householdId,
            actorUserId: request.authUser!.sub,
            action: "device.revoke",
            resource: "device",
            resourceId: device.id,
          },
        });
        return activeSessions.map((s) => s.id);
      });

      if (!revoked) {
        throw new NotFoundError("Device not found.");
      }
      await markSessionsRevoked(redis, revoked, env.JWT_ACCESS_TTL_SECONDS);
      return reply.status(204).send();
    },
  );
}

