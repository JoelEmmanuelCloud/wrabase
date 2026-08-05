import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";

export const OPS_SESSION_COOKIE_NAME = "wrabase_ops_session";
const SESSION_TTL_MS = 12 * 60 * 60 * 1000;

function secret(): string {
  const value = process.env.PLATFORM_CONSOLE_SESSION_SECRET;
  if (!value) {
    throw new Error("PLATFORM_CONSOLE_SESSION_SECRET is not configured");
  }
  return value;
}

function sign(payload: string): string {
  return createHmac("sha256", secret()).update(payload).digest("hex");
}

export function checkOpsPassword(candidate: string): boolean {
  const expected = process.env.PLATFORM_CONSOLE_PASSWORD;
  if (!expected) {
    throw new Error("PLATFORM_CONSOLE_PASSWORD is not configured");
  }
  const expectedBuf = Buffer.from(expected);
  const candidateBuf = Buffer.from(candidate);
  return expectedBuf.length === candidateBuf.length && timingSafeEqual(expectedBuf, candidateBuf);
}

export function createOpsSessionToken(): string {
  const expiresAt = Date.now() + SESSION_TTL_MS;
  const payload = `ops.${expiresAt}`;
  return `${payload}.${sign(payload)}`;
}

export function verifyOpsSessionToken(token: string | undefined): boolean {
  if (!token) {
    return false;
  }
  const parts = token.split(".");
  if (parts.length !== 3) {
    return false;
  }
  const [prefix, expiresAtRaw, signature] = parts;
  if (prefix !== "ops") {
    return false;
  }
  const payload = `${prefix}.${expiresAtRaw}`;
  const expected = sign(payload);
  const expectedBuf = Buffer.from(expected);
  const providedBuf = Buffer.from(signature);
  if (expectedBuf.length !== providedBuf.length || !timingSafeEqual(expectedBuf, providedBuf)) {
    return false;
  }
  const expiresAt = Number(expiresAtRaw);
  return Number.isFinite(expiresAt) && Date.now() < expiresAt;
}

export const OPS_SESSION_MAX_AGE_SECONDS = SESSION_TTL_MS / 1000;
