import { describe, expect, it } from "vitest";
import { buildApp } from "../src/app.js";
import { API_ROUTES } from "@hari-home-ai/api-contracts";

const testEnv = {
  NODE_ENV: "test" as const,
  APP_ENV: "development" as const,
  LOG_LEVEL: "fatal" as const,
  BACKEND_HOST: "127.0.0.1",
  BACKEND_PORT: 4000,
  CORS_ALLOWED_ORIGINS: "http://localhost:3000",
  COOKIE_SECRET: "test-cookie-secret-with-at-least-32-chars",
  JWT_ACCESS_SECRET: "test-access-secret-with-at-least-32-chars",
  JWT_REFRESH_SECRET: "test-refresh-secret-with-at-least-32-chars",
  JWT_ACCESS_TTL_SECONDS: 900,
  JWT_REFRESH_TTL_SECONDS: 2592000,
  ENCRYPTION_MASTER_KEY_BASE64: Buffer.alloc(32, 7).toString("base64"),
  DATABASE_URL: "postgresql://hari_app:test@localhost:5432/hari_home_ai",
  REDIS_URL: "redis://localhost:6379/0",
  AI_NODE_HEARTBEAT_TIMEOUT_SECONDS: 45,
  AI_CLOUD_PROVIDER: "auto" as const,
  OPENAI_MODEL: "gpt-4o-mini",
  GEMINI_MODEL: "gemini-2.5-flash",
};

describe("Backend health endpoints", () => {
  it("returns ok on /health/live", async () => {
    const app = await buildApp(testEnv, {
      healthProbes: {
        checkDatabase: async () => true,
        checkRedis: async () => true,
      },
    });
    const res = await app.inject({ method: "GET", url: API_ROUTES.health.live });
    expect(res.statusCode).toBe(200);
    expect(res.json().status).toBe("ok");
    await app.close();
  });

  it("returns 200 on /health/ready when database and redis are up", async () => {
    const app = await buildApp(testEnv, {
      healthProbes: {
        checkDatabase: async () => true,
        checkRedis: async () => true,
      },
    });
    const res = await app.inject({ method: "GET", url: API_ROUTES.health.ready });
    expect(res.statusCode).toBe(200);
    expect(res.json().checks).toEqual({ database: "up", redis: "up" });
    await app.close();
  });

  it("returns 503 on /health/ready when a dependency is down", async () => {
    const app = await buildApp(testEnv, {
      healthProbes: {
        checkDatabase: async () => true,
        checkRedis: async () => false,
      },
    });
    const res = await app.inject({ method: "GET", url: API_ROUTES.health.ready });
    expect(res.statusCode).toBe(503);
    expect(res.json().checks).toEqual({ database: "up", redis: "down" });
    await app.close();
  });
});
