import type { Metadata } from "next";
import {
  ChartLineUp,
  Check,
  FileText,
  FlowArrow,
  HandCoins,
  PackageIcon,
  Truck,
} from "@phosphor-icons/react/dist/ssr";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";

export const metadata: Metadata = {
  title: "Services — Wrabase",
};

const SERVICES = [
  {
    icon: FlowArrow,
    title: "Workflow engine",
    summary:
      "The core primitive every other service builds on — configurable, per-business-line approval workflows.",
    points: [
      "Templates per business line: transport, warehouse, procurement, agency, clearing & forwarding, travel, and internal requests",
      "Ordered stages with SLA windows, conditional branching, and per-stage approver resolution",
      "Hierarchical case numbering with parent/child sub-records",
      "Ad-hoc routing — forward to any employee, return to an earlier stage with a reason, add followers mid-flow",
    ],
  },
  {
    icon: PackageIcon,
    title: "Warehousing",
    summary: "Receiving through dispatch, with an audit trail that can't drift out of sync with reality.",
    points: [
      "Full picking state machine: draft → arrived → allocated → done → awaiting dispatch → dispatch",
      "Immutable dispatch audit — before/after quantities logged in the same transaction as the movement",
      "QR-driven putaway with location-mismatch detection and resolution",
      "Prepaid and tiered storage billing running side by side per customer",
      "Customs clearance tracking as a live, stage-tracked pipeline instead of a weekly spreadsheet",
    ],
  },
  {
    icon: Truck,
    title: "Fleet & assets",
    summary: "Vehicle and equipment management with accounting built in, not bolted on.",
    points: [
      "Master data for trucks, trailers, generators, forklifts, and similar equipment",
      "Fuel, service, and expense logging with automatic status transitions",
      "Full driver assignment history, preserved across reassignment",
      "Per-vehicle, per-year budgets with actual-vs-budget variance computed on demand",
      "Costs auto-post to accounting against each asset's own analytic account",
    ],
  },
  {
    icon: HandCoins,
    title: "Contracts & finance",
    summary: "The financial backbone — frame agreements, ledgers, and profit share, tenant-configurable.",
    points: [
      "Frame agreements with budget ceilings and consumption gauges (green / yellow / red)",
      "Multi-currency ledger with PO-cost FX locking at the invoice's realized rate",
      "Configurable vendor profit-share splits, not hardcoded percentages",
      "Staff loans and cash-advance-to-retirement chains with automatic journal entries",
      "Pluggable payment-schedule export, ready for real payment-rail integrations",
    ],
  },
  {
    icon: ChartLineUp,
    title: "Reporting & analytics",
    summary: "Live dashboards, not end-of-month spreadsheets.",
    points: [
      "KPI, WIP, and overdue dashboards sliced by business line, department, and tenant",
      "Financial Health section with a Gross Margin KPI and month-over-month trend",
      "Profit Share Trend across a full year, not just one month at a time",
      "Real-time updates pushed to the browser as work moves",
    ],
  },
  {
    icon: FileText,
    title: "Documents & sync",
    summary: "Paperwork that keeps pace with operations, and stays where it belongs.",
    points: [
      "Automated per-case document folders with recurrence tracking for compliance documents",
      "Generated waybills, work instructions, PO bills, and QR-carrying gate passes",
      "Email, SMS, push, and in-app notifications on stage transitions and deadlines",
      "Controlled external export to your own document systems",
    ],
  },
] as const;

export default function ServicesPage() {
  return (
    <div className="flex min-h-dvh flex-col">
      <SiteHeader />
      <main className="flex-1">
        <div className="mx-auto max-w-6xl px-6 py-24">
          <div className="mx-auto max-w-2xl text-center">
            <h1 className="text-4xl font-bold tracking-tight text-[var(--color-fg)] sm:text-5xl">
              Our services
            </h1>
            <p className="mt-4 text-balance text-[var(--color-fg-muted)]">
              Six services sharing one data model — configured to how your teams already work,
              not the other way around.
            </p>
          </div>

          <div className="mt-16 grid grid-cols-1 gap-8 lg:grid-cols-2">
            {SERVICES.map((service) => (
              <div
                key={service.title}
                className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface-raised)] p-8"
              >
                <div className="inline-flex h-12 w-12 items-center justify-center rounded-lg bg-[var(--color-surface)]">
                  <service.icon size={24} className="text-[var(--color-fg)]" aria-hidden />
                </div>
                <h2 className="mt-5 text-xl font-semibold text-[var(--color-fg)]">{service.title}</h2>
                <p className="mt-2 text-sm leading-relaxed text-[var(--color-fg-muted)]">
                  {service.summary}
                </p>
                <ul className="mt-6 space-y-3">
                  {service.points.map((point) => (
                    <li key={point} className="flex items-start gap-2 text-sm text-[var(--color-fg-muted)]">
                      <Check size={16} className="mt-0.5 shrink-0 text-[var(--color-fg)]" aria-hidden />
                      {point}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
