import { AsyncLocalStorage } from "node:async_hooks";

export interface RequestContext {
  tenantId: string;
  userId: string;
  role: string;
  authKind: "session" | "api_key" | "portal_session";
  tenantCustomerId?: string;
  tenantCustomerUserId?: string;
}

export const requestContextStorage = new AsyncLocalStorage<RequestContext>();

export function getRequestContext(): RequestContext {
  const ctx = requestContextStorage.getStore();
  if (!ctx) {
    throw new Error("Request context accessed outside of an authenticated request");
  }
  return ctx;
}

export function tryGetRequestContext(): RequestContext | undefined {
  return requestContextStorage.getStore();
}
