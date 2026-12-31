import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import type { Prisma, PrismaClient } from "@prisma/client";
import { randomBytes } from "node:crypto";
import {
  API_ROUTES,
  type ClaimedInferenceJobDTO,
  type EnrollAiNodeResponseDTO,
  type InferenceJobDTO,
  WS_EVENTS,
} from "@hari-home-ai/api-contracts";
import {
  aiNodeHeartbeatSchema,
  type BackendEnv,
  completeInferenceJobSchema,
  createInferenceJobSchema,
  enrollAiNodeSchema,
  jobIdParamSchema,
} from "@hari-home-ai/validation";
import type { AiNodeHealthSnapshot, SupportedLocale } from "@hari-home-ai/shared-types";
import { hashOpaqueToken } from "../lib/crypto.js";
import { withHouseholdContext } from "../lib/prisma.js";
import { householdEvents } from "../lib/events.js";
import { requireRole } from "../plugins/auth.js";
import {
  AppError,
  ForbiddenError,
  NotFoundError,
  UnauthorizedError,
  ValidationError,
} from "../lib/errors.js";

function isNodeOnline(
  lastHeartbeatAt: Date | null,
  status: string,
  timeoutSeconds: number,
): boolean {
  if (status !== "ONLINE" || !lastHeartbeatAt) return false;
  return Date.now() - lastHeartbeatAt.getTime() <= timeoutSeconds * 1000;
}

async function resolveNodeByBearerToken(
  prisma: PrismaClient,
  authHeader: string | undefined,
): Promise<{ nodeId: string; householdId: string }> {
  const rawToken = authHeader?.startsWith("Bearer ") ? authHeader.slice(7).trim() : null;
  if (!rawToken) throw new UnauthorizedError("Missing AI node token.");

  const tokenHash = hashOpaqueToken(rawToken);
  const rows = await prisma.$queryRaw<Array<{ node_id: string; node_household_id: string }>>`
    SELECT node_id, node_household_id FROM hari_ai_node_by_token_hash(${tokenHash})
  `;
  const match = rows[0];
  if (!match) throw new UnauthorizedError("Invalid AI node credentials.");
  return { nodeId: match.node_id, householdId: match.node_household_id };
}

