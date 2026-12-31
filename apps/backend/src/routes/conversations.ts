import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import type { PrismaClient } from "@prisma/client";
import {
  API_ROUTES,
  type ConversationDTO,
  type MessageDTO,
} from "@hari-home-ai/api-contracts";
import {
  conversationIdParamSchema,
  createConversationSchema,
  createMessageSchema,
  paginationQuerySchema,
} from "@hari-home-ai/validation";
import type { SupportedLocale } from "@hari-home-ai/shared-types";
import { withHouseholdContext } from "../lib/prisma.js";
import { ForbiddenError, NotFoundError, ValidationError } from "../lib/errors.js";

function requireActiveHousehold(request: FastifyRequest): string {
  const householdId = request.authUser?.hid;
  if (!householdId) {
    throw new ForbiddenError("No active household selected.");
  }
  return householdId;
}

export async function registerConversationRoutes(
  app: FastifyInstance,
  prisma: PrismaClient,
  requireAuth: (request: FastifyRequest, reply: FastifyReply) => Promise<void>,
): Promise<void> {
  app.get(API_ROUTES.conversations.root, { preHandler: [requireAuth] }, async (request) => {
    const householdId = requireActiveHousehold(request);
    const query = paginationQuerySchema.safeParse(request.query ?? {});
    if (!query.success) throw new ValidationError("Invalid pagination query.");

    const rows = await withHouseholdContext(prisma, householdId, async (tx) =>
      tx.conversation.findMany({
        where: { householdId },
        orderBy: { updatedAt: "desc" },
        take: query.data.limit + 1,
        ...(query.data.cursor ? { cursor: { id: query.data.cursor }, skip: 1 } : {}),
      }),
    );

    const hasMore = rows.length > query.data.limit;
    const page = hasMore ? rows.slice(0, query.data.limit) : rows;
    const items: ConversationDTO[] = page.map((c) => ({
      id: c.id,
      householdId: c.householdId,
      title: c.title,
      locale: c.locale as SupportedLocale,
      createdAt: c.createdAt.toISOString(),
      updatedAt: c.updatedAt.toISOString(),
    }));

    return {
      data: {
        items,
        nextCursor: hasMore ? items[items.length - 1]!.id : null,
        hasMore,
      },
    };
  });

  app.post(
    API_ROUTES.conversations.root,
    { preHandler: [requireAuth] },
    async (request, reply) => {
      const householdId = requireActiveHousehold(request);
      const parsed = createConversationSchema.safeParse(request.body ?? {});
      if (!parsed.success) {
        throw new ValidationError(parsed.error.issues.map((i) => i.message).join("; "));
      }

      const created = await withHouseholdContext(prisma, householdId, async (tx) =>
        tx.conversation.create({
          data: {
            householdId,
            createdById: request.authUser!.sub,
            title: parsed.data.title ?? null,
            locale: parsed.data.locale,
          },
        }),
      );

      const dto: ConversationDTO = {
        id: created.id,
        householdId: created.householdId,
        title: created.title,
        locale: created.locale as SupportedLocale,
        createdAt: created.createdAt.toISOString(),
        updatedAt: created.updatedAt.toISOString(),
      };
      return reply.status(201).send({ data: dto });
    },
  );

  app.get(
    `${API_ROUTES.conversations.root}/:conversationId/messages`,
    { preHandler: [requireAuth] },
    async (request) => {
      const householdId = requireActiveHousehold(request);
      const params = conversationIdParamSchema.safeParse(request.params);
      if (!params.success) throw new ValidationError("Invalid conversation ID.");

      const query = paginationQuerySchema.safeParse(request.query ?? {});
      if (!query.success) throw new ValidationError("Invalid pagination query.");

      const rows = await withHouseholdContext(prisma, householdId, async (tx) => {
        const convo = await tx.conversation.findFirst({
          where: { id: params.data.conversationId, householdId },
        });
        if (!convo) return null;

        return tx.message.findMany({
          where: { conversationId: convo.id, householdId },
          orderBy: { createdAt: "asc" },
          take: query.data.limit + 1,
          ...(query.data.cursor ? { cursor: { id: query.data.cursor }, skip: 1 } : {}),
        });
      });

      if (!rows) throw new NotFoundError("Conversation not found.");

      const hasMore = rows.length > query.data.limit;
      const page = hasMore ? rows.slice(0, query.data.limit) : rows;
      const items: MessageDTO[] = page.map((m) => ({
        id: m.id,
        conversationId: m.conversationId,
        role: m.role,
        content: m.content,
        locale: m.locale as SupportedLocale,
        createdAt: m.createdAt.toISOString(),
      }));

      return {
        data: {
          items,
          nextCursor: hasMore ? items[items.length - 1]!.id : null,
          hasMore,
        },
      };
    },
  );

  app.post(
    `${API_ROUTES.conversations.root}/:conversationId/messages`,
    { preHandler: [requireAuth] },
    async (request, reply) => {
      const householdId = requireActiveHousehold(request);
      const params = conversationIdParamSchema.safeParse(request.params);
      if (!params.success) throw new ValidationError("Invalid conversation ID.");

      const parsed = createMessageSchema.safeParse(request.body);
      if (!parsed.success) {
        throw new ValidationError(parsed.error.issues.map((i) => i.message).join("; "));
      }

      const created = await withHouseholdContext(prisma, householdId, async (tx) => {
        const convo = await tx.conversation.findFirst({
          where: { id: params.data.conversationId, householdId },
        });
        if (!convo) return null;

        const msg = await tx.message.create({
          data: {
            householdId,
            conversationId: convo.id,
            role: "USER",
            content: parsed.data.content,
            locale: parsed.data.locale,
          },
        });
        await tx.conversation.update({
          where: { id: convo.id },
          data: { updatedAt: new Date() },
        });
        return msg;
      });

      if (!created) throw new NotFoundError("Conversation not found.");

      const dto: MessageDTO = {
        id: created.id,
        conversationId: created.conversationId,
        role: created.role,
        content: created.content,
        locale: created.locale as SupportedLocale,
        createdAt: created.createdAt.toISOString(),
      };
      return reply.status(201).send({ data: dto });
    },
  );
}

