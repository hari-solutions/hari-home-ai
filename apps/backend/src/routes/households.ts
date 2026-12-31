import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import type { PrismaClient } from "@prisma/client";
import {
  API_ROUTES,
  type HouseholdMemberDTO,
  type HouseholdSummaryDTO,
} from "@hari-home-ai/api-contracts";
import { createHouseholdSchema, householdIdParamSchema } from "@hari-home-ai/validation";
import type { HouseholdRole, SupportedLocale } from "@hari-home-ai/shared-types";
import { withHouseholdContext } from "../lib/prisma.js";
import { ForbiddenError, NotFoundError, ValidationError } from "../lib/errors.js";

export async function registerHouseholdRoutes(
  app: FastifyInstance,
  prisma: PrismaClient,
  requireAuth: (request: FastifyRequest, reply: FastifyReply) => Promise<void>,
): Promise<void> {
  app.get(API_ROUTES.households.root, { preHandler: [requireAuth] }, async (request) => {
    const memberships = await prisma.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT set_config('app.current_user_id', ${request.authUser!.sub}, true)`;
      return tx.householdMember.findMany({
        where: { userId: request.authUser!.sub },
        include: { household: true },
        orderBy: { joinedAt: "asc" },
      });
    });

    const items: HouseholdSummaryDTO[] = memberships.map((m) => ({
      id: m.household.id,
      name: m.household.name,
      defaultLocale: m.household.defaultLocale as SupportedLocale,
      timezone: m.household.timezone,
      role: m.role as HouseholdRole,
      createdAt: m.household.createdAt.toISOString(),
    }));
    return { data: items };
  });

  app.post(API_ROUTES.households.root, { preHandler: [requireAuth] }, async (request, reply) => {
    const parsed = createHouseholdSchema.safeParse(request.body);
    if (!parsed.success) {
      throw new ValidationError(parsed.error.issues.map((i) => i.message).join("; "));
    }

    const household = await prisma.$transaction(async (tx) => {
      const created = await tx.household.create({
        data: {
          name: parsed.data.name,
          defaultLocale: parsed.data.defaultLocale,
          timezone: parsed.data.timezone,
        },
      });
      await tx.$executeRaw`SELECT set_config('app.current_household_id', ${created.id}, true)`;
      await tx.householdMember.create({
        data: {
          householdId: created.id,
          userId: request.authUser!.sub,
          role: "OWNER",
        },
      });
      return created;
    });

    const dto: HouseholdSummaryDTO = {
      id: household.id,
      name: household.name,
      defaultLocale: household.defaultLocale as SupportedLocale,
      timezone: household.timezone,
      role: "OWNER",
      createdAt: household.createdAt.toISOString(),
    };
    return reply.status(201).send({ data: dto });
  });

  app.get(
    `${API_ROUTES.households.root}/:householdId`,
    { preHandler: [requireAuth] },
    async (request) => {
      const params = householdIdParamSchema.safeParse(request.params);
      if (!params.success) throw new ValidationError("Invalid household ID.");

      const membership = await withHouseholdContext(prisma, params.data.householdId, async (tx) =>
        tx.householdMember.findUnique({
          where: {
            householdId_userId: {
              householdId: params.data.householdId,
              userId: request.authUser!.sub,
            },
          },
          include: { household: true },
        }),
      );
      if (!membership) {
        throw new ForbiddenError("You are not a member of this household.");
      }

      const dto: HouseholdSummaryDTO = {
        id: membership.household.id,
        name: membership.household.name,
        defaultLocale: membership.household.defaultLocale as SupportedLocale,
        timezone: membership.household.timezone,
        role: membership.role as HouseholdRole,
        createdAt: membership.household.createdAt.toISOString(),
      };
      return { data: dto };
    },
  );

  app.get(
    `${API_ROUTES.households.root}/:householdId/members`,
    { preHandler: [requireAuth] },
    async (request) => {
      const params = householdIdParamSchema.safeParse(request.params);
      if (!params.success) throw new ValidationError("Invalid household ID.");

      const result = await withHouseholdContext(prisma, params.data.householdId, async (tx) => {
        const caller = await tx.householdMember.findUnique({
          where: {
            householdId_userId: {
              householdId: params.data.householdId,
              userId: request.authUser!.sub,
            },
          },
        });
        if (!caller) return null;

        return tx.householdMember.findMany({
          where: { householdId: params.data.householdId },
          include: { user: true },
          orderBy: { joinedAt: "asc" },
        });
      });

      if (!result) {
        throw new NotFoundError("Household not found or access denied.");
      }

      const items: HouseholdMemberDTO[] = result.map((m) => ({
        id: m.id,
        userId: m.userId,
        displayName: m.user.displayName,
        email: m.user.email,
        role: m.role as HouseholdRole,
        nickname: m.nickname,
        joinedAt: m.joinedAt.toISOString(),
      }));
      return { data: items };
    },
  );
}

