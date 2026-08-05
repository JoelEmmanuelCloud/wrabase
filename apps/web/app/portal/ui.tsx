"use client";

import type { ReactNode } from "react";
import { Spinner, WarningCircle } from "@phosphor-icons/react/dist/ssr";

type DataState<T> =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "ready"; data: T };

export function StateBoundary<T>({
  state,
  empty,
  children,
}: {
  state: DataState<T>;
  empty?: (data: T) => boolean;
  children: (data: T) => ReactNode;
}) {
  if (state.status === "loading") {
    return (
      <div className="flex items-center gap-2 py-12 text-[var(--color-fg-muted)]">
        <Spinner size={18} className="animate-spin" aria-hidden />
        <span className="text-sm">Loading…</span>
      </div>
    );
  }

  if (state.status === "error") {
    return (
      <div className="flex items-center gap-2 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] px-4 py-3 text-sm text-red-500">
        <WarningCircle size={18} aria-hidden />
        {state.message}
      </div>
    );
  }

  if (empty?.(state.data)) {
    return <p className="py-12 text-sm text-[var(--color-fg-muted)]">Nothing here yet.</p>;
  }

  return <>{children(state.data)}</>;
}

export function PageHeader({ title, description, action }: { title: string; description?: string; action?: ReactNode }) {
  return (
    <div className="mb-8 flex items-start justify-between gap-4">
      <div>
        <h1 className="text-2xl font-bold text-[var(--color-fg)]">{title}</h1>
        {description ? <p className="mt-1 text-sm text-[var(--color-fg-muted)]">{description}</p> : null}
      </div>
      {action}
    </div>
  );
}

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <div className={`rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6 ${className}`}>
      {children}
    </div>
  );
}

export function Badge({ tone, children }: { tone: "neutral" | "success" | "warning" | "danger"; children: ReactNode }) {
  const toneClasses: Record<typeof tone, string> = {
    neutral: "bg-[var(--color-surface-raised)] text-[var(--color-fg-muted)]",
    success: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
    warning: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
    danger: "bg-red-500/10 text-red-600 dark:text-red-400",
  };
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${toneClasses[tone]}`}>
      {children}
    </span>
  );
}

export function Table({ children }: { children: ReactNode }) {
  return (
    <div className="overflow-x-auto rounded-xl border border-[var(--color-border)]">
      <table className="w-full min-w-full divide-y divide-[var(--color-border)] text-sm">{children}</table>
    </div>
  );
}
