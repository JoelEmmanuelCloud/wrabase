"use client";

import { type ComponentType, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Archive,
  ArrowsLeftRight,
  Bell,
  Blueprint,
  Books,
  Buildings,
  Calculator,
  CalendarCheck,
  Car,
  ChartBar,
  ChartLineUp,
  ChartPie,
  ClockCountdown,
  FileText,
  FlowArrow,
  FolderOpen,
  Gauge,
  HandCoins,
  Handshake,
  House,
  Invoice,
  Key,
  MapPin,
  MinusCircle,
  Money,
  Package,
  Percent,
  PiggyBank,
  QrCode,
  Queue,
  Receipt,
  Ruler,
  ShippingContainer,
  ShoppingCart,
  SignOut,
  Spinner,
  Stack,
  Stamp,
  TreeStructure,
  TrendUp,
  Truck,
  UsersThree,
  Wallet,
  WarningCircle,
} from "@phosphor-icons/react/dist/ssr";
import { WrabaseMark } from "@/components/logo";
import { Badge } from "@/components/ui/badge";
import { API_URL } from "@/lib/api";
import { AdminProvider, useAdmin } from "./admin-context";

interface NavItem {
  href: string | null;
  label: string;
  icon: ComponentType<{ size?: number; className?: string; "aria-hidden"?: boolean }>;
  exact?: boolean;
}

interface NavSection {
  title: string | null;
  items: NavItem[];
}

const NAV_SECTIONS: NavSection[] = [
  { title: null, items: [{ href: "/admin", label: "Overview", icon: House, exact: true }] },
  {
    title: "Identity & Tenancy",
    items: [
      { href: "/admin/users", label: "Users", icon: UsersThree },
      { href: "/admin/branches", label: "Branches", icon: Buildings },
      { href: "/admin/departments", label: "Departments", icon: TreeStructure },
      { href: "/admin/customers", label: "Customers", icon: HandCoins },
      { href: "/admin/api-keys", label: "API Keys", icon: Key },
    ],
  },
  {
    title: "Workflow Engine",
    items: [
      { href: "/admin/cases", label: "Cases", icon: FlowArrow },
      { href: "/admin/workflow-templates", label: "Templates", icon: Blueprint },
    ],
  },
  {
    title: "Warehousing",
    items: [
      { href: "/admin/warehousing/receipts", label: "Receipts", icon: Package },
      { href: "/admin/warehousing/dispatches", label: "Dispatches", icon: Truck },
      { href: "/admin/warehousing/stock", label: "Stock", icon: Stack },
      { href: "/admin/warehousing/locations", label: "Locations", icon: MapPin },
      { href: "/admin/warehousing/shipment-groups", label: "Shipment groups", icon: ShippingContainer },
      { href: "/admin/warehousing/storage-bands", label: "Storage bands", icon: Percent },
      { href: "/admin/warehousing/prepaid-storage", label: "Prepaid storage", icon: Archive },
      { href: "/admin/warehousing/negative-stock-policies", label: "Negative stock policies", icon: MinusCircle },
      { href: "/admin/warehousing/putaway", label: "Putaway", icon: QrCode },
      { href: "/admin/warehousing/shipment-clearances", label: "Shipment clearances", icon: Stamp },
    ],
  },
  {
    title: "Fleet & Assets",
    items: [{ href: "/admin/fleet", label: "Assets", icon: Car }],
  },
  {
    title: "Contracts & Finance",
    items: [
      { href: "/admin/finance/purchase-orders", label: "Purchase orders", icon: ShoppingCart },
      { href: "/admin/finance/sale-orders", label: "Sale orders", icon: Receipt },
      { href: "/admin/finance/invoices", label: "Invoices", icon: Invoice },
      { href: "/admin/finance/bills", label: "Bills", icon: FileText },
      { href: "/admin/finance/payments", label: "Payments", icon: Wallet },
      { href: "/admin/finance/frame-agreements", label: "Frame agreements", icon: Handshake },
      { href: "/admin/finance/staff-loans", label: "Staff loans", icon: PiggyBank },
      { href: "/admin/finance/cash-advances", label: "Cash advances", icon: Money },
      { href: "/admin/finance/payment-schedules", label: "Payment schedules", icon: CalendarCheck },
      { href: "/admin/finance/fx-policy", label: "FX policy", icon: ArrowsLeftRight },
      { href: "/admin/finance/payment-queue", label: "Payment queue", icon: Queue },
    ],
  },
  {
    title: "Reporting",
    items: [
      { href: "/admin/reporting/overdue", label: "SLA & overdue", icon: ClockCountdown },
      { href: "/admin/reporting/wip", label: "Work in progress", icon: ChartPie },
      { href: "/admin/reporting/sales-by-department", label: "Sales by department", icon: ChartBar },
      { href: "/admin/reporting/top-projects", label: "Top projects", icon: ChartLineUp },
      { href: "/admin/reporting/profit-share", label: "Profit share", icon: TrendUp },
      { href: "/admin/reporting/storage", label: "Storage report", icon: Ruler },
      { href: "/admin/reporting/warehouse-dashboard", label: "Warehouse dashboard", icon: Gauge },
      { href: "/admin/reporting/accounting-export", label: "Accounting export", icon: Calculator },
    ],
  },
  {
    title: "More services",
    items: [
      { href: "/admin/document-sync", label: "Document sync", icon: FolderOpen },
      { href: "/admin/lookups", label: "Lookups", icon: Books },
      { href: "/admin/notifications", label: "Notifications", icon: Bell },
    ],
  },
];

