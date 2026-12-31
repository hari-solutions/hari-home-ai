import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import type { PrismaClient } from "@prisma/client";
import { API_ROUTES, type VoiceSettingsDTO } from "@hari-home-ai/api-contracts";
import { updateVoiceSettingsSchema } from "@hari-home-ai/validation";
import type { SupportedLocale } from "@hari-home-ai/shared-types";
import { ValidationError } from "../lib/errors.js";

export async function registerVoiceSettingsRoutes(
  app: FastifyInstance,
  prisma: PrismaClient,
  requireAuth: (request: FastifyRequest, reply: FastifyReply) => Promise<void>,
): Promise<void> {
  app.get(API_ROUTES.voiceSettings.root, { preHandler: [requireAuth] }, async (request) => {
    const settings = await prisma.voiceSettings.findUnique({
      where: { userId: request.authUser!.sub },
    });

    const dto: VoiceSettingsDTO = {
      preferredLocale: (settings?.preferredLocale as SupportedLocale | undefined) ?? "en-IN",
      wakeWordEnabled: settings?.wakeWordEnabled ?? false,
      speechRate: settings?.speechRate ?? 1.0,
      voiceProfile: settings?.voiceProfile ?? "default",
      updatedAt: settings?.updatedAt.toISOString() ?? null,
    };
    return { data: dto };
  });

  app.patch(API_ROUTES.voiceSettings.root, { preHandler: [requireAuth] }, async (request) => {
    const parsed = updateVoiceSettingsSchema.safeParse(request.body ?? {});
    if (!parsed.success) {
      throw new ValidationError(parsed.error.issues.map((i) => i.message).join("; "));
    }

    const updated = await prisma.voiceSettings.upsert({
      where: { userId: request.authUser!.sub },
      create: {
        userId: request.authUser!.sub,
        preferredLocale: parsed.data.preferredLocale ?? "en-IN",
        wakeWordEnabled: parsed.data.wakeWordEnabled ?? false,
        speechRate: parsed.data.speechRate ?? 1.0,
        voiceProfile: parsed.data.voiceProfile ?? "default",
      },
      update: {
        ...(parsed.data.preferredLocale !== undefined
          ? { preferredLocale: parsed.data.preferredLocale }
          : {}),
        ...(parsed.data.wakeWordEnabled !== undefined
          ? { wakeWordEnabled: parsed.data.wakeWordEnabled }
          : {}),
        ...(parsed.data.speechRate !== undefined ? { speechRate: parsed.data.speechRate } : {}),
        ...(parsed.data.voiceProfile !== undefined
          ? { voiceProfile: parsed.data.voiceProfile }
          : {}),
      },
    });

    const dto: VoiceSettingsDTO = {
      preferredLocale: updated.preferredLocale as SupportedLocale,
      wakeWordEnabled: updated.wakeWordEnabled,
      speechRate: updated.speechRate,
      voiceProfile: updated.voiceProfile,
      updatedAt: updated.updatedAt.toISOString(),
    };
    return { data: dto };
  });
}

