import type { FastifyInstance } from "fastify";
import { API_ROUTES, type HealthResponseDTO } from "@hari-home-ai/api-contracts";
import type { BackendEnv } from "@hari-home-ai/validation";

export interface HealthProbes {
  checkDatabase: () => Promise<boolean>;
  checkRedis: () => Promise<boolean>;
}

export async function registerHealthRoutes(
  app: FastifyInstance,
  env: BackendEnv,
  probes: HealthProbes,
): Promise<void> {
  app.get(API_ROUTES.health.live, async (): Promise<HealthResponseDTO> => ({
    status: "ok",
    service: "hari-home-ai-backend",
    version: "0.1.0",
    environment: env.APP_ENV,
    timestamp: new Date().toISOString(),
  }));

  app.get(API_ROUTES.health.ready, async (_request, reply): Promise<HealthResponseDTO> => {
    const [dbUp, redisUp] = await Promise.all([probes.checkDatabase(), probes.checkRedis()]);
    const healthy = dbUp && redisUp;

    return reply.status(healthy ? 200 : 503).send({
      status: healthy ? "ok" : "degraded",
      service: "hari-home-ai-backend",
      version: "0.1.0",
      environment: env.APP_ENV,
      timestamp: new Date().toISOString(),
      checks: {
        database: dbUp ? "up" : "down",
        redis: redisUp ? "up" : "down",
      },
    });
  });
}

