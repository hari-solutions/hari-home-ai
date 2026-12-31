import { buildApp } from "./app.js";
import { loadEnv } from "./config/env.js";
import { createPrismaClient } from "./lib/prisma.js";
import { createRedisClient } from "./lib/redis.js";

async function start(): Promise<void> {
  const env = loadEnv();
  const prisma = createPrismaClient(env.DATABASE_URL);
  const redis = createRedisClient(env.REDIS_URL);

  const app = await buildApp(env, { prisma, redis });

  app.addHook("onClose", async () => {
    await prisma.$disconnect();
    redis.disconnect();
  });

  const shutdown = async (signal: string): Promise<void> => {
    app.log.info({ signal }, "Shutting down Hari Home AI backend");
    await app.close();
    process.exit(0);
  };

  process.on("SIGINT", () => void shutdown("SIGINT"));
  process.on("SIGTERM", () => void shutdown("SIGTERM"));

  try {
    await app.listen({ host: env.BACKEND_HOST, port: env.BACKEND_PORT });
  } catch (err) {
    app.log.fatal({ err }, "Failed to start Hari Home AI backend");
    await prisma.$disconnect();
    redis.disconnect();
    process.exit(1);
  }
}

void start();
