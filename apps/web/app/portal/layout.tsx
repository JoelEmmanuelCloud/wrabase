"use client";

import { type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ChartBar,
  ClipboardText,
  FileText,
  Package,
  Receipt,
  SignOut,
  Spinner,
  Stack,
  Truck,
  WarningCircle,
} from "@phosphor-icons/react/dist/ssr";
import { WrabaseMark } from "@/components/logo";
import { API_URL } from "@/lib/api";
import { PortalProvider, usePortal } from "./portal-context";

const NAV_ITEMS = [
  { href: "/portal", label: "Overview", icon: Package, exact: true },
  { href: "/portal/shipments", label: "Shipments", icon: Truck },
  { href: "/portal/stock", label: "Stock", icon: Stack },
  { href: "/portal/storage-report", label: "Storage report", icon: ChartBar },
  { href: "/portal/invoices", label: "Invoices", icon: Receipt },
  { href: "/portal/requests", label: "Requests", icon: ClipboardText },
  { href: "/portal/documents", label: "Documents", icon: FileText },
];

function PortalShell({ children }: { children: ReactNode }) {
  const state = usePortal();
  const pathname = usePathname();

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
        <WrabaseMark size={32} />
        <p className="max-w-sm text-[var(--color-fg-muted)]">
          You&apos;re not signed in to the client portal. Use the sign-in link from your invitation email to
          continue.
        </p>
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

  const { me } = state;

  return (
    <div className="flex min-h-dvh">
      <aside className="hidden w-64 shrink-0 flex-col border-r border-[var(--color-border)] bg-[var(--color-surface)] sm:flex">
        <div className="flex items-center gap-3 px-6 py-5">
          <WrabaseMark size={26} />
          <span className="text-sm font-semibold text-[var(--color-fg)]">{me.tenant.name}</span>
        </div>
        <nav className="flex flex-1 flex-col gap-1 px-3">
          {NAV_ITEMS.map((item) => {
            const active = item.exact ? pathname === item.href : pathname.startsWith(item.href);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition ${
                  active
                    ? "bg-[var(--color-fg)] text-[var(--color-bg)]"
                    : "text-[var(--color-fg-muted)] hover:bg-[var(--color-surface-raised)] hover:text-[var(--color-fg)]"
                }`}
              >
                <Icon size={18} aria-hidden />
                {item.label}
              </Link>
            );
          })}
        </nav>
        <div className="border-t border-[var(--color-border)] px-6 py-4">
          <p className="truncate text-sm font-medium text-[var(--color-fg)]">{me.tenantCustomer.name}</p>
          <p className="truncate text-xs text-[var(--color-fg-muted)]">{me.tenantCustomerUser.email}</p>
          <a
            href={`${API_URL}/portal/auth/logout`}
            className="mt-3 inline-flex items-center gap-2 text-xs font-medium text-[var(--color-fg-muted)] transition hover:text-[var(--color-fg)]"
          >
            <SignOut size={14} aria-hidden />
            Sign out
          </a>
        </div>
      </aside>

      <div className="flex-1">
        <header className="flex items-center justify-between border-b border-[var(--color-border)] px-6 py-4 sm:hidden">
          <div className="flex items-center gap-3">
            <WrabaseMark size={24} />
            <span className="text-sm font-semibold text-[var(--color-fg)]">{me.tenant.name}</span>
          </div>
          <a href={`${API_URL}/portal/auth/logout`} className="text-[var(--color-fg-muted)]">
            <SignOut size={18} aria-hidden />
          </a>
        </header>
        <main className="mx-auto max-w-5xl px-6 py-10">{children}</main>
      </div>
    </div>
  );
}

export default function PortalLayout({ children }: { children: ReactNode }) {
  return (
    <PortalProvider>
      <PortalShell>{children}</PortalShell>
    </PortalProvider>
  );
}
