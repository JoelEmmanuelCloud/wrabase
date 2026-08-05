"use client";

import { useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft } from "@phosphor-icons/react/dist/ssr";
import { apiFetch } from "@/lib/api";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { QueryBoundary } from "../../query-boundary";
import { useAdmin } from "../../admin-context";
import { ASSET_STATUS_TONE } from "../constants";
import {
  AssignDriverDialog,
  EditBudgetDialog,
  LogExpenseDialog,
  LogFuelDialog,
  LogServiceDialog,
  MarkServiceDoneButton,
} from "./actions";

interface FleetAssetDetail {
  id: string;
  assetCode: string;
  assetType: string;
  make: string | null;
  model: string | null;
  year: number | null;
  vinSerialNumber: string | null;
  fuelType: string;
  tankCapacity: string | null;
  garageLocation: string | null;
  insuranceCompany: string | null;
  insurancePolicyNumber: string | null;
  ownershipStatus: string;
  status: string;
  lastOdometer: string;
  currentDriverId: string | null;
  currentDriver: { id: string; name: string } | null;
}

interface UserOption {
  id: string;
  name: string;
  isDeliveryPerson: boolean;
}

interface FuelLog {
  id: string;
  date: string;
  odometer: string;
  volume: string;
  cost: string | null;
}

interface ServiceLog {
  id: string;
  date: string;
  serviceType: string;
  odometer: string;
  cost: string | null;
  state: "in_progress" | "done";
  location: string | null;
}

interface ExpenseLog {
  id: string;
  date: string;
  expenseType: string;
  cost: string | null;
  description: string | null;
}

interface Budget {
  year: number;
  budget: { plannedServiceBudget: number; unplannedServiceBudget: number; fuelBudget: number; otherExpenseBudget: number };
  actual: { plannedService: number; unplannedService: number; fuel: number; otherExpense: number };
  variance: { plannedService: number; unplannedService: number; fuel: number; otherExpense: number };
}

function formatCurrency(amount: number) {
  return new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 }).format(amount);
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4 text-sm">
      <dt className="text-[var(--color-fg-muted)]">{label}</dt>
      <dd className="text-right text-[var(--color-fg)]">{value}</dd>
    </div>
  );
}

