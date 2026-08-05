"use client";

import Link from "next/link";
import { ArrowRight } from "@phosphor-icons/react/dist/ssr";
import { usePortal } from "./portal-context";
import { usePortalData } from "./use-portal-data";
import { Card, PageHeader, StateBoundary } from "./ui";

interface CountResponse {
  length: number;
}

function StatCard({ href, label, path }: { href: string; label: string; path: string }) {
  const state = usePortalData<unknown[]>(path);
  return (
    <Link href={href}>
      <Card className="transition hover:border-[var(--color-fg-muted)]">
        <p className="text-sm font-medium text-[var(--color-fg-muted)]">{label}</p>
        <StateBoundary state={state}>
          {(data) => <p className="mt-2 text-3xl font-bold text-[var(--color-fg)]">{(data as CountResponse).length}</p>}
        </StateBoundary>
        <span className="mt-4 inline-flex items-center gap-1 text-xs font-medium text-[var(--color-fg-muted)]">
          View all <ArrowRight size={12} aria-hidden />
        </span>
      </Card>
    </Link>
  );
}

export default function PortalOverviewPage() {
  const state = usePortal();
  const name = state.status === "ready" ? state.me.tenantCustomer.name : "";

  return (
    <div>
      <PageHeader title={`Welcome back${name ? `, ${name}` : ""}`} description="Here's a snapshot of your account." />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard href="/portal/shipments" label="Shipments" path="/portal/shipments" />
        <StatCard href="/portal/requests" label="Requests" path="/portal/cases" />
        <StatCard href="/portal/invoices" label="Invoices" path="/portal/invoices" />
        <StatCard href="/portal/documents" label="Documents" path="/portal/documents" />
      </div>
    </div>
  );
}
