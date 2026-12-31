import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import type { PrismaClient } from "@prisma/client";
import { API_ROUTES, type NotificationDTO } from "@hari-home-ai/api-contracts";
import { notificationIdParamSchema, pushSubscriptionSchema } from "@hari-home-ai/validation";
import { withHouseholdContext } from "../lib/prisma.js";
import { ForbiddenError, NotFoundError, ValidationError } from "../lib/errors.js";

export async function registerNotificationRoutes(
  app: FastifyInstance,
  prisma: PrismaClient,
  requireAuth: (request: FastifyRequest, reply: FastifyReply) => Promise<void>,
): Promise<void> {
  app.get(API_ROUTES.notifications.root, { preHandler: [requireAuth] }, async (request) => {
    const householdId = request.authUser?.hid;
    if (!householdId) throw new ForbiddenError("No active household selected.");

    const rows = await withHouseholdContext(prisma, householdId, async (tx) =>
      tx.notification.findMany({
        where: {
          householdId,
          OR: [{ userId: request.authUser!.sub }, { userId: null }],
        },
        orderBy: { createdAt: "desc" },
        take: 50,
      }),
    );

    const items: NotificationDTO[] = rows.map((n) => ({
      id: n.id,
      type: n.type,
      title: n.title,
      body: n.body,
      readAt: n.readAt?.toISOString() ?? null,
      createdAt: n.createdAt.toISOString(),
    }));
    return { data: items };
  });

  app.post(
    `${API_ROUTES.notifications.root}/:notificationId/read`,
    { preHandler: [requireAuth] },
    async (request, reply) => {
      const householdId = request.authUser?.hid;
      if (!householdId) throw new ForbiddenError("No active household selected.");

      const params = notificationIdParamSchema.safeParse(request.params);
      if (!params.success) throw new ValidationError("Invalid notification ID.");

      const updated = await withHouseholdContext(prisma, householdId, async (tx) => {
        const res = await tx.notification.updateMany({
          where: { id: params.data.notificationId, householdId },
          data: { readAt: new Date() },
        });
        return res.count > 0;
      });
      if (!updated) throw new NotFoundError("Notification not found.");
      return reply.status(204).send();
    },
  );

  app.post(
    API_ROUTES.notifications.pushSubscriptions,
    { preHandler: [requireAuth] },
    async (request, reply) => {
      const parsed = pushSubscriptionSchema.safeParse(request.body);
      if (!parsed.success) {
        throw new ValidationError(parsed.error.issues.map((i) => i.message).join("; "));
      }

      const sub = await prisma.pushSubscription.upsert({
        where: { endpoint: parsed.data.endpoint },
        create: {
          userId: request.authUser!.sub,
          endpoint: parsed.data.endpoint,
          keysJson: parsed.data.keys,
        },
        update: {
          userId: request.authUser!.sub,
          keysJson: parsed.data.keys,
        },
      });
      return reply.status(201).send({ data: { id: sub.id, endpoint: sub.endpoint } });
    },
  );

  app.delete(
    API_ROUTES.notifications.pushSubscriptions,
    { preHandler: [requireAuth] },
    async (request, reply) => {
      const body = request.body as { endpoint?: string } | undefined;
      if (!body?.endpoint) throw new ValidationError("endpoint is required.");

      await prisma.pushSubscription.deleteMany({
        where: { endpoint: body.endpoint, userId: request.authUser!.sub },
      });
      return reply.status(204).send();
    },
  );
}

