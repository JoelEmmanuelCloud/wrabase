"use client";

import { useQuery } from "@tanstack/react-query";
import { TrendDown, TrendUp } from "@phosphor-icons/react/dist/ssr";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from "recharts";
import { apiFetch } from "@/lib/api";
import { Card, CardContent } from "@/components/ui/card";
import { useAdmin } from "./admin-context";
import { QueryBoundary } from "./query-boundary";

interface Trend {
  value: number;
  previousValue: number;
  change: number;
  changePct: number;
  direction: "up" | "down" | "flat";
}

interface KpiResponse {
  financialHealth: {
    invoicedRevenue: Trend;
    bookedCost: Trend;
    grossMargin: Trend & { pct: Trend };
  };
}

interface WarehouseDashboard {
  zoneUtilization: { zoneType: string; totalAreaSqm: number; occupiedAreaSqm: number; utilization: number }[];
  receipts: Record<string, number>;
  dispatches: Record<string, number>;
}

const PIE_COLORS = ["#3b82f6", "#f59e0b", "#10b981", "#a1a1aa", "#ef4444"];

function formatCurrency(amount: number, currency: string) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency, maximumFractionDigits: 0 }).format(amount);
}

function TrendCard({ label, trend, currency }: { label: string; trend: Trend; currency: string }) {
  const isUp = trend.direction === "up";
  const isFlat = trend.direction === "flat";
  return (
    <Card>
      <CardContent>
        <p className="text-sm font-medium text-[var(--color-fg-muted)]">{label}</p>
        <p className="mt-2 text-2xl font-bold text-[var(--color-fg)]">{formatCurrency(trend.value, currency)}</p>
        {!isFlat ? (
          <span
            className={`mt-2 inline-flex items-center gap-1 text-xs font-medium ${
              isUp ? "text-emerald-600 dark:text-emerald-400" : "text-red-600 dark:text-red-400"
            }`}
          >
            {isUp ? <TrendUp size={14} aria-hidden /> : <TrendDown size={14} aria-hidden />}
            {Math.abs(trend.changePct).toFixed(1)}% vs last month
          </span>
        ) : (
          <span className="mt-2 inline-block text-xs font-medium text-[var(--color-fg-muted)]">No change</span>
        )}
      </CardContent>
    </Card>
  );
}

function UtilizationBar({ zoneType, utilization }: { zoneType: string; utilization: number }) {
  const pct = Math.round(utilization * 100);
  const color = pct >= 90 ? "bg-[var(--color-danger-500)]" : pct >= 70 ? "bg-[var(--color-warning-500)]" : "bg-[var(--color-success-500)]";
  return (
    <div className="flex items-center gap-3">
      <span className="w-32 shrink-0 truncate text-sm capitalize text-[var(--color-fg)]">{zoneType.replace(/_/g, " ")}</span>
      <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-[var(--color-surface-raised)]">
        <div className={`h-full rounded-full ${color}`} style={{ width: `${pct}%` }} />
      </div>
      <span className="w-10 shrink-0 text-right text-sm text-[var(--color-fg-muted)]">{pct}%</span>
    </div>
  );
}

export default function AdminOverviewPage() {
  const admin = useAdmin();
  const currency = admin.status === "ready" ? admin.me.tenant.baseCurrency : "NGN";
  const now = new Date();

  const kpiQuery = useQuery({
    queryKey: ["reports", "kpi", now.getFullYear(), now.getMonth() + 1, currency],
    queryFn: () =>
      apiFetch<KpiResponse>(
        `/reports/kpi?year=${now.getFullYear()}&month=${now.getMonth() + 1}&currency=${currency}`,
      ),
    enabled: admin.status === "ready",
  });

  const warehouseQuery = useQuery({
    queryKey: ["reports", "warehouse"],
    queryFn: () => apiFetch<WarehouseDashboard>("/reports/warehouse"),
    enabled: admin.status === "ready",
  });

  const dispatchChartData =
    warehouseQuery.data &&
    Object.entries(warehouseQuery.data.dispatches).map(([state, count]) => ({
      name: state.replace(/_/g, " "),
      value: count,
    }));

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-[var(--color-fg)]">Overview</h1>
        <p className="mt-1 text-sm text-[var(--color-fg-muted)]">This month at a glance.</p>
      </div>

      <QueryBoundary query={kpiQuery}>
        {(kpi) => (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <TrendCard label="Invoiced revenue" trend={kpi.financialHealth.invoicedRevenue} currency={currency} />
            <TrendCard label="Booked cost" trend={kpi.financialHealth.bookedCost} currency={currency} />
            <TrendCard label="Gross margin" trend={kpi.financialHealth.grossMargin} currency={currency} />
          </div>
        )}
      </QueryBoundary>

      <QueryBoundary query={warehouseQuery}>
        {(warehouse) => (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <Card>
              <CardContent>
                <p className="mb-4 text-sm font-medium text-[var(--color-fg-muted)]">Warehouse zone utilization</p>
                {warehouse.zoneUtilization.length === 0 ? (
                  <p className="text-sm text-[var(--color-fg-muted)]">No warehouse locations configured yet.</p>
                ) : (
                  <div className="space-y-3">
                    {warehouse.zoneUtilization.map((zone) => (
                      <UtilizationBar key={zone.zoneType} zoneType={zone.zoneType} utilization={zone.utilization} />
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardContent>
                <p className="mb-4 text-sm font-medium text-[var(--color-fg-muted)]">Dispatches by status</p>
                {!dispatchChartData || dispatchChartData.length === 0 ? (
                  <p className="text-sm text-[var(--color-fg-muted)]">No dispatches recorded yet.</p>
                ) : (
                  <ResponsiveContainer width="100%" height={220}>
                    <PieChart>
                      <Pie data={dispatchChartData} dataKey="value" nameKey="name" innerRadius={50} outerRadius={80} paddingAngle={2}>
                        {dispatchChartData.map((entry, index) => (
                          <Cell key={entry.name} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip
                        contentStyle={{
                          background: "var(--color-bg)",
                          border: "1px solid var(--color-border)",
                          borderRadius: 8,
                          fontSize: 12,
                        }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                )}
              </CardContent>
            </Card>
          </div>
        )}
      </QueryBoundary>
    </div>
  );
}
