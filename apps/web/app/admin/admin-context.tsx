"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { apiFetch, ApiError } from "@/lib/api";

export interface AdminTenant {
  id: string;
  name: string;
  slug: string;
  baseCurrency: string;
}

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: "admin" | "manager" | "ops" | "driver";
  branchId: string | null;
  departmentId: string | null;
}

export interface AdminMe {
  tenant: AdminTenant;
  user: AdminUser;
}

type AdminState =
  | { status: "loading" }
  | { status: "unauthenticated" }
  | { status: "error"; message: string }
  | { status: "ready"; me: AdminMe };

const AdminContext = createContext<AdminState>({ status: "loading" });

export function AdminProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AdminState>({ status: "loading" });

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const [tenant, user] = await Promise.all([
          apiFetch<AdminTenant>("/tenants/me"),
          apiFetch<AdminUser>("/users/me"),
        ]);
        if (!cancelled) {
          setState({ status: "ready", me: { tenant, user } });
        }
      } catch (error) {
        if (cancelled) return;
        if (error instanceof ApiError && error.status === 401) {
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

  return <AdminContext.Provider value={state}>{children}</AdminContext.Provider>;
}

export function useAdmin(): AdminState {
  return useContext(AdminContext);
}

export function useIsAdmin(): boolean {
  const state = useAdmin();
  return state.status === "ready" && state.me.user.role === "admin";
}
