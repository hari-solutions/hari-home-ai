import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import type { PrismaClient } from "@prisma/client";
import { randomUUID } from "node:crypto";
import {
  API_ROUTES,
  type AuthSessionResponseDTO,
  type AuthUserDTO,
} from "@hari-home-ai/api-contracts";
import {
  type BackendEnv,
  loginRequestSchema,
  refreshRequestSchema,
  registerRequestSchema,
  switchHouseholdSchema,
} from "@hari-home-ai/validation";
import type { HouseholdRole, SupportedLocale } from "@hari-home-ai/shared-types";
import { hashIp, hashOpaqueToken, hashPassword, verifyPassword } from "../lib/crypto.js";
import {
  ACCESS_COOKIE_NAME,
  clearAuthCookies,
  REFRESH_COOKIE_NAME,
  setAuthCookies,
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
} from "../lib/tokens.js";
import { ConflictError, UnauthorizedError, ValidationError } from "../lib/errors.js";
import type { Redis } from "ioredis";
import { markSessionsRevoked } from "../plugins/auth.js";

function toAuthUserDTO(
  user: {
    id: string;
    email: string;
    displayName: string;
    preferredLocale: string;
    createdAt: Date;
  },
  activeHouseholdId: string | null,
  role: HouseholdRole | null,
): AuthUserDTO {
  return {
    id: user.id,
    email: user.email,
    displayName: user.displayName,
    preferredLocale: user.preferredLocale as SupportedLocale,
    activeHouseholdId,
    role,
    createdAt: user.createdAt.toISOString(),
  };
}

function isPwaPlatform(platform: string): boolean {
  return platform === "PWA_DESKTOP" || platform === "PWA_MOBILE";
}

