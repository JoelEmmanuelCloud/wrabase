"use client";

import { useEffect, useState } from "react";
import { SignOut, Spinner, WarningCircle } from "@phosphor-icons/react/dist/ssr";
import { WrabaseMark } from "@/components/logo";
import { apiFetch, ApiError, API_URL } from "@/lib/api";

interface Tenant {
  id: string;
  name: string;
  slug: string;
  baseCurrency: string;
}

interface AppUser {
  id: string;
  name: string;
  email: string;
  role: string;
}

type LoadState =
  | { status: "loading" }
  | { status: "unauthenticated" }
  | { status: "error"; message: string }
  | { status: "ready"; tenant: Tenant; user: AppUser };

export default function DashboardPage() {
  const [state, setState] = useState<LoadState>({ status: "loading" });

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const [tenant, user] = await Promise.all([
          apiFetch<Tenant>("/tenants/me"),
          apiFetch<AppUser>("/users/me"),
        ]);
        if (!cancelled) {
          setState({ status: "ready", tenant, user });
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

  if (state.status === "loading") {
    return (
      <div className="flex min-h-dvh items-center justify-center">
        <Spinner size={28} className="animate-spin text-[var(--color-fg-muted)]" aria-hidden />
        <span className="sr-only">Loading</span>
      </div>
    );
  }

  if (state.status === "unauthenticated") {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center gap-4 px-6 text-center">
        <p className="text-[var(--color-fg-muted)]">You are not logged in.</p>
        <a
          href={`${API_URL}/auth/login`}
          className="rounded-lg bg-[var(--color-fg)] px-5 py-2.5 text-sm font-semibold text-[var(--color-bg)] transition hover:opacity-90"
        >
          Log in
        </a>
      </div>
    );
  }

  if (state.status === "error") {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center gap-3 px-6 text-center">
        <WarningCircle size={28} className="text-red-500" aria-hidden />
        <p className="text-[var(--color-fg-muted)]">Something went wrong: {state.message}</p>
      </div>
    );
  }

  const initials = state.user.name
    .split(" ")
    .map((part) => part[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <div className="min-h-dvh">
      <header className="border-b border-[var(--color-border)]">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-3">
            <WrabaseMark size={28} />
            <span className="text-sm font-semibold text-[var(--color-fg)]">{state.tenant.name}</span>
          </div>
          <a
            href={`${API_URL}/auth/logout`}
            className="inline-flex items-center gap-2 rounded-lg border border-[var(--color-border)] px-3 py-2 text-sm font-medium text-[var(--color-fg-muted)] transition hover:text-[var(--color-fg)]"
          >
            <SignOut size={16} aria-hidden />
            Log out
          </a>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-6 py-10">
        <h1 className="text-2xl font-bold text-[var(--color-fg)]">Welcome back, {state.user.name.split(" ")[0]}</h1>
        <p className="mt-1 text-sm text-[var(--color-fg-muted)]">
          Here&apos;s what&apos;s set up for {state.tenant.name}.
        </p>

        <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2">
          <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6">
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[var(--color-fg)] text-sm font-semibold text-[var(--color-bg)]">
                {initials}
              </div>
              <div>
                <p className="font-medium text-[var(--color-fg)]">{state.user.name}</p>
                <p className="text-sm text-[var(--color-fg-muted)]">{state.user.email}</p>
              </div>
            </div>
            <dl className="mt-6 space-y-2 text-sm">
              <div className="flex justify-between">
                <dt className="text-[var(--color-fg-muted)]">Role</dt>
                <dd className="font-medium capitalize text-[var(--color-fg)]">{state.user.role}</dd>
              </div>
            </dl>
          </div>

          <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6">
            <p className="text-sm font-medium text-[var(--color-fg-muted)]">Tenant</p>
            <p className="mt-1 text-lg font-semibold text-[var(--color-fg)]">{state.tenant.name}</p>
            <dl className="mt-6 space-y-2 text-sm">
              <div className="flex justify-between">
                <dt className="text-[var(--color-fg-muted)]">Slug</dt>
                <dd className="font-medium text-[var(--color-fg)]">{state.tenant.slug}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[var(--color-fg-muted)]">Base currency</dt>
                <dd className="font-medium text-[var(--color-fg)]">{state.tenant.baseCurrency}</dd>
              </div>
            </dl>
          </div>
        </div>
      </main>
    </div>
  );
}
