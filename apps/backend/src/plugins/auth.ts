import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import type { PrismaClient } from "@prisma/client";
import type { Redis } from "ioredis";
import type { BackendEnv } from "@hari-home-ai/validation";
import type { HouseholdRole } from "@hari-home-ai/shared-types";
import { ACCESS_COOKIE_NAME, type AccessTokenClaims, verifyAccessToken } from "../lib/tokens.js";
import { ForbiddenError, UnauthorizedError } from "../lib/errors.js";

declare module "fastify" {
  interface FastifyRequest {
    authUser?: AccessTokenClaims;
  }
}

const REVOKED_KEY_PREFIX = "revoked:sid:";

export async function markSessionsRevoked(
  redis: Redis | undefined,
  sessionIds: string[],
  ttlSeconds: number,
): Promise<void> {
  if (!redis || sessionIds.length === 0) return;
  try {
    if (redis.status === "wait") await redis.connect();
    const pipeline = redis.pipeline();
    for (const sid of sessionIds) {
      pipeline.set(`${REVOKED_KEY_PREFIX}${sid}`, "1", "EX", ttlSeconds);
    }
    await pipeline.exec();
  } catch {
    // DB check in requireAuth provides authoritative fallback if Redis is unavailable.
  }
}

export function extractAccessToken(request: FastifyRequest): string | null {
  const authHeader = request.headers.authorization;
  if (authHeader?.startsWith("Bearer ")) {
    const token = authHeader.slice(7).trim();
    if (token.length > 0) return token;
  }
  const cookieToken = request.cookies?.[ACCESS_COOKIE_NAME];
  if (typeof cookieToken === "string" && cookieToken.length > 0) {
    return cookieToken;
  }
  return null;
}

export function createRequireAuth(
  env: BackendEnv,
  prisma?: PrismaClient,
  redis?: Redis,
) {
  return async function requireAuth(request: FastifyRequest, _reply: FastifyReply): Promise<void> {
    const token = extractAccessToken(request);
    if (!token) {
      throw new UnauthorizedError("Missing authentication token.");
    }
    const claims = await verifyAccessToken(env, token);

    // Immediate revocation check: fast Redis denylist first, authoritative DB check fallback.
    if (redis) {
      try {
        if (redis.status === "wait") await redis.connect();
        const revoked = await redis.get(`${REVOKED_KEY_PREFIX}${claims.sid}`);
        if (revoked === "1") {
          throw new UnauthorizedError("Session has been revoked.");
        }
      } catch (err) {
        if (err instanceof UnauthorizedError) throw err;
      }
    }

    if (prisma) {
      const session = await prisma.session.findUnique({
        where: { id: claims.sid },
        select: { revokedAt: true, expiresAt: true },
      });
      if (!session || session.revokedAt || session.expiresAt.getTime() < Date.now()) {
        throw new UnauthorizedError("Session has been revoked or expired.");
      }
    }

    request.authUser = claims;
  };
}

export function requireRole(request: FastifyRequest, allowed: readonly HouseholdRole[]): void {
  const role = request.authUser?.role;
  if (!role || !allowed.includes(role)) {
    throw new ForbiddenError("Insufficient household role for this action.");
  }
}

export function registerAuthDecorators(
  _app: FastifyInstance,
  env: BackendEnv,
  prisma?: PrismaClient,
  redis?: Redis,
): {
  requireAuth: (request: FastifyRequest, reply: FastifyReply) => Promise<void>;
} {
  return {
    requireAuth: createRequireAuth(env, prisma, redis),
  };
}