export async function registerAuthRoutes(
  app: FastifyInstance,
  env: BackendEnv,
  prisma: PrismaClient,
  requireAuth: (request: FastifyRequest, reply: FastifyReply) => Promise<void>,
  redis?: Redis,
): Promise<void> {
  app.post(
    API_ROUTES.auth.register,
    { config: { rateLimit: { max: 10, timeWindow: "1 minute" } } },
    async (request, reply) => {
      const parsed = registerRequestSchema.safeParse(request.body);
      if (!parsed.success) {
        throw new ValidationError(parsed.error.issues.map((i) => i.message).join("; "));
      }
      const { email, password, displayName, householdName, preferredLocale } = parsed.data;

      const existing = await prisma.user.findUnique({ where: { email } });
      if (existing) {
        throw new ConflictError("An account with this email already exists.");
      }

      const passwordHash = await hashPassword(password);
      const sessionId = randomUUID();
      const familyId = randomUUID();
      const deviceId = randomUUID();
      const refreshExpiresAt = new Date(Date.now() + env.JWT_REFRESH_TTL_SECONDS * 1000);

      const { user, household } = await prisma.$transaction(async (tx) => {
        const createdUser = await tx.user.create({
          data: {
            email,
            passwordHash,
            displayName,
            preferredLocale,
          },
        });
        const createdHousehold = await tx.household.create({
          data: {
            name: householdName ?? `${displayName}'s Home`,
            defaultLocale: preferredLocale,
          },
        });
        await tx.$executeRaw`SELECT set_config('app.current_household_id', ${createdHousehold.id}, true)`;
        await tx.householdMember.create({
          data: {
            householdId: createdHousehold.id,
            userId: createdUser.id,
            role: "OWNER",
          },
        });
        await tx.device.create({
          data: {
            id: deviceId,
            userId: createdUser.id,
            householdId: createdHousehold.id,
            name: "Web Browser",
            platform: "PWA_DESKTOP",
            lastSeenAt: new Date(),
          },
        });
        await tx.auditLog.create({
          data: {
            householdId: createdHousehold.id,
            actorUserId: createdUser.id,
            action: "auth.register",
            resource: "user",
            resourceId: createdUser.id,
            ipHash: hashIp(request.ip, env.COOKIE_SECRET),
          },
        });
        return { user: createdUser, household: createdHousehold };
      });

      const accessToken = await signAccessToken(env, {
        sub: user.id,
        sid: sessionId,
        did: deviceId,
        hid: household.id,
        role: "OWNER",
      });
      const refreshToken = await signRefreshToken(env, {
        sub: user.id,
        sid: sessionId,
        did: deviceId,
        fam: familyId,
      });

      await prisma.session.create({
        data: {
          id: sessionId,
          userId: user.id,
          deviceId,
          familyId,
          refreshTokenHash: hashOpaqueToken(refreshToken),
          expiresAt: refreshExpiresAt,
        },
      });

      setAuthCookies(reply, env, accessToken, refreshToken);

      const response: AuthSessionResponseDTO = {
        user: toAuthUserDTO(user, household.id, "OWNER"),
        deviceId,
        expiresInSeconds: env.JWT_ACCESS_TTL_SECONDS,
      };
      return reply.status(201).send({ data: response });
    },
  );

  app.post(
    API_ROUTES.auth.login,
    { config: { rateLimit: { max: 10, timeWindow: "1 minute" } } },
    async (request, reply) => {
      const parsed = loginRequestSchema.safeParse(request.body);
      if (!parsed.success) {
        throw new ValidationError(parsed.error.issues.map((i) => i.message).join("; "));
      }
      const { email, password, deviceName, platform } = parsed.data;

      const user = await prisma.user.findUnique({ where: { email } });
      if (!user || !user.isActive) {
        throw new UnauthorizedError("Invalid email or password.");
      }

      const passwordValid = await verifyPassword(user.passwordHash, password);
      if (!passwordValid) {
        throw new UnauthorizedError("Invalid email or password.");
      }

      const membership = await prisma.$transaction(async (tx) => {
        await tx.$executeRaw`SELECT set_config('app.current_user_id', ${user.id}, true)`;
        return tx.householdMember.findFirst({
          where: { userId: user.id },
          orderBy: { joinedAt: "asc" },
        });
      });
      if (!membership) {
        throw new UnauthorizedError("Account has no active household membership.");
      }

      const sessionId = randomUUID();
      const familyId = randomUUID();
      const device = await prisma.$transaction(async (tx) => {
        await tx.$executeRaw`SELECT set_config('app.current_household_id', ${membership.householdId}, true)`;
        const createdDevice = await tx.device.create({
          data: {
            userId: user.id,
            householdId: membership.householdId,
            name: deviceName ?? (platform === "ANDROID" ? "Android Device" : "Web Browser"),
            platform,
            lastSeenAt: new Date(),
          },
        });
        await tx.auditLog.create({
          data: {
            householdId: membership.householdId,
            actorUserId: user.id,
            action: "auth.login",
            resource: "session",
            resourceId: sessionId,
            ipHash: hashIp(request.ip, env.COOKIE_SECRET),
          },
        });
        return createdDevice;
      });

      const role = membership.role as HouseholdRole;
      const accessToken = await signAccessToken(env, {
        sub: user.id,
        sid: sessionId,
        did: device.id,
        hid: membership.householdId,
        role,
      });
      const refreshToken = await signRefreshToken(env, {
        sub: user.id,
        sid: sessionId,
        did: device.id,
        fam: familyId,
      });

      await prisma.session.create({
        data: {
          id: sessionId,
          userId: user.id,
          deviceId: device.id,
          familyId,
          refreshTokenHash: hashOpaqueToken(refreshToken),
          expiresAt: new Date(Date.now() + env.JWT_REFRESH_TTL_SECONDS * 1000),
        },
      });

      if (isPwaPlatform(platform)) {
        setAuthCookies(reply, env, accessToken, refreshToken);
      }

      const response: AuthSessionResponseDTO = {
        user: toAuthUserDTO(user, membership.householdId, role),
        deviceId: device.id,
        expiresInSeconds: env.JWT_ACCESS_TTL_SECONDS,
        ...(isPwaPlatform(platform) ? {} : { accessToken, refreshToken }),
      };
      return reply.status(200).send({ data: response });
    },
  );

  app.post(API_ROUTES.auth.refresh, async (request, reply) => {
    const parsed = refreshRequestSchema.safeParse(request.body ?? {});
    if (!parsed.success) {
      throw new ValidationError("Invalid refresh payload.");
    }
    const cookieRefresh = request.cookies?.[REFRESH_COOKIE_NAME];
    const incomingToken = parsed.data.refreshToken ?? cookieRefresh;
    if (!incomingToken) {
      throw new UnauthorizedError("Missing refresh token.");
    }

    const claims = await verifyRefreshToken(env, incomingToken);
    const tokenHash = hashOpaqueToken(incomingToken);
    const storedSession = await prisma.session.findUnique({
      where: { refreshTokenHash: tokenHash },
      include: { user: true },
    });

    if (!storedSession || storedSession.revokedAt) {
      // Reuse / replay protection: revoke entire token family.
      await prisma.session.updateMany({
        where: { familyId: claims.fam, revokedAt: null },
        data: { revokedAt: new Date() },
      });
      clearAuthCookies(reply, env);
      throw new UnauthorizedError("Refresh token revoked or reused.");
    }

    if (storedSession.expiresAt.getTime() < Date.now()) {
      clearAuthCookies(reply, env);
      throw new UnauthorizedError("Refresh token expired.");
    }

    const membership = await prisma.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT set_config('app.current_user_id', ${storedSession.userId}, true)`;
      return tx.householdMember.findFirst({
        where: { userId: storedSession.userId },
        orderBy: { joinedAt: "asc" },
      });
    });

    if (membership) {
      const device = await prisma.$transaction(async (tx) => {
        await tx.$executeRaw`SELECT set_config('app.current_household_id', ${membership.householdId}, true)`;
        return tx.device.findUnique({ where: { id: storedSession.deviceId } });
      });
      if (!device || device.revokedAt) {
        await prisma.session.updateMany({
          where: { familyId: claims.fam, revokedAt: null },
          data: { revokedAt: new Date() },
        });
        clearAuthCookies(reply, env);
        throw new UnauthorizedError("Device has been revoked.");
      }
    }

    const role = (membership?.role as HouseholdRole | undefined) ?? null;
    const newSessionId = randomUUID();
    const newAccessToken = await signAccessToken(env, {
      sub: storedSession.userId,
      sid: newSessionId,
      did: storedSession.deviceId,
      hid: membership?.householdId ?? null,
      role,
    });
    const newRefreshToken = await signRefreshToken(env, {
      sub: storedSession.userId,
      sid: newSessionId,
      did: storedSession.deviceId,
      fam: storedSession.familyId,
    });

    await prisma.$transaction(async (tx) => {
      await tx.session.update({
        where: { id: storedSession.id },
        data: { revokedAt: new Date() },
      });
      await tx.session.create({
        data: {
          id: newSessionId,
          userId: storedSession.userId,
          deviceId: storedSession.deviceId,
          familyId: storedSession.familyId,
          refreshTokenHash: hashOpaqueToken(newRefreshToken),
          expiresAt: new Date(Date.now() + env.JWT_REFRESH_TTL_SECONDS * 1000),
        },
      });
      if (membership) {
        await tx.$executeRaw`SELECT set_config('app.current_household_id', ${membership.householdId}, true)`;
        await tx.device.update({
          where: { id: storedSession.deviceId },
          data: { lastSeenAt: new Date() },
        });
      }
    });

    const usedCookie = Boolean(cookieRefresh && !parsed.data.refreshToken);
    if (usedCookie) {
      setAuthCookies(reply, env, newAccessToken, newRefreshToken);
    }

    const response: AuthSessionResponseDTO = {
      user: toAuthUserDTO(storedSession.user, membership?.householdId ?? null, role),
      deviceId: storedSession.deviceId,
      expiresInSeconds: env.JWT_ACCESS_TTL_SECONDS,
      ...(usedCookie ? {} : { accessToken: newAccessToken, refreshToken: newRefreshToken }),
    };
    return reply.status(200).send({ data: response });
  });

  app.post(API_ROUTES.auth.logout, async (request, reply) => {
    const cookieRefresh = request.cookies?.[REFRESH_COOKIE_NAME];
    const bodyParsed = refreshRequestSchema.safeParse(request.body ?? {});
    const token = bodyParsed.success
      ? (bodyParsed.data.refreshToken ?? cookieRefresh)
      : cookieRefresh;

    if (token) {
      const tokenHash = hashOpaqueToken(token);
      const sessions = await prisma.session.findMany({
        where: { refreshTokenHash: tokenHash, revokedAt: null },
        select: { id: true },
      });
      await prisma.session.updateMany({
        where: { refreshTokenHash: tokenHash, revokedAt: null },
        data: { revokedAt: new Date() },
      });
      await markSessionsRevoked(
        redis,
        sessions.map((s) => s.id),
        env.JWT_ACCESS_TTL_SECONDS,
      );
    }
    clearAuthCookies(reply, env);
    return reply.status(204).send();
  });

  app.get(API_ROUTES.auth.me, { preHandler: [requireAuth] }, async (request) => {
    const userId = request.authUser!.sub;
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user || !user.isActive) {
      throw new UnauthorizedError("Account is inactive.");
    }
    const membership = await prisma.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT set_config('app.current_user_id', ${user.id}, true)`;
      return tx.householdMember.findFirst({
        where: { userId: user.id },
        orderBy: { joinedAt: "asc" },
      });
    });
    return {
      data: toAuthUserDTO(
        user,
        request.authUser!.hid ?? membership?.householdId ?? null,
        request.authUser!.role ?? (membership?.role as HouseholdRole | undefined) ?? null,
      ),
    };
  });

  app.post(
    API_ROUTES.auth.switchHousehold,
    { preHandler: [requireAuth] },
    async (request, reply) => {
      const parsed = switchHouseholdSchema.safeParse(request.body);
      if (!parsed.success) throw new ValidationError("Invalid householdId.");

      const userId = request.authUser!.sub;
      const membership = await prisma.$transaction(async (tx) => {
        await tx.$executeRaw`SELECT set_config('app.current_user_id', ${userId}, true)`;
        return tx.householdMember.findFirst({
          where: { userId, householdId: parsed.data.householdId },
        });
      });
      if (!membership) {
        throw new UnauthorizedError("You are not a member of the requested household.");
      }

      const role = membership.role as HouseholdRole;
      const newAccessToken = await signAccessToken(env, {
        sub: userId,
        sid: request.authUser!.sid,
        did: request.authUser!.did,
        hid: membership.householdId,
        role,
      });

      const isProd = env.NODE_ENV === "production";
      reply.setCookie(ACCESS_COOKIE_NAME, newAccessToken, {
        httpOnly: true,
        secure: isProd,
        sameSite: "lax",
        path: "/",
        maxAge: env.JWT_ACCESS_TTL_SECONDS,
      });

      return reply.status(200).send({
        data: {
          activeHouseholdId: membership.householdId,
          role,
        },
      });
    },
  );
}
