"use client";

import { useMemo, useState } from "react";
import { usePortalData } from "../use-portal-data";
import { usePortal } from "../portal-context";
import { Card, PageHeader, StateBoundary } from "../ui";

interface TaggedLine {
  storedItemId: string;
  productId: string;
  areaSqm: number;
  storageDays: number;
  rate: number;
  amount: number;
}

interface PrepaidLine {
  prepaidStorageId: string;
  containerRef: string | null;
  period: string;
  flatRate: number;
}

interface StorageReport {
  from: string;
  to: string;
  taggedLines: TaggedLine[];
  prepaidLines: PrepaidLine[];
  totals: { prepaidTotal: number; taggedTotal: number; grandTotal: number };
}

function formatCurrency(amount: number, currency: string) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency, maximumFractionDigits: 2 }).format(amount);
}

function defaultRange() {
  const to = new Date();
  const from = new Date();
  from.setDate(from.getDate() - 30);
  return { from: from.toISOString().slice(0, 10), to: to.toISOString().slice(0, 10) };
}

export default function StorageReportPage() {
  const portal = usePortal();
  const currency = portal.status === "ready" ? portal.me.tenant.baseCurrency : "NGN";
  const [range, setRange] = useState(defaultRange());
  const [query, setQuery] = useState(range);

  const path = `/portal/storage-report?from=${query.from}&to=${query.to}`;
  const state = usePortalData<StorageReport>(path);

  const chartLines = useMemo(() => {
    if (state.status !== "ready") return [];
    return [...state.data.taggedLines].sort((a, b) => b.amount - a.amount).slice(0, 8);
  }, [state]);

  const maxAmount = chartLines.length > 0 ? Math.max(...chartLines.map((line) => line.amount)) : 0;

  return (
    <div>
      <PageHeader title="Storage report" description="Chargeable area and storage duration for a billing period." />

      <form
        onSubmit={(event) => {
          event.preventDefault();
          setQuery(range);
        }}
        className="mb-8 flex flex-wrap items-end gap-4"
      >
        <label className="flex flex-col gap-1 text-sm">
          <span className="text-[var(--color-fg-muted)]">From</span>
          <input
            type="date"
            value={range.from}
            onChange={(event) => setRange((r) => ({ ...r, from: event.target.value }))}
            className="rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-[var(--color-fg)]"
          />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          <span className="text-[var(--color-fg-muted)]">To</span>
          <input
            type="date"
            value={range.to}
            onChange={(event) => setRange((r) => ({ ...r, to: event.target.value }))}
            className="rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-[var(--color-fg)]"
          />
        </label>
        <button
          type="submit"
          className="rounded-lg bg-[var(--color-fg)] px-4 py-2 text-sm font-semibold text-[var(--color-bg)] transition hover:opacity-90"
        >
          Run report
        </button>
      </form>

      <StateBoundary state={state}>
        {(report) => (
          <div className="space-y-8">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <Card>
                <p className="text-sm font-medium text-[var(--color-fg-muted)]">Tagged storage</p>
                <p className="mt-2 text-2xl font-bold text-[var(--color-fg)]">
                  {formatCurrency(report.totals.taggedTotal, currency)}
                </p>
              </Card>
              <Card>
                <p className="text-sm font-medium text-[var(--color-fg-muted)]">Prepaid storage</p>
                <p className="mt-2 text-2xl font-bold text-[var(--color-fg)]">
                  {formatCurrency(report.totals.prepaidTotal, currency)}
                </p>
              </Card>
              <Card>
                <p className="text-sm font-medium text-[var(--color-fg-muted)]">Grand total</p>
                <p className="mt-2 text-2xl font-bold text-[var(--color-fg)]">
                  {formatCurrency(report.totals.grandTotal, currency)}
                </p>
              </Card>
            </div>

            <Card>
              <p className="mb-4 text-sm font-medium text-[var(--color-fg-muted)]">Top items by storage cost</p>
              {chartLines.length === 0 ? (
                <p className="text-sm text-[var(--color-fg-muted)]">No tagged storage in this period.</p>
              ) : (
                <div className="space-y-3">
                  {chartLines.map((line) => (
                    <div key={line.storedItemId} className="flex items-center gap-3">
                      <span className="w-32 shrink-0 truncate text-sm text-[var(--color-fg)]">{line.productId}</span>
                      <div className="h-3 flex-1 overflow-hidden rounded-full bg-[var(--color-surface-raised)]">
                        <div
                          className="h-full rounded-full bg-[var(--color-fg)]"
                          style={{ width: `${maxAmount ? (line.amount / maxAmount) * 100 : 0}%` }}
                        />
                      </div>
                      <span className="w-24 shrink-0 text-right text-sm text-[var(--color-fg-muted)]">
                        {formatCurrency(line.amount, currency)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </Card>

            {report.prepaidLines.length > 0 ? (
              <Card>
                <p className="mb-4 text-sm font-medium text-[var(--color-fg-muted)]">Prepaid containers</p>
                <ul className="divide-y divide-[var(--color-border)]">
                  {report.prepaidLines.map((line) => (
                    <li key={line.prepaidStorageId} className="flex items-center justify-between py-2 text-sm">
                      <span className="text-[var(--color-fg)]">{line.containerRef ?? "Unlabeled container"}</span>
                      <span className="text-[var(--color-fg-muted)]">
                        {line.period} · {formatCurrency(line.flatRate, currency)}
                      </span>
                    </li>
                  ))}
                </ul>
              </Card>
            ) : null}
          </div>
        )}
      </StateBoundary>
    </div>
  );
}
