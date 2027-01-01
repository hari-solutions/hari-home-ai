import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import type { PrismaClient } from "@prisma/client";
import { randomUUID } from "node:crypto";
import { API_ROUTES, type MediaAssetDTO } from "@hari-home-ai/api-contracts";
import {
  assetIdParamSchema,
  type BackendEnv,
  createMediaAssetSchema,
  spotifySearchQuerySchema,
} from "@hari-home-ai/validation";
import { withHouseholdContext } from "../lib/prisma.js";
import { requireRole } from "../plugins/auth.js";
import {
  buildSpotifyAuthorizeUrl,
  getSpotifyStatus,
  searchSpotifyCatalog,
} from "../lib/spotify.js";
import { AppError, ForbiddenError, NotFoundError, ValidationError } from "../lib/errors.js";

export async function registerMediaRoutes(
  app: FastifyInstance,
  env: BackendEnv,
  prisma: PrismaClient,
  requireAuth: (request: FastifyRequest, reply: FastifyReply) => Promise<void>,
): Promise<void> {
  app.get(API_ROUTES.media.spotifyStatus, { preHandler: [requireAuth] }, async () => ({
    data: getSpotifyStatus(env),
  }));

  app.get(API_ROUTES.media.spotifyAuthUrl, { preHandler: [requireAuth] }, async () => {
    const url = buildSpotifyAuthorizeUrl(env, randomUUID());
    if (!url) {
      throw new AppError(
        503,
        "SPOTIFY_NOT_CONFIGURED",
        "Set SPOTIFY_CLIENT_ID, SPOTIFY_CLIENT_SECRET, and SPOTIFY_REDIRECT_URI on the server.",
      );
    }
    return { data: { authorizeUrl: url } };
  });

  app.get(API_ROUTES.media.spotifySearch, { preHandler: [requireAuth] }, async (request) => {
    const status = getSpotifyStatus(env);
    if (!status.configured) {
      throw new AppError(
        503,
        "SPOTIFY_NOT_CONFIGURED",
        "Spotify API credentials are not configured on the server yet.",
      );
    }
    const parsed = spotifySearchQuerySchema.safeParse(request.query ?? {});
    if (!parsed.success) {
      throw new ValidationError(parsed.error.issues.map((i) => i.message).join("; "));
    }
    try {
      const items = await searchSpotifyCatalog(env, parsed.data.q, parsed.data.type, parsed.data.limit);
      return { data: items };
    } catch (err) {
      request.log.error({ err }, "Spotify search failed");
      throw new AppError(502, "SPOTIFY_API_ERROR", "Spotify catalog search failed.");
    }
  });

  app.get(API_ROUTES.media.root, { preHandler: [requireAuth] }, async (request) => {
    const householdId = request.authUser?.hid;
    if (!householdId) throw new ForbiddenError("No active household selected.");

    const rows = await withHouseholdContext(prisma, householdId, async (tx) =>
      tx.mediaAsset.findMany({
        where: { householdId },
        orderBy: { createdAt: "desc" },
        take: 100,
      }),
    );

    const items: MediaAssetDTO[] = rows.map((m) => ({
      id: m.id,
      title: m.title,
      mimeType: m.mimeType,
      storageKey: m.storageKey,
      sizeBytes: Number(m.sizeBytes),
      durationMs: m.durationMs,
      createdAt: m.createdAt.toISOString(),
    }));
    return { data: items };
  });

  app.post(API_ROUTES.media.root, { preHandler: [requireAuth] }, async (request, reply) => {
    requireRole(request, ["OWNER", "ADMIN", "ADULT"]);
    const householdId = request.authUser?.hid;
    if (!householdId) throw new ForbiddenError("No active household selected.");

    const parsed = createMediaAssetSchema.safeParse(request.body);
    if (!parsed.success) {
      throw new ValidationError(parsed.error.issues.map((i) => i.message).join("; "));
    }

    const created = await withHouseholdContext(prisma, householdId, async (tx) =>
      tx.mediaAsset.create({
        data: {
          householdId,
          title: parsed.data.title,
          mimeType: parsed.data.mimeType,
          storageKey: parsed.data.storageKey,
          sizeBytes: BigInt(parsed.data.sizeBytes),
          durationMs: parsed.data.durationMs ?? null,
        },
      }),
    );

    const dto: MediaAssetDTO = {
      id: created.id,
      title: created.title,
      mimeType: created.mimeType,
      storageKey: created.storageKey,
      sizeBytes: Number(created.sizeBytes),
      durationMs: created.durationMs,
      createdAt: created.createdAt.toISOString(),
    };
    return reply.status(201).send({ data: dto });
  });

  app.delete(
    `${API_ROUTES.media.root}/:assetId`,
    { preHandler: [requireAuth] },
    async (request, reply) => {
      requireRole(request, ["OWNER", "ADMIN", "ADULT"]);
      const householdId = request.authUser?.hid;
      if (!householdId) throw new ForbiddenError("No active household selected.");

      const params = assetIdParamSchema.safeParse(request.params);
      if (!params.success) throw new ValidationError("Invalid media asset ID.");

      const deleted = await withHouseholdContext(prisma, householdId, async (tx) => {
        const res = await tx.mediaAsset.deleteMany({
          where: { id: params.data.assetId, householdId },
        });
        return res.count > 0;
      });
      if (!deleted) throw new NotFoundError("Media asset not found.");
      return reply.status(204).send();
    },
  );
}