export async function registerAiNodeRoutes(
  app: FastifyInstance,
  env: BackendEnv,
  prisma: PrismaClient,
  requireAuth: (request: FastifyRequest, reply: FastifyReply) => Promise<void>,
): Promise<void> {
  app.get(API_ROUTES.aiInference.nodes, { preHandler: [requireAuth] }, async (request) => {
    const householdId = request.authUser?.hid;
    if (!householdId) throw new ForbiddenError("No active household selected.");

    const rows = await withHouseholdContext(prisma, householdId, async (tx) =>
      tx.aiInferenceNode.findMany({
        where: { householdId },
        orderBy: { createdAt: "asc" },
      }),
    );

    const items: AiNodeHealthSnapshot[] = rows.map((n) => {
      const online = isNodeOnline(
        n.lastHeartbeatAt,
        n.status,
        env.AI_NODE_HEARTBEAT_TIMEOUT_SECONDS,
      );
      return {
        nodeId: n.id,
        name: n.name,
        status: online ? "ONLINE" : "OFFLINE",
        lastHeartbeatAt: n.lastHeartbeatAt?.toISOString() ?? null,
        capabilities: n.capabilities as AiNodeHealthSnapshot["capabilities"],
        models: n.models as AiNodeHealthSnapshot["models"],
        metrics: n.metrics as AiNodeHealthSnapshot["metrics"],
      };
    });

    return { data: items };
  });

  // Enroll a new local AI inference node (returns its one-time token once).
  app.post(API_ROUTES.aiInference.nodes, { preHandler: [requireAuth] }, async (request, reply) => {
    requireRole(request, ["OWNER", "ADMIN"]);
    const householdId = request.authUser?.hid;
    if (!householdId) throw new ForbiddenError("No active household selected.");

    const parsed = enrollAiNodeSchema.safeParse(request.body);
    if (!parsed.success) {
      throw new ValidationError(parsed.error.issues.map((i) => i.message).join("; "));
    }

    const rawToken = `hari_node_${randomBytes(32).toString("base64url")}`;
    const tokenHash = hashOpaqueToken(rawToken);

    const created = await withHouseholdContext(prisma, householdId, async (tx) => {
      const node = await tx.aiInferenceNode.create({
        data: {
          householdId,
          name: parsed.data.name,
          status: "OFFLINE",
          tokenHash,
        },
      });
      await tx.auditLog.create({
        data: {
          householdId,
          actorUserId: request.authUser!.sub,
          action: "ai_node.enroll",
          resource: "ai_inference_node",
          resourceId: node.id,
        },
      });
      return node;
    });

    const dto: EnrollAiNodeResponseDTO = {
      nodeId: created.id,
      name: created.name,
      nodeToken: rawToken,
      createdAt: created.createdAt.toISOString(),
    };
    return reply.status(201).send({ data: dto });
  });

  // Outbound-only heartbeat endpoint authenticated via SECURITY DEFINER token lookup.
  app.post(`${API_ROUTES.aiInference.nodes}/heartbeat`, async (request, reply) => {
    const authNode = await resolveNodeByBearerToken(prisma, request.headers.authorization);

    const parsed = aiNodeHeartbeatSchema.safeParse(request.body);
    if (!parsed.success) {
      throw new ValidationError(parsed.error.issues.map((i) => i.message).join("; "));
    }
    if (authNode.nodeId !== parsed.data.nodeId) {
      throw new UnauthorizedError("Token does not match nodeId.");
    }

    const updated = await withHouseholdContext(prisma, authNode.householdId, async (tx) =>
      tx.aiInferenceNode.update({
        where: { id: authNode.nodeId },
        data: {
          status: parsed.data.status,
          capabilities: parsed.data.capabilities,
          models: parsed.data.models,
          metrics: parsed.data.metrics,
          lastHeartbeatAt: new Date(),
        },
      }),
    );

    householdEvents.emitHousehold(authNode.householdId, WS_EVENTS.AI_NODE_STATUS_UPDATED, {
      nodeId: updated.id,
      name: updated.name,
      status: updated.status,
      lastHeartbeatAt: updated.lastHeartbeatAt?.toISOString() ?? null,
    });

    return reply.status(204).send();
  });

  // Outbound-only job claim endpoint for the local Windows AI node worker.
  app.post(`${API_ROUTES.aiInference.nodes}/jobs/claim`, async (request, reply) => {
    const authNode = await resolveNodeByBearerToken(prisma, request.headers.authorization);

    const claimed = await withHouseholdContext(prisma, authNode.householdId, async (tx) => {
      const nextJob = await tx.inferenceJob.findFirst({
        where: {
          householdId: authNode.householdId,
          status: "QUEUED",
        },
        orderBy: { createdAt: "asc" },
      });
      if (!nextJob) return null;

      await tx.inferenceJob.update({
        where: { id: nextJob.id },
        data: { status: "RUNNING", nodeId: authNode.nodeId },
      });

      const inputRef = (nextJob.inputRef ?? {}) as Record<string, unknown>;
      const conversationId =
        typeof inputRef.conversationId === "string" ? inputRef.conversationId : null;

      let messages: Array<{ role: "USER" | "ASSISTANT" | "SYSTEM"; content: string }> = [];
      let locale: SupportedLocale = "en-IN";

      if (conversationId) {
        const convo = await tx.conversation.findFirst({
          where: { id: conversationId, householdId: authNode.householdId },
        });
        if (convo) {
          locale = convo.locale as SupportedLocale;
          const rows = await tx.message.findMany({
            where: { conversationId: convo.id, householdId: authNode.householdId },
            orderBy: { createdAt: "asc" },
            take: 30,
          });
          messages = rows.map((m) => ({ role: m.role, content: m.content }));
        }
      }

      const dto: ClaimedInferenceJobDTO = {
        id: nextJob.id,
        householdId: nextJob.householdId,
        jobType: nextJob.jobType,
        inputRef,
        messages,
        locale,
      };
      return dto;
    });

    if (!claimed) return reply.status(204).send();
    return reply.status(200).send({ data: claimed });
  });

  // Outbound-only job completion endpoint: writes the real ASSISTANT message & notifies clients.
  app.post(`${API_ROUTES.aiInference.nodes}/jobs/:jobId/complete`, async (request, reply) => {
    const authNode = await resolveNodeByBearerToken(prisma, request.headers.authorization);
    const params = jobIdParamSchema.safeParse(request.params);
    if (!params.success) throw new ValidationError("Invalid job ID.");

    const parsed = completeInferenceJobSchema.safeParse(request.body);
    if (!parsed.success) {
      throw new ValidationError(parsed.error.issues.map((i) => i.message).join("; "));
    }

    const result = await withHouseholdContext(prisma, authNode.householdId, async (tx) => {
      const job = await tx.inferenceJob.findFirst({
        where: {
          id: params.data.jobId,
          householdId: authNode.householdId,
          nodeId: authNode.nodeId,
        },
      });
      if (!job) return null;

      let assistantMessageId: string | null = null;
      const inputRef = (job.inputRef ?? {}) as Record<string, unknown>;
      const conversationId =
        typeof inputRef.conversationId === "string" ? inputRef.conversationId : null;

      if (parsed.data.status === "COMPLETED" && parsed.data.assistantText && conversationId) {
        const convo = await tx.conversation.findFirst({
          where: { id: conversationId, householdId: authNode.householdId },
        });
        if (convo) {
          const msg = await tx.message.create({
            data: {
              householdId: authNode.householdId,
              conversationId: convo.id,
              role: "ASSISTANT",
              content: parsed.data.assistantText,
              locale: convo.locale,
            },
          });
          assistantMessageId = msg.id;
          await tx.conversation.update({
            where: { id: convo.id },
            data: { updatedAt: new Date() },
          });
        }
      }

      const updated = await tx.inferenceJob.update({
        where: { id: job.id },
        data: {
          status: parsed.data.status,
          errorCode: parsed.data.errorCode ?? null,
          resultRef: (parsed.data.resultRef ?? {
            ...(assistantMessageId ? { assistantMessageId } : {}),
          }) as Prisma.InputJsonValue,
        },
      });

      return { updated, conversationId, assistantMessageId };
    });

    if (!result) throw new NotFoundError("Inference job not found.");

    if (result.conversationId && parsed.data.status === "COMPLETED" && parsed.data.assistantText) {
      householdEvents.emitHousehold(authNode.householdId, WS_EVENTS.MESSAGE_CREATED, {
        id: result.assistantMessageId,
        conversationId: result.conversationId,
        role: "ASSISTANT",
        content: parsed.data.assistantText,
        createdAt: new Date().toISOString(),
      });
    }

    return reply.status(204).send();
  });

  app.get(API_ROUTES.aiInference.jobs, { preHandler: [requireAuth] }, async (request) => {
    const householdId = request.authUser?.hid;
    if (!householdId) throw new ForbiddenError("No active household selected.");

    const rows = await withHouseholdContext(prisma, householdId, async (tx) =>
      tx.inferenceJob.findMany({
        where: { householdId },
        orderBy: { createdAt: "desc" },
        take: 50,
      }),
    );

    const items: InferenceJobDTO[] = rows.map((j) => ({
      id: j.id,
      nodeId: j.nodeId,
      jobType: j.jobType,
      policy: j.policy,
      status: j.status,
      errorCode: j.errorCode,
      createdAt: j.createdAt.toISOString(),
    }));
    return { data: items };
  });

  app.post(API_ROUTES.aiInference.jobs, { preHandler: [requireAuth] }, async (request, reply) => {
    const householdId = request.authUser?.hid;
    if (!householdId) throw new ForbiddenError("No active household selected.");

    const parsed = createInferenceJobSchema.safeParse(request.body);
    if (!parsed.success) {
      throw new ValidationError(parsed.error.issues.map((i) => i.message).join("; "));
    }

    const nodes = await withHouseholdContext(prisma, householdId, async (tx) =>
      tx.aiInferenceNode.findMany({ where: { householdId } }),
    );
    const activeNode = nodes.find((n) =>
      isNodeOnline(n.lastHeartbeatAt, n.status, env.AI_NODE_HEARTBEAT_TIMEOUT_SECONDS),
    );

    // SECURITY/RELIABILITY INVARIANT: Never fabricate AI output when node is offline.
    if (!activeNode && parsed.data.policy === "REJECT_WHEN_OFFLINE") {
      throw new AppError(
        503,
        "AI_NODE_OFFLINE",
        "The household AI inference node is currently offline.",
      );
    }

    const job = await withHouseholdContext(prisma, householdId, async (tx) =>
      tx.inferenceJob.create({
        data: {
          householdId,
          nodeId: activeNode?.id ?? null,
          jobType: parsed.data.jobType,
          policy: parsed.data.policy,
          status: activeNode ? "QUEUED" : "DEFERRED",
          inputRef: parsed.data.inputRef as Prisma.InputJsonValue,
          errorCode: activeNode ? null : "AI_NODE_OFFLINE",
        },
      }),
    );

    const dto: InferenceJobDTO = {
      id: job.id,
      nodeId: job.nodeId,
      jobType: job.jobType,
      policy: job.policy,
      status: job.status,
      errorCode: job.errorCode,
      createdAt: job.createdAt.toISOString(),
    };
    return reply.status(activeNode ? 202 : 200).send({ data: dto });
  });
}
