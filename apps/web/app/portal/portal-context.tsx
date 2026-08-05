"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { apiFetch, ApiError } from "@/lib/api";

export interface PortalTenant {
  id: string;
  name: string;
  slug: string;
  baseCurrency: string;
}

export interface PortalTenantCustomer {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
}

export interface PortalTenantCustomerUser {
  id: string;
  email: string;
}

export interface PortalMe {
  tenant: PortalTenant;
  tenantCustomer: PortalTenantCustomer;
  tenantCustomerUser: PortalTenantCustomerUser;
}

type PortalState =
  | { status: "loading" }
  | { status: "unauthenticated" }
  | { status: "error"; message: string }
  | { status: "ready"; me: PortalMe };

const PortalContext = createContext<PortalState>({ status: "loading" });

export function PortalProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<PortalState>({ status: "loading" });

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const me = await apiFetch<PortalMe>("/portal/me");
        if (!cancelled) {
          setState({ status: "ready", me });
        }
      } catch (error) {
        if (cancelled) return;
        if (error instanceof ApiError && (error.status === 401 || error.status === 403)) {
          setState({ status: "unauthenticated" });
        } else {
          setState({ status: "error", message: (error as Error).message });
        }
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, []);

  return <PortalContext.Provider value={state}>{children}</PortalContext.Provider>;
}

export function usePortal(): PortalState {
  return useContext(PortalContext);
}