export default function FleetAssetDetailPage() {
  const params = useParams<{ id: string }>();
  const admin = useAdmin();
  const canWrite = admin.status === "ready" && admin.me.user.role !== "driver";
  const [budgetYear] = useState(new Date().getFullYear());

  const query = useQuery({
    queryKey: ["fleet-asset", params.id],
    queryFn: () => apiFetch<FleetAssetDetail>(`/fleet-assets/${params.id}`),
  });
  const usersQuery = useQuery({ queryKey: ["users"], queryFn: () => apiFetch<UserOption[]>("/users") });
  const fuelLogsQuery = useQuery({
    queryKey: ["fleet-asset-fuel-logs", params.id],
    queryFn: () => apiFetch<FuelLog[]>(`/fleet-assets/${params.id}/fuel-logs`),
  });
  const serviceLogsQuery = useQuery({
    queryKey: ["fleet-asset-service-logs", params.id],
    queryFn: () => apiFetch<ServiceLog[]>(`/fleet-assets/${params.id}/service-logs`),
  });
  const expenseLogsQuery = useQuery({
    queryKey: ["fleet-asset-expense-logs", params.id],
    queryFn: () => apiFetch<ExpenseLog[]>(`/fleet-assets/${params.id}/expense-logs`),
  });
  const budgetQuery = useQuery({
    queryKey: ["fleet-asset-budget", params.id, budgetYear],
    queryFn: () => apiFetch<Budget>(`/fleet-assets/${params.id}/budget?year=${budgetYear}`),
  });

  const drivers = (usersQuery.data ?? []).filter((u) => u.isDeliveryPerson);

  return (
    <div>
      <Link href="/admin/fleet" className="mb-6 inline-flex items-center gap-2 text-sm text-[var(--color-fg-muted)] hover:text-[var(--color-fg)]">
        <ArrowLeft size={16} aria-hidden />
        Back to fleet
      </Link>

      <QueryBoundary query={query}>
        {(asset) => (
          <div className="space-y-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-3">
                  <h1 className="text-2xl font-bold text-[var(--color-fg)]">{asset.assetCode}</h1>
                  <Badge tone={ASSET_STATUS_TONE[asset.status] ?? "neutral"}>{asset.status.replace(/_/g, " ")}</Badge>
                </div>
                <p className="mt-1 text-sm text-[var(--color-fg-muted)] capitalize">
                  {asset.assetType} · {[asset.make, asset.model].filter(Boolean).join(" ") || "No make/model"}
                </p>
              </div>
              {canWrite ? <AssignDriverDialog assetId={asset.id} drivers={drivers} /> : null}
            </div>

            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              <Card>
                <CardContent>
                  <p className="mb-3 text-sm font-medium text-[var(--color-fg-muted)]">Details</p>
                  <dl className="space-y-2">
                    <DetailRow label="Year" value={asset.year?.toString() ?? "—"} />
                    <DetailRow label="VIN / Serial" value={asset.vinSerialNumber ?? "—"} />
                    <DetailRow label="Fuel type" value={asset.fuelType} />
                    <DetailRow label="Last odometer" value={asset.lastOdometer} />
                    <DetailRow label="Ownership" value={asset.ownershipStatus} />
                    <DetailRow label="Garage" value={asset.garageLocation ?? "—"} />
                  </dl>
                </CardContent>
              </Card>
              <Card>
                <CardContent>
                  <p className="mb-3 text-sm font-medium text-[var(--color-fg-muted)]">Driver & insurance</p>
                  <dl className="space-y-2">
                    <DetailRow label="Current driver" value={asset.currentDriver?.name ?? "Unassigned"} />
                    <DetailRow label="Insurer" value={asset.insuranceCompany ?? "—"} />
                    <DetailRow label="Policy #" value={asset.insurancePolicyNumber ?? "—"} />
                  </dl>
                </CardContent>
              </Card>
            </div>

            <Tabs defaultValue="fuel">
              <TabsList>
                <TabsTrigger value="fuel">Fuel</TabsTrigger>
                <TabsTrigger value="service">Service</TabsTrigger>
                <TabsTrigger value="expenses">Expenses</TabsTrigger>
                <TabsTrigger value="budget">Budget</TabsTrigger>
              </TabsList>

              <TabsContent value="fuel">
                <div className="mb-3 flex justify-end">
                  <LogFuelDialog assetId={asset.id} />
                </div>
                <QueryBoundary query={fuelLogsQuery} empty={(data) => data.length === 0}>
                  {(logs) => (
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Date</TableHead>
                          <TableHead>Odometer</TableHead>
                          <TableHead>Volume (L)</TableHead>
                          <TableHead>Cost</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {logs.map((log) => (
                          <TableRow key={log.id}>
                            <TableCell className="text-[var(--color-fg)]">{new Date(log.date).toLocaleDateString()}</TableCell>
                            <TableCell className="text-[var(--color-fg-muted)]">{log.odometer}</TableCell>
                            <TableCell className="text-[var(--color-fg-muted)]">{log.volume}</TableCell>
                            <TableCell className="text-[var(--color-fg-muted)]">{log.cost ?? "—"}</TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  )}
                </QueryBoundary>
              </TabsContent>

              <TabsContent value="service">
                {canWrite ? (
                  <div className="mb-3 flex justify-end">
                    <LogServiceDialog assetId={asset.id} />
                  </div>
                ) : null}
                <QueryBoundary query={serviceLogsQuery} empty={(data) => data.length === 0}>
                  {(logs) => (
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Date</TableHead>
                          <TableHead>Type</TableHead>
                          <TableHead>Cost</TableHead>
                          <TableHead>Location</TableHead>
                          <TableHead>Status</TableHead>
                          <TableHead />
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {logs.map((log) => (
                          <TableRow key={log.id}>
                            <TableCell className="text-[var(--color-fg)]">{new Date(log.date).toLocaleDateString()}</TableCell>
                            <TableCell className="text-[var(--color-fg-muted)]">{log.serviceType}</TableCell>
                            <TableCell className="text-[var(--color-fg-muted)]">{log.cost ?? "—"}</TableCell>
                            <TableCell className="text-[var(--color-fg-muted)]">{log.location ?? "—"}</TableCell>
                            <TableCell>
                              <Badge tone={log.state === "done" ? "success" : "warning"}>{log.state.replace(/_/g, " ")}</Badge>
                            </TableCell>
                            <TableCell className="text-right">
                              {canWrite && log.state === "in_progress" ? <MarkServiceDoneButton assetId={asset.id} logId={log.id} /> : null}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  )}
                </QueryBoundary>
              </TabsContent>

              <TabsContent value="expenses">
                {canWrite ? (
                  <div className="mb-3 flex justify-end">
                    <LogExpenseDialog assetId={asset.id} />
                  </div>
                ) : null}
                <QueryBoundary query={expenseLogsQuery} empty={(data) => data.length === 0}>
                  {(logs) => (
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Date</TableHead>
                          <TableHead>Type</TableHead>
                          <TableHead>Cost</TableHead>
                          <TableHead>Description</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {logs.map((log) => (
                          <TableRow key={log.id}>
                            <TableCell className="text-[var(--color-fg)]">{new Date(log.date).toLocaleDateString()}</TableCell>
                            <TableCell className="text-[var(--color-fg-muted)]">{log.expenseType.replace(/_/g, " ")}</TableCell>
                            <TableCell className="text-[var(--color-fg-muted)]">{log.cost ?? "—"}</TableCell>
                            <TableCell className="text-[var(--color-fg-muted)]">{log.description ?? "—"}</TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  )}
                </QueryBoundary>
              </TabsContent>

              <TabsContent value="budget">
                <QueryBoundary query={budgetQuery}>
                  {(budget) => (
                    <div className="space-y-4">
                      {canWrite ? (
                        <div className="flex justify-end">
                          <EditBudgetDialog assetId={asset.id} year={budget.year} current={budget.budget} />
                        </div>
                      ) : null}
                      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        {(
                          [
                            ["Planned service", budget.budget.plannedServiceBudget, budget.actual.plannedService, budget.variance.plannedService],
                            ["Unplanned service", budget.budget.unplannedServiceBudget, budget.actual.unplannedService, budget.variance.unplannedService],
                            ["Fuel", budget.budget.fuelBudget, budget.actual.fuel, budget.variance.fuel],
                            ["Other expenses", budget.budget.otherExpenseBudget, budget.actual.otherExpense, budget.variance.otherExpense],
                          ] as [string, number, number, number][]
                        ).map(([label, planned, actual, variance]) => (
                          <Card key={label}>
                            <CardContent>
                              <p className="text-sm font-medium text-[var(--color-fg-muted)]">{label}</p>
                              <p className="mt-1 text-lg font-semibold text-[var(--color-fg)]">
                                {formatCurrency(actual)} <span className="text-sm font-normal text-[var(--color-fg-muted)]">/ {formatCurrency(planned)}</span>
                              </p>
                              <p className={`mt-1 text-xs ${variance < 0 ? "text-red-500" : "text-emerald-600 dark:text-emerald-400"}`}>
                                {variance < 0 ? "Over" : "Under"} by {formatCurrency(Math.abs(variance))}
                              </p>
                            </CardContent>
                          </Card>
                        ))}
                      </div>
                    </div>
                  )}
                </QueryBoundary>
              </TabsContent>
            </Tabs>
          </div>
        )}
      </QueryBoundary>
    </div>
  );
}
