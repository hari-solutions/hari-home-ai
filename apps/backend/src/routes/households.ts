import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import type { PrismaClient } from "@prisma/client";
import {
  API_ROUTES,
  type HouseholdMemberDTO,
  type HouseholdSummaryDTO,
} from "@hari-home-ai/api-contracts";
import {
  addHouseholdMemberSchema,
  createHouseholdSchema,
  householdIdParamSchema,
  memberIdParamSchema,
} from "@hari-home-ai/validation";
import type { HouseholdRole, SupportedLocale } from "@hari-home-ai/shared-types";
import { withHouseholdContext } from "../lib/prisma.js";
import { ConflictError, ForbiddenError, NotFoundError, ValidationError } from "../lib/errors.js";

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

  app.post(
    `${API_ROUTES.households.root}/:householdId/members`,
    { preHandler: [requireAuth] },
    async (request, reply) => {
      const params = householdIdParamSchema.safeParse(request.params);
      if (!params.success) throw new ValidationError("Invalid household ID.");
      const parsed = addHouseholdMemberSchema.safeParse(request.body);
      if (!parsed.success) {
        throw new ValidationError(parsed.error.issues.map((i) => i.message).join("; "));
      }

      const targetUser = await prisma.user.findUnique({ where: { email: parsed.data.email } });
      if (!targetUser || !targetUser.isActive) {
        throw new NotFoundError("No active Hari Home AI user found with that email.");
      }

      const created = await withHouseholdContext(prisma, params.data.householdId, async (tx) => {
        const caller = await tx.householdMember.findUnique({
          where: {
            householdId_userId: {
              householdId: params.data.householdId,
              userId: request.authUser!.sub,
            },
          },
        });
        if (!caller || (caller.role !== "OWNER" && caller.role !== "ADMIN")) {
          throw new ForbiddenError("Only household owners or admins can add members.");
        }

        const existing = await tx.householdMember.findUnique({
          where: {
            householdId_userId: {
              householdId: params.data.householdId,
              userId: targetUser.id,
            },
          },
        });
        if (existing) throw new ConflictError("User is already a member of this household.");

        const member = await tx.householdMember.create({
          data: {
            householdId: params.data.householdId,
            userId: targetUser.id,
            role: parsed.data.role,
            nickname: parsed.data.nickname ?? null,
          },
          include: { user: true },
        });
        await tx.auditLog.create({
          data: {
            householdId: params.data.householdId,
            actorUserId: request.authUser!.sub,
            action: "household.member.add",
            resource: "household_member",
            resourceId: member.id,
          },
        });
        return member;
      });

      const dto: HouseholdMemberDTO = {
        id: created.id,
        userId: created.userId,
        displayName: created.user.displayName,
        email: created.user.email,
        role: created.role as HouseholdRole,
        nickname: created.nickname,
        joinedAt: created.joinedAt.toISOString(),
      };
      return reply.status(201).send({ data: dto });
    },
  );

  app.delete(
    `${API_ROUTES.households.root}/:householdId/members/:memberId`,
    { preHandler: [requireAuth] },
    async (request, reply) => {
      const params = memberIdParamSchema.safeParse(request.params);
      if (!params.success) throw new ValidationError("Invalid parameters.");

      await withHouseholdContext(prisma, params.data.householdId, async (tx) => {
        const caller = await tx.householdMember.findUnique({
          where: {
            householdId_userId: {
              householdId: params.data.householdId,
              userId: request.authUser!.sub,
            },
          },
        });
        if (!caller || (caller.role !== "OWNER" && caller.role !== "ADMIN")) {
          throw new ForbiddenError("Only household owners or admins can remove members.");
        }

        const target = await tx.householdMember.findFirst({
          where: { id: params.data.memberId, householdId: params.data.householdId },
        });
        if (!target) throw new NotFoundError("Member not found.");
        if (target.role === "OWNER") {
          const ownerCount = await tx.householdMember.count({
            where: { householdId: params.data.householdId, role: "OWNER" },
          });
          if (ownerCount <= 1) {
            throw new ForbiddenError("Cannot remove the last household owner.");
          }
        }

        await tx.householdMember.delete({ where: { id: target.id } });
        await tx.auditLog.create({
          data: {
            householdId: params.data.householdId,
            actorUserId: request.authUser!.sub,
            action: "household.member.remove",
            resource: "household_member",
            resourceId: target.id,
          },
        });
      });

      return reply.status(204).send();
    },
  );
}

