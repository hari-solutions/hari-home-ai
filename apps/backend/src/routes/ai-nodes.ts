import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import type { Prisma, PrismaClient } from "@prisma/client";
import { API_ROUTES, type InferenceJobDTO, WS_EVENTS } from "@hari-home-ai/api-contracts";
import { type BackendEnv, createInferenceJobSchema } from "@hari-home-ai/validation";
import type { AiNodeHealthSnapshot, SupportedLocale } from "@hari-home-ai/shared-types";
import { withHouseholdContext } from "../lib/prisma.js";
import { householdEvents } from "../lib/events.js";
import { listConfiguredCloudProviders, runCloudChat } from "../lib/cloud-ai.js";
import { AppError, ForbiddenError, ValidationError } from "../lib/errors.js";

/**
 * 100% Cloud AI Inference Routes (OpenAI & Google Gemini).
 * Runs 24/7 on the VPS with automatic multi-provider failover.
 */
export async function registerAiNodeRoutes(
  app: FastifyInstance,
  env: BackendEnv,
  prisma: PrismaClient,
  requireAuth: (request: FastifyRequest, reply: FastifyReply) => Promise<void>,
): Promise<void> {
  app.get(API_ROUTES.aiInference.nodes, { preHandler: [requireAuth] }, async (request) => {
    const householdId = request.authUser?.hid;
    if (!householdId) throw new ForbiddenError("No active household selected.");

    const now = new Date().toISOString();
    const providers = listConfiguredCloudProviders(env);

    const items: AiNodeHealthSnapshot[] = providers.map((p) => ({
      nodeId: p.id,
      name: p.name,
      status: "ONLINE",
      lastHeartbeatAt: now,
      capabilities: {
        llm: true,
        stt: false,
        tts: false,
        wakeWord: false,
      },
      models: {
        llm: p.model,
      },
    }));

    return { data: items };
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

    const providers = listConfiguredCloudProviders(env);
    if (providers.length === 0) {
      throw new AppError(
        503,
        "AI_PROVIDER_NOT_CONFIGURED",
        "No Cloud AI API key (OpenAI or Gemini) is configured on the server.",
      );
    }

    const conversationId =
      typeof parsed.data.inputRef.conversationId === "string"
        ? parsed.data.inputRef.conversationId
        : null;

    const context = await withHouseholdContext(prisma, householdId, async (tx) => {
      const job = await tx.inferenceJob.create({
        data: {
          householdId,
          nodeId: null,
          jobType: parsed.data.jobType,
          policy: parsed.data.policy,
          status: "RUNNING",
          inputRef: parsed.data.inputRef as Prisma.InputJsonValue,
        },
      });

      let messages: Array<{ role: "USER" | "ASSISTANT" | "SYSTEM"; content: string }> = [];
      let locale: SupportedLocale = "en-IN";
      if (conversationId) {
        const convo = await tx.conversation.findFirst({
          where: { id: conversationId, householdId },
        });
        if (convo) {
          locale = convo.locale as SupportedLocale;
          const rows = await tx.message.findMany({
            where: { conversationId: convo.id, householdId },
            orderBy: { createdAt: "asc" },
            take: 30,
          });
          messages = rows.map((m) => ({ role: m.role, content: m.content }));
        }
      }
      return { job, messages, locale };
    });

    try {
      const cloudReply = await runCloudChat(env, context.messages, context.locale);
      const saved = await withHouseholdContext(prisma, householdId, async (tx) => {
        let assistantMessageId: string | null = null;
        if (conversationId) {
          const msg = await tx.message.create({
            data: {
              householdId,
              conversationId,
              role: "ASSISTANT",
              content: cloudReply.text,
              locale: context.locale,
            },
          });
          assistantMessageId = msg.id;
          await tx.conversation.update({
            where: { id: conversationId },
            data: { updatedAt: new Date() },
          });
        }
        const done = await tx.inferenceJob.update({
          where: { id: context.job.id },
          data: {
            status: "COMPLETED",
            resultRef: {
              provider: cloudReply.provider,
              model: cloudReply.model,
              ...(assistantMessageId ? { assistantMessageId } : {}),
            } as Prisma.InputJsonValue,
          },
        });
        return { done, assistantMessageId };
      });

      if (conversationId) {
        householdEvents.emitHousehold(householdId, WS_EVENTS.MESSAGE_CREATED, {
          id: saved.assistantMessageId,
          conversationId,
          role: "ASSISTANT",
          content: cloudReply.text,
          createdAt: new Date().toISOString(),
        });
      }

      const dto: InferenceJobDTO = {
        id: saved.done.id,
        nodeId: null,
        jobType: saved.done.jobType,
        policy: saved.done.policy,
        status: saved.done.status,
        errorCode: null,
        createdAt: saved.done.createdAt.toISOString(),
      };
      return reply.status(200).send({ data: dto });
    } catch (err) {
      request.log.error({ err }, "Cloud AI inference failed");
      await withHouseholdContext(prisma, householdId, async (tx) =>
        tx.inferenceJob.update({
          where: { id: context.job.id },
          data: { status: "FAILED", errorCode: "CLOUD_AI_ERROR" },
        }),
      );
      throw new AppError(502, "CLOUD_AI_ERROR", "Cloud AI providers failed to generate a response.");
    }
  });
}
