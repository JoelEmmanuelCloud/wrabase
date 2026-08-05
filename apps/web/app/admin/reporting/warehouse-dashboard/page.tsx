"use client";

import { useQuery } from "@tanstack/react-query";
import { apiFetch } from "@/lib/api";
import { Card } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PageHeader } from "../../ui";
import { QueryBoundary } from "../../query-boundary";

interface WarehouseDashboard {
  zoneUtilization: { zoneType: string; totalAreaSqm: number; occupiedAreaSqm: number; utilization: number }[];
  receipts: Record<string, number>;
  dispatches: Record<string, number>;
  classificationCounts: { dangerous: number; temperatureSensitive: number; critical: number; osd: number };
}

export default function WarehouseDashboardPage() {
  const query = useQuery({ queryKey: ["warehouse-dashboard"], queryFn: () => apiFetch<WarehouseDashboard>("/warehouse/dashboard") });

  return (
    <div>
      <PageHeader title="Warehouse dashboard" description="Zone utilization, in-flight receipts/dispatches, and classification counts." />
      <QueryBoundary query={query}>
        {(dashboard) => (
          <div className="space-y-6">
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              <Card className="p-4">
                <p className="text-xs font-medium text-[var(--color-fg-muted)]">Dangerous</p>
                <p className="mt-1 text-xl font-bold text-[var(--color-fg)]">{dashboard.classificationCounts.dangerous}</p>
              </Card>
              <Card className="p-4">
                <p className="text-xs font-medium text-[var(--color-fg-muted)]">Temp sensitive</p>
                <p className="mt-1 text-xl font-bold text-[var(--color-fg)]">{dashboard.classificationCounts.temperatureSensitive}</p>
              </Card>
              <Card className="p-4">
                <p className="text-xs font-medium text-[var(--color-fg-muted)]">Critical</p>
                <p className="mt-1 text-xl font-bold text-[var(--color-fg)]">{dashboard.classificationCounts.critical}</p>
              </Card>
              <Card className="p-4">
                <p className="text-xs font-medium text-[var(--color-fg-muted)]">OS&D</p>
                <p className="mt-1 text-xl font-bold text-[var(--color-fg)]">{dashboard.classificationCounts.osd}</p>
              </Card>
            </div>

            <div>
              <p className="mb-3 text-sm font-medium text-[var(--color-fg-muted)]">Zone utilization</p>
              {dashboard.zoneUtilization.length === 0 ? (
                <p className="text-sm text-[var(--color-fg-muted)]">No locations configured.</p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Zone</TableHead>
                      <TableHead>Occupied / total (sqm)</TableHead>
                      <TableHead>Utilization</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {dashboard.zoneUtilization.map((zone) => (
                      <TableRow key={zone.zoneType}>
                        <TableCell className="font-medium text-[var(--color-fg)]">{zone.zoneType.replace(/_/g, " ")}</TableCell>
                        <TableCell className="text-[var(--color-fg-muted)]">
                          {zone.occupiedAreaSqm.toFixed(1)} / {zone.totalAreaSqm.toFixed(1)}
                        </TableCell>
                        <TableCell className="text-[var(--color-fg-muted)]">{(zone.utilization * 100).toFixed(1)}%</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </div>

            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
              <div>
                <p className="mb-3 text-sm font-medium text-[var(--color-fg-muted)]">Receipts by state</p>
                <ul className="divide-y divide-[var(--color-border)] text-sm">
                  {Object.entries(dashboard.receipts).map(([state, count]) => (
                    <li key={state} className="flex justify-between py-1.5">
                      <span className="text-[var(--color-fg)]">{state.replace(/_/g, " ")}</span>
                      <span className="text-[var(--color-fg-muted)]">{count}</span>
                    </li>
                  ))}
                  {Object.keys(dashboard.receipts).length === 0 ? <li className="py-1.5 text-[var(--color-fg-muted)]">None.</li> : null}
                </ul>
              </div>
              <div>
                <p className="mb-3 text-sm font-medium text-[var(--color-fg-muted)]">Dispatches by state</p>
                <ul className="divide-y divide-[var(--color-border)] text-sm">
                  {Object.entries(dashboard.dispatches).map(([state, count]) => (
                    <li key={state} className="flex justify-between py-1.5">
                      <span className="text-[var(--color-fg)]">{state.replace(/_/g, " ")}</span>
                      <span className="text-[var(--color-fg-muted)]">{count}</span>
                    </li>
                  ))}
                  {Object.keys(dashboard.dispatches).length === 0 ? <li className="py-1.5 text-[var(--color-fg-muted)]">None.</li> : null}
                </ul>
              </div>
            </div>
          </div>
        )}
      </QueryBoundary>
    </div>
  );
}
