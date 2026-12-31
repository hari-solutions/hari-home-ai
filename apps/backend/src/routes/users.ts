import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import type { PrismaClient } from "@prisma/client";
import {
  API_ROUTES,
  type AuthUserDTO,
  type ConsentRecordDTO,
} from "@hari-home-ai/api-contracts";
import {
  changePasswordSchema,
  recordConsentSchema,
  updateProfileSchema,
} from "@hari-home-ai/validation";
import type { SupportedLocale } from "@hari-home-ai/shared-types";
import { hashPassword, verifyPassword } from "../lib/crypto.js";
import { UnauthorizedError, ValidationError } from "../lib/errors.js";

export async function registerUserRoutes(
  app: FastifyInstance,
  prisma: PrismaClient,
  requireAuth: (request: FastifyRequest, reply: FastifyReply) => Promise<void>,
): Promise<void> {
  app.get(API_ROUTES.users.profile, { preHandler: [requireAuth] }, async (request) => {
    const user = await prisma.user.findUnique({ where: { id: request.authUser!.sub } });
    if (!user || !user.isActive) throw new UnauthorizedError("Account is inactive.");

    const dto: AuthUserDTO = {
      id: user.id,
      email: user.email,
      displayName: user.displayName,
      preferredLocale: user.preferredLocale as SupportedLocale,
      activeHouseholdId: request.authUser!.hid,
      role: request.authUser!.role,
      createdAt: user.createdAt.toISOString(),
    };
    return { data: dto };
  });

  app.patch(API_ROUTES.users.profile, { preHandler: [requireAuth] }, async (request) => {
    const parsed = updateProfileSchema.safeParse(request.body ?? {});
    if (!parsed.success) {
      throw new ValidationError(parsed.error.issues.map((i) => i.message).join("; "));
    }

    const updated = await prisma.user.update({
      where: { id: request.authUser!.sub },
      data: {
        ...(parsed.data.displayName !== undefined ? { displayName: parsed.data.displayName } : {}),
        ...(parsed.data.preferredLocale !== undefined
          ? { preferredLocale: parsed.data.preferredLocale }
          : {}),
      },
    });

    const dto: AuthUserDTO = {
      id: updated.id,
      email: updated.email,
      displayName: updated.displayName,
      preferredLocale: updated.preferredLocale as SupportedLocale,
      activeHouseholdId: request.authUser!.hid,
      role: request.authUser!.role,
      createdAt: updated.createdAt.toISOString(),
    };
    return { data: dto };
  });

  app.post(
    API_ROUTES.users.password,
    { preHandler: [requireAuth], config: { rateLimit: { max: 5, timeWindow: "1 minute" } } },
    async (request, reply) => {
      const parsed = changePasswordSchema.safeParse(request.body);
      if (!parsed.success) {
        throw new ValidationError(parsed.error.issues.map((i) => i.message).join("; "));
      }

      const user = await prisma.user.findUnique({ where: { id: request.authUser!.sub } });
      if (!user || !user.isActive) throw new UnauthorizedError("Account is inactive.");

      const valid = await verifyPassword(user.passwordHash, parsed.data.currentPassword);
      if (!valid) throw new UnauthorizedError("Current password is incorrect.");

      const newHash = await hashPassword(parsed.data.newPassword);
      await prisma.user.update({
        where: { id: user.id },
        data: { passwordHash: newHash },
      });

      return reply.status(204).send();
    },
  );

  app.get(API_ROUTES.users.consents, { preHandler: [requireAuth] }, async (request) => {
    const rows = await prisma.consentRecord.findMany({
      where: { userId: request.authUser!.sub },
      orderBy: { recordedAt: "desc" },
      take: 50,
    });

    const items: ConsentRecordDTO[] = rows.map((r) => ({
      id: r.id,
      scope: r.scope,
      granted: r.granted,
      version: r.version,
      recordedAt: r.recordedAt.toISOString(),
      revokedAt: r.revokedAt?.toISOString() ?? null,
    }));
    return { data: items };
  });

  app.post(API_ROUTES.users.consents, { preHandler: [requireAuth] }, async (request, reply) => {
    const parsed = recordConsentSchema.safeParse(request.body);
    if (!parsed.success) {
      throw new ValidationError(parsed.error.issues.map((i) => i.message).join("; "));
    }

    const created = await prisma.consentRecord.create({
      data: {
        userId: request.authUser!.sub,
        scope: parsed.data.scope,
        granted: parsed.data.granted,
        version: parsed.data.version,
        revokedAt: parsed.data.granted ? null : new Date(),
      },
    });

    const dto: ConsentRecordDTO = {
      id: created.id,
      scope: created.scope,
      granted: created.granted,
      version: created.version,
      recordedAt: created.recordedAt.toISOString(),
      revokedAt: created.revokedAt?.toISOString() ?? null,
    };
    return reply.status(201).send({ data: dto });
  });
}

