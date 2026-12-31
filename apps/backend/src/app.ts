import Fastify, { type FastifyInstance } from "fastify";
import cookie from "@fastify/cookie";
import cors from "@fastify/cors";
import helmet from "@fastify/helmet";
import rateLimit from "@fastify/rate-limit";
import websocket from "@fastify/websocket";
import type { PrismaClient } from "@prisma/client";
import type { Redis } from "ioredis";
import { randomUUID } from "node:crypto";
import {
  API_BASE_PATH,
  API_MODULE_NAMES,
} from "@hari-home-ai/api-contracts";
import type { ApiErrorEnvelope } from "@hari-home-ai/shared-types";
import type { BackendEnv } from "@hari-home-ai/validation";
import { AppError } from "./lib/errors.js";
import { probeDatabase } from "./lib/prisma.js";
import { probeRedis } from "./lib/redis.js";
import { registerAuthDecorators, extractAccessToken } from "./plugins/auth.js";
import { verifyAccessToken } from "./lib/tokens.js";
import { registerHealthRoutes, type HealthProbes } from "./routes/health.js";
import { registerAuthRoutes } from "./routes/auth.js";
import { registerHouseholdRoutes } from "./routes/households.js";
import { registerDeviceRoutes } from "./routes/devices.js";
import { registerConversationRoutes } from "./routes/conversations.js";
import { registerMemoryRoutes } from "./routes/memory.js";
import { registerEmergencyRoutes } from "./routes/emergency.js";
import { registerNotificationRoutes } from "./routes/notifications.js";
import { registerVoiceSettingsRoutes } from "./routes/voice-settings.js";
import { registerAiNodeRoutes } from "./routes/ai-nodes.js";
import { registerAuditLogRoutes } from "./routes/audit-logs.js";
import { registerUserRoutes } from "./routes/users.js";
import { registerMediaRoutes } from "./routes/media.js";
import { registerRoutineRoutes } from "./routes/routines.js";
import { householdEvents } from "./lib/events.js";

export interface AppDependencies {
  prisma?: PrismaClient;
  redis?: Redis;
  healthProbes?: HealthProbes;
}

export async function buildApp(
  env: BackendEnv,
  deps: AppDependencies = {},
): Promise<FastifyInstance> {
  const app = Fastify({
    trustProxy: true,
    genReqId: () => randomUUID(),
    logger: {
      level: env.LOG_LEVEL,
      redact: [
        "req.headers.authorization",
        "req.headers.cookie",
        "res.headers['set-cookie']",
        "*.password",
        "*.passwordHash",
        "*.token",
        "*.accessToken",
        "*.refreshToken",
      ],
    },
  });

  await app.register(helmet);
  await app.register(cors, {
    origin: env.CORS_ALLOWED_ORIGINS.split(",").map((origin) => origin.trim()),
    credentials: true,
  });
  await app.register(cookie, {
    secret: env.COOKIE_SECRET,
    parseOptions: {
      httpOnly: true,
      secure: env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
    },
  });
  await app.register(rateLimit, {
    max: 120,
    timeWindow: "1 minute",
    ...(deps.redis ? { redis: deps.redis } : {}),
  });
  await app.register(websocket);

  app.setErrorHandler((error: unknown, request, reply) => {
    const fastifyErr = error as { statusCode?: number; message?: string };
    const statusCode =
      error instanceof AppError
        ? error.statusCode
        : typeof fastifyErr.statusCode === "number" && fastifyErr.statusCode >= 400
          ? fastifyErr.statusCode
          : 500;
    const code =
      error instanceof AppError
        ? error.code
        : statusCode >= 500
          ? "INTERNAL_SERVER_ERROR"
          : "REQUEST_ERROR";

    if (statusCode >= 500) {
      request.log.error({ err: error }, "Unhandled server error");
    }

    const payload: ApiErrorEnvelope = {
      error: {
        code,
        message:
          statusCode >= 500
            ? "An unexpected error occurred."
            : (fastifyErr.message ?? "Request error."),
        requestId: request.id,
        timestamp: new Date().toISOString(),
      },
    };
    return reply.status(statusCode).send(payload);
  });

  const probes: HealthProbes = deps.healthProbes ?? {
    checkDatabase: async () => (deps.prisma ? probeDatabase(deps.prisma) : false),
    checkRedis: async () => (deps.redis ? probeRedis(deps.redis) : false),
  };

  await registerHealthRoutes(app, env, probes);

  const { requireAuth } = registerAuthDecorators(app, env, deps.prisma, deps.redis);

  if (deps.prisma) {
    await registerAuthRoutes(app, env, deps.prisma, requireAuth, deps.redis);
    await registerHouseholdRoutes(app, deps.prisma, requireAuth);
    await registerDeviceRoutes(app, env, deps.prisma, requireAuth, deps.redis);
    await registerConversationRoutes(app, deps.prisma, requireAuth);
    await registerMemoryRoutes(app, env, deps.prisma, requireAuth);
    await registerEmergencyRoutes(app, env, deps.prisma, requireAuth);
    await registerNotificationRoutes(app, deps.prisma, requireAuth);
    await registerVoiceSettingsRoutes(app, deps.prisma, requireAuth);
    await registerAiNodeRoutes(app, env, deps.prisma, requireAuth);
    await registerAuditLogRoutes(app, deps.prisma, requireAuth);
    await registerUserRoutes(app, deps.prisma, requireAuth);
    await registerMediaRoutes(app, deps.prisma, requireAuth);
    await registerRoutineRoutes(app, deps.prisma, requireAuth);
  }

  app.get(`${API_BASE_PATH}`, async () => ({
    apiVersion: "v1",
    modules: API_MODULE_NAMES,
    phase: "phase-4-full-platform-modules",
  }));

  // Authenticated WebSocket gateway: verifies token and streams household events.
  app.get("/ws", { websocket: true }, async (socket, request) => {
    const token = extractAccessToken(request);
    if (!token) {
      socket.close(1008, "Authentication required.");
      return;
    }
    try {
      const claims = await verifyAccessToken(env, token);
      socket.send(JSON.stringify({ event: "ws.connected", timestamp: new Date().toISOString() }));
      if (claims.hid) {
        const unsubscribe = householdEvents.subscribeHousehold(claims.hid, (evt) => {
          if (socket.readyState === 1) {
            socket.send(JSON.stringify({ event: evt.event, payload: evt.payload }));
          }
        });
        socket.on("close", unsubscribe);
      }
    } catch {
      socket.close(1008, "Invalid or expired token.");
    }
  });

  return app;
}
