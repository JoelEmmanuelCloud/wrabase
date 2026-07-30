import jwt from "jsonwebtoken";

export interface SessionClaims {
  tenantId: string;
  userId: string;
  role: string;
}

const COOKIE_NAME = "wrabase_session";
const SESSION_TTL_SECONDS = 60 * 60 * 12;

function getSecret(): string {
  const secret = process.env.SESSION_JWT_SECRET;
  if (!secret) {
    throw new Error("SESSION_JWT_SECRET is not configured");
  }
  return secret;
}

export function signSession(claims: SessionClaims): string {
  return jwt.sign(claims, getSecret(), { expiresIn: SESSION_TTL_SECONDS });
}

export function verifySession(token: string): SessionClaims {
  return jwt.verify(token, getSecret()) as SessionClaims;
}

export const SESSION_COOKIE_NAME = COOKIE_NAME;
export const SESSION_COOKIE_MAX_AGE_MS = SESSION_TTL_SECONDS * 1000;