function AdminShell({ children }: { children: ReactNode }) {
  const state = useAdmin();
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

  const { me } = state;
  const initials = me.user.name
    .split(" ")
    .map((part) => part[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <div className="flex min-h-dvh">
      <aside className="hidden w-64 shrink-0 flex-col border-r border-[var(--color-border)] bg-[var(--color-surface)] sm:flex">
        <div className="flex items-center gap-3 px-6 py-5">
          <WrabaseMark size={26} />
          <span className="truncate text-sm font-semibold text-[var(--color-fg)]">{me.tenant.name}</span>
        </div>
        <nav className="flex flex-1 flex-col gap-4 overflow-y-auto px-3 pb-4">
          {NAV_SECTIONS.map((section, sectionIndex) => (
            <div key={section.title ?? sectionIndex}>
              {section.title ? (
                <p className="px-3 pb-1 text-xs font-semibold uppercase tracking-wide text-[var(--color-fg-muted)]">
                  {section.title}
                </p>
              ) : null}
              <div className="flex flex-col gap-1">
                {section.items.map((item) => {
                  const Icon = item.icon;
                  if (!item.href) {
                    return (
                      <div
                        key={item.label}
                        className="flex items-center justify-between gap-3 rounded-lg px-3 py-2 text-sm font-medium text-[var(--color-fg-muted)] opacity-50"
                      >
                        <span className="flex items-center gap-3">
                          <Icon size={18} aria-hidden />
                          {item.label}
                        </span>
                        <Badge tone="neutral">Soon</Badge>
                      </div>
                    );
                  }
                  const active = item.exact ? pathname === item.href : pathname.startsWith(item.href);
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
              </div>
            </div>
          ))}
        </nav>
        <div className="border-t border-[var(--color-border)] px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--color-fg)] text-xs font-semibold text-[var(--color-bg)]">
              {initials}
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-[var(--color-fg)]">{me.user.name}</p>
              <p className="truncate text-xs capitalize text-[var(--color-fg-muted)]">{me.user.role}</p>
            </div>
          </div>
          <a
            href={`${API_URL}/auth/logout`}
            className="mt-3 inline-flex items-center gap-2 text-xs font-medium text-[var(--color-fg-muted)] transition hover:text-[var(--color-fg)]"
          >
            <SignOut size={14} aria-hidden />
            Log out
          </a>
        </div>
      </aside>

      <div className="flex-1">
        <header className="flex items-center justify-between border-b border-[var(--color-border)] px-6 py-4 sm:hidden">
          <div className="flex items-center gap-3">
            <WrabaseMark size={24} />
            <span className="text-sm font-semibold text-[var(--color-fg)]">{me.tenant.name}</span>
          </div>
          <a href={`${API_URL}/auth/logout`} className="text-[var(--color-fg-muted)]">
            <SignOut size={18} aria-hidden />
          </a>
        </header>
        <main className="mx-auto max-w-6xl px-6 py-10">{children}</main>
      </div>
    </div>
  );
}

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <AdminProvider>
      <AdminShell>{children}</AdminShell>
    </AdminProvider>
  );
}
