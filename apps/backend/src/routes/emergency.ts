import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import type { Prisma, PrismaClient } from "@prisma/client";
import {
  API_ROUTES,
  type EmergencyContactDTO,
  type EmergencyEventDTO,
  WS_EVENTS,
} from "@hari-home-ai/api-contracts";
import { householdEvents } from "../lib/events.js";
import {
  type BackendEnv,
  contactIdParamSchema,
  createEmergencyContactSchema,
  createEmergencyEventSchema,
  eventIdParamSchema,
  updateEmergencyEventSchema,
} from "@hari-home-ai/validation";
import { decryptField, encryptField, parseMasterKey } from "../lib/crypto.js";
import { withHouseholdContext } from "../lib/prisma.js";
import { ForbiddenError, NotFoundError, ValidationError } from "../lib/errors.js";
import { requireRole } from "../plugins/auth.js";

export async function registerEmergencyRoutes(
  app: FastifyInstance,
  env: BackendEnv,
  prisma: PrismaClient,
  requireAuth: (request: FastifyRequest, reply: FastifyReply) => Promise<void>,
): Promise<void> {
  const masterKey = parseMasterKey(env.ENCRYPTION_MASTER_KEY_BASE64);

  app.get(API_ROUTES.emergency.contacts, { preHandler: [requireAuth] }, async (request) => {
    const householdId = request.authUser?.hid;
    if (!householdId) throw new ForbiddenError("No active household selected.");

    const rows = await withHouseholdContext(prisma, householdId, async (tx) =>
      tx.emergencyContact.findMany({
        where: { householdId },
        orderBy: [{ priority: "asc" }, { createdAt: "asc" }],
      }),
    );

    const items: EmergencyContactDTO[] = rows.map((c) => ({
      id: c.id,
      name: c.name,
      relationship: c.relationship,
      phoneE164: decryptField(c.phoneEnc, masterKey),
      priority: c.priority,
      createdAt: c.createdAt.toISOString(),
    }));
    return { data: items };
  });

  app.post(
    API_ROUTES.emergency.contacts,
    { preHandler: [requireAuth] },
    async (request, reply) => {
      requireRole(request, ["OWNER", "ADMIN", "ADULT"]);
      const householdId = request.authUser?.hid;
      if (!householdId) throw new ForbiddenError("No active household selected.");

      const parsed = createEmergencyContactSchema.safeParse(request.body);
      if (!parsed.success) {
        throw new ValidationError(parsed.error.issues.map((i) => i.message).join("; "));
      }

      const phoneEnc = encryptField(parsed.data.phoneE164, masterKey);
      const created = await withHouseholdContext(prisma, householdId, async (tx) =>
        tx.emergencyContact.create({
          data: {
            householdId,
            name: parsed.data.name,
            relationship: parsed.data.relationship,
            phoneEnc,
            priority: parsed.data.priority,
          },
        }),
      );

      const dto: EmergencyContactDTO = {
        id: created.id,
        name: created.name,
        relationship: created.relationship,
        phoneE164: parsed.data.phoneE164,
        priority: created.priority,
        createdAt: created.createdAt.toISOString(),
      };
      return reply.status(201).send({ data: dto });
    },
  );

  app.delete(
    `${API_ROUTES.emergency.contacts}/:contactId`,
    { preHandler: [requireAuth] },
    async (request, reply) => {
      requireRole(request, ["OWNER", "ADMIN", "ADULT"]);
      const householdId = request.authUser?.hid;
      if (!householdId) throw new ForbiddenError("No active household selected.");

      const params = contactIdParamSchema.safeParse(request.params);
      if (!params.success) throw new ValidationError("Invalid contact ID.");

      const deleted = await withHouseholdContext(prisma, householdId, async (tx) => {
        const res = await tx.emergencyContact.deleteMany({
          where: { id: params.data.contactId, householdId },
        });
        return res.count > 0;
      });
      if (!deleted) throw new NotFoundError("Emergency contact not found.");
      return reply.status(204).send();
    },
  );

  app.get(API_ROUTES.emergency.events, { preHandler: [requireAuth] }, async (request) => {
    const householdId = request.authUser?.hid;
    if (!householdId) throw new ForbiddenError("No active household selected.");

    const rows = await withHouseholdContext(prisma, householdId, async (tx) =>
      tx.emergencyEvent.findMany({
        where: { householdId },
        orderBy: { triggeredAt: "desc" },
        take: 50,
      }),
    );

    const items: EmergencyEventDTO[] = rows.map((e) => ({
      id: e.id,
      status: e.status,
      payload: e.payload as Record<string, unknown>,
      triggeredAt: e.triggeredAt.toISOString(),
      resolvedAt: e.resolvedAt?.toISOString() ?? null,
    }));
    return { data: items };
  });

  app.post(
    API_ROUTES.emergency.events,
    { preHandler: [requireAuth] },
    async (request, reply) => {
      // Any authenticated household member may trigger an emergency event.
      const householdId = request.authUser?.hid;
      if (!householdId) throw new ForbiddenError("No active household selected.");

      const parsed = createEmergencyEventSchema.safeParse(request.body ?? {});
      if (!parsed.success) throw new ValidationError("Invalid emergency event payload.");

      const created = await withHouseholdContext(prisma, householdId, async (tx) => {
        const ev = await tx.emergencyEvent.create({
          data: {
            householdId,
            status: "TRIGGERED",
            payload: parsed.data.payload as Prisma.InputJsonValue,
          },
        });
        await tx.notification.create({
          data: {
            householdId,
            type: "emergency.triggered",
            title: "Emergency Alert Triggered",
            body: "A household member triggered an emergency event. Check the Emergency panel immediately.",
            data: { eventId: ev.id },
          },
        });
        await tx.auditLog.create({
          data: {
            householdId,
            actorUserId: request.authUser!.sub,
            action: "emergency.trigger",
            resource: "emergency_event",
            resourceId: ev.id,
          },
        });
        return ev;
      });

      householdEvents.emitHousehold(householdId, WS_EVENTS.EMERGENCY_EVENT_UPDATED, {
        id: created.id,
        status: created.status,
        triggeredAt: created.triggeredAt.toISOString(),
      });
      householdEvents.emitHousehold(householdId, WS_EVENTS.NOTIFICATION_CREATED, {
        type: "emergency.triggered",
        title: "Emergency Alert Triggered",
      });

      const dto: EmergencyEventDTO = {
        id: created.id,
        status: created.status,
        payload: created.payload as Record<string, unknown>,
        triggeredAt: created.triggeredAt.toISOString(),
        resolvedAt: null,
      };
      return reply.status(201).send({ data: dto });
    },
  );

  app.patch(
    `${API_ROUTES.emergency.events}/:eventId`,
    { preHandler: [requireAuth] },
    async (request) => {
      requireRole(request, ["OWNER", "ADMIN", "ADULT"]);
      const householdId = request.authUser?.hid;
      if (!householdId) throw new ForbiddenError("No active household selected.");

      const params = eventIdParamSchema.safeParse(request.params);
      if (!params.success) throw new ValidationError("Invalid event ID.");

      const parsed = updateEmergencyEventSchema.safeParse(request.body);
      if (!parsed.success) throw new ValidationError("Invalid status update.");

      const updated = await withHouseholdContext(prisma, householdId, async (tx) => {
        const existing = await tx.emergencyEvent.findFirst({
          where: { id: params.data.eventId, householdId },
        });
        if (!existing) return null;

        return tx.emergencyEvent.update({
          where: { id: existing.id },
          data: {
            status: parsed.data.status,
            resolvedAt:
              parsed.data.status === "RESOLVED" || parsed.data.status === "CANCELLED"
                ? new Date()
                : null,
          },
        });
      });

      if (!updated) throw new NotFoundError("Emergency event not found.");

      const dto: EmergencyEventDTO = {
        id: updated.id,
        status: updated.status,
        payload: updated.payload as Record<string, unknown>,
        triggeredAt: updated.triggeredAt.toISOString(),
        resolvedAt: updated.resolvedAt?.toISOString() ?? null,
      };
      return { data: dto };
    },
  );
}

