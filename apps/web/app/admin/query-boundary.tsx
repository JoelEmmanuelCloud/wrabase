"use client";

import type { ReactNode } from "react";
import type { UseQueryResult } from "@tanstack/react-query";
import { Spinner, WarningCircle } from "@phosphor-icons/react/dist/ssr";

export function QueryBoundary<T>({
  query,
  empty,
  children,
}: {
  query: UseQueryResult<T>;
  empty?: (data: T) => boolean;
  children: (data: T) => ReactNode;
}) {
  if (query.isLoading) {
    return (
      <div className="flex items-center gap-2 py-12 text-[var(--color-fg-muted)]">
        <Spinner size={18} className="animate-spin" aria-hidden />
        <span className="text-sm">Loading…</span>
      </div>
    );
  }

  if (query.isError) {
    return (
      <div className="flex items-center gap-2 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] px-4 py-3 text-sm text-red-500">
        <WarningCircle size={18} aria-hidden />
        {(query.error as Error).message}
      </div>
    );
  }

  const data = query.data as T;
  if (empty?.(data)) {
    return <p className="py-12 text-sm text-[var(--color-fg-muted)]">Nothing here yet.</p>;
  }

  return <>{children(data)}</>;
}
