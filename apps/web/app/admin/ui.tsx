"use client";

import type { ReactNode } from "react";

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
