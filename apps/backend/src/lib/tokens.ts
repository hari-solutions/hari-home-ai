import type { FastifyReply } from "fastify";
import { jwtVerify, SignJWT } from "jose";
import type { BackendEnv } from "@hari-home-ai/validation";
import type { HouseholdRole } from "@hari-home-ai/shared-types";
import { UnauthorizedError } from "./errors.js";

export const ACCESS_COOKIE_NAME = "hari_access";
export const REFRESH_COOKIE_NAME = "hari_refresh";

export interface AccessTokenClaims {
  sub: string;
  sid: string;
  did: string;
  hid: string | null;
  role: HouseholdRole | null;
  typ: "access";
}

export interface RefreshTokenClaims {
  sub: string;
  sid: string;
  did: string;
  fam: string;
  typ: "refresh";
}

function encodeSecret(secret: string): Uint8Array {
  return new TextEncoder().encode(secret);
}

export async function signAccessToken(
  env: BackendEnv,
  claims: Omit<AccessTokenClaims, "typ">,
): Promise<string> {
  return new SignJWT({ ...claims, typ: "access" })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setIssuer("hari-home-ai")
    .setAudience("hari-home-ai-client")
    .setExpirationTime(`${env.JWT_ACCESS_TTL_SECONDS}s`)
    .sign(encodeSecret(env.JWT_ACCESS_SECRET));
}

export async function signRefreshToken(
  env: BackendEnv,
  claims: Omit<RefreshTokenClaims, "typ">,
): Promise<string> {
  return new SignJWT({ ...claims, typ: "refresh" })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setIssuer("hari-home-ai")
    .setAudience("hari-home-ai-refresh")
    .setExpirationTime(`${env.JWT_REFRESH_TTL_SECONDS}s`)
    .sign(encodeSecret(env.JWT_REFRESH_SECRET));
}

export async function verifyAccessToken(
  env: BackendEnv,
  token: string,
): Promise<AccessTokenClaims> {
  try {
    const { payload } = await jwtVerify(token, encodeSecret(env.JWT_ACCESS_SECRET), {
      issuer: "hari-home-ai",
      audience: "hari-home-ai-client",
    });
    if (
      payload.typ !== "access" ||
      typeof payload.sub !== "string" ||
      typeof payload.sid !== "string"
    ) {
      throw new UnauthorizedError("Invalid access token payload.");
    }
    return {
      sub: payload.sub,
      sid: payload.sid,
      did: String(payload.did ?? ""),
      hid: typeof payload.hid === "string" ? payload.hid : null,
      role: (payload.role as HouseholdRole | null) ?? null,
      typ: "access",
    };
  } catch (err) {
    if (err instanceof UnauthorizedError) throw err;
    throw new UnauthorizedError("Invalid or expired access token.");
  }
}

export async function verifyRefreshToken(
  env: BackendEnv,
  token: string,
): Promise<RefreshTokenClaims> {
  try {
    const { payload } = await jwtVerify(token, encodeSecret(env.JWT_REFRESH_SECRET), {
      issuer: "hari-home-ai",
      audience: "hari-home-ai-refresh",
    });
    if (
      payload.typ !== "refresh" ||
      typeof payload.sub !== "string" ||
      typeof payload.sid !== "string" ||
      typeof payload.fam !== "string"
    ) {
      throw new UnauthorizedError("Invalid refresh token payload.");
    }
    return {
      sub: payload.sub,
      sid: payload.sid,
      did: String(payload.did ?? ""),
      fam: payload.fam,
      typ: "refresh",
    };
  } catch (err) {
    if (err instanceof UnauthorizedError) throw err;
    throw new UnauthorizedError("Invalid or expired refresh token.");
  }
}

export function setAuthCookies(
  reply: FastifyReply,
  env: BackendEnv,
  accessToken: string,
  refreshToken: string,
): void {
  const isProd = env.NODE_ENV === "production";
  reply.setCookie(ACCESS_COOKIE_NAME, accessToken, {
    httpOnly: true,
    secure: isProd,
    sameSite: "lax",
    path: "/",
    maxAge: env.JWT_ACCESS_TTL_SECONDS,
  });
  reply.setCookie(REFRESH_COOKIE_NAME, refreshToken, {
    httpOnly: true,
    secure: isProd,
    sameSite: "lax",
    path: "/api/v1/auth",
    maxAge: env.JWT_REFRESH_TTL_SECONDS,
  });
}

export function clearAuthCookies(reply: FastifyReply, env: BackendEnv): void {
  const isProd = env.NODE_ENV === "production";
  reply.clearCookie(ACCESS_COOKIE_NAME, {
    httpOnly: true,
    secure: isProd,
    sameSite: "lax",
    path: "/",
  });
  reply.clearCookie(REFRESH_COOKIE_NAME, {
    httpOnly: true,
    secure: isProd,
    sameSite: "lax",
    path: "/api/v1/auth",
  });
}
