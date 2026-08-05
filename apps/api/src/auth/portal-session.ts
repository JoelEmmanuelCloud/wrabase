import jwt from "jsonwebtoken";

export interface PortalSessionClaims {
  tenantId: string;
  tenantCustomerId: string;
  tenantCustomerUserId: string;
}

export interface PortalLoginState {
  tenantId: string;
}

const COOKIE_NAME = "wrabase_portal_session";
const SESSION_TTL_SECONDS = 60 * 60 * 12;
const LOGIN_STATE_TTL_SECONDS = 60 * 10;
const SESSION_AUDIENCE = "portal-session";
const LOGIN_STATE_AUDIENCE = "portal-login-state";

function getSecret(): string {
  const secret = process.env.SESSION_JWT_SECRET;
  if (!secret) {
    throw new Error("SESSION_JWT_SECRET is not configured");
  }
  return secret;
}

export function signPortalSession(claims: PortalSessionClaims): string {
  return jwt.sign(claims, getSecret(), { expiresIn: SESSION_TTL_SECONDS, audience: SESSION_AUDIENCE });
}

export function verifyPortalSession(token: string): PortalSessionClaims {
  return jwt.verify(token, getSecret(), { audience: SESSION_AUDIENCE }) as PortalSessionClaims;
}

export function signPortalLoginState(state: PortalLoginState): string {
  return jwt.sign(state, getSecret(), { expiresIn: LOGIN_STATE_TTL_SECONDS, audience: LOGIN_STATE_AUDIENCE });
}

export function verifyPortalLoginState(token: string): PortalLoginState {
  return jwt.verify(token, getSecret(), { audience: LOGIN_STATE_AUDIENCE }) as PortalLoginState;
}

export const PORTAL_SESSION_COOKIE_NAME = COOKIE_NAME;
export const PORTAL_SESSION_COOKIE_MAX_AGE_MS = SESSION_TTL_SECONDS * 1000;
