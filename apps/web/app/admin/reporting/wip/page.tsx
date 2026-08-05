"use client";

import { useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from "recharts";
import { apiFetch } from "@/lib/api";
import { Card, CardContent } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PageHeader } from "../../ui";
import { QueryBoundary } from "../../query-boundary";
import { BUSINESS_LINES } from "../../cases/constants";

interface OptionEntity {
  id: string;
  name: string;
}

interface WipReport {
  total: number;
  cases: { id: string; code: string; businessLine: string; memoType: string; stageType: string | null; tenantCustomerId: string | null }[];
  byBusinessLine: { businessLine: string; count: number }[];
  byStageType: { stageType: string; count: number }[];
  byCustomer: { tenantCustomerId: string; customerName: string; count: number; sharePct: number }[];
}

const PIE_COLORS = ["#3b82f6", "#f59e0b", "#10b981", "#a1a1aa", "#ef4444", "#8b5cf6"];

export default function WipReportPage() {
  const [businessLine, setBusinessLine] = useState<string>();
  const [customer, setCustomer] = useState<string>();
  const customersQuery = useQuery({ queryKey: ["tenant-customers"], queryFn: () => apiFetch<OptionEntity[]>("/tenant-customers") });

  const params = new URLSearchParams();
  if (businessLine) params.set("businessLine", businessLine);
  if (customer) params.set("customer", customer);
  const queryString = params.toString();

  const query = useQuery({
    queryKey: ["reports-wip", businessLine, customer],
    queryFn: () => apiFetch<WipReport>(`/reports/wip${queryString ? `?${queryString}` : ""}`),
  });

  return (
    <div>
      <PageHeader title="Work in progress" description="Open cases broken down by stage and customer." />

      <div className="mb-6 flex flex-wrap gap-3">
        <Select value={businessLine ?? "__all"} onValueChange={(v) => setBusinessLine(v === "__all" ? undefined : v)}>
          <SelectTrigger className="w-44">
            <SelectValue placeholder="Business line" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="__all">All business lines</SelectItem>
            {BUSINESS_LINES.map((b) => (
              <SelectItem key={b} value={b}>
                {b}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={customer ?? "__all"} onValueChange={(v) => setCustomer(v === "__all" ? undefined : v)}>
          <SelectTrigger className="w-48">
            <SelectValue placeholder="Customer" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="__all">All customers</SelectItem>
            {(customersQuery.data ?? []).map((c) => (
              <SelectItem key={c.id} value={c.id}>
                {c.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <QueryBoundary query={query}>
        {(report) => (
          <div className="space-y-6">
            <Card>
              <CardContent>
                <p className="text-sm font-medium text-[var(--color-fg-muted)]">Total open cases</p>
                <p className="mt-1 text-3xl font-bold text-[var(--color-fg)]">{report.total}</p>
              </CardContent>
            </Card>

            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              <Card>
                <CardContent>
                  <p className="mb-4 text-sm font-medium text-[var(--color-fg-muted)]">By stage type</p>
                  {report.byStageType.length === 0 ? (
                    <p className="text-sm text-[var(--color-fg-muted)]">Nothing here yet.</p>
                  ) : (
                    <ResponsiveContainer width="100%" height={220}>
                      <PieChart>
                        <Pie data={report.byStageType} dataKey="count" nameKey="stageType" innerRadius={50} outerRadius={80} paddingAngle={2}>
                          {report.byStageType.map((entry, index) => (
                            <Cell key={entry.stageType} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip contentStyle={{ background: "var(--color-bg)", border: "1px solid var(--color-border)", borderRadius: 8, fontSize: 12 }} />
                      </PieChart>
                    </ResponsiveContainer>
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardContent>
                  <p className="mb-4 text-sm font-medium text-[var(--color-fg-muted)]">By business line</p>
                  {report.byBusinessLine.length === 0 ? (
                    <p className="text-sm text-[var(--color-fg-muted)]">Nothing here yet.</p>
                  ) : (
                    <div className="space-y-3">
                      {report.byBusinessLine.map((row) => {
                        const pct = report.total > 0 ? (row.count / report.total) * 100 : 0;
                        return (
                          <div key={row.businessLine} className="flex items-center gap-3">
                            <span className="w-28 shrink-0 truncate text-sm text-[var(--color-fg)]">{row.businessLine}</span>
                            <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-[var(--color-surface-raised)]">
                              <div className="h-full rounded-full bg-[var(--color-fg)]" style={{ width: `${pct}%` }} />
                            </div>
                            <span className="w-8 shrink-0 text-right text-sm text-[var(--color-fg-muted)]">{row.count}</span>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>

            <Card>
              <CardContent>
                <p className="mb-3 text-sm font-medium text-[var(--color-fg-muted)]">Open cases</p>
                {report.cases.length === 0 ? (
                  <p className="text-sm text-[var(--color-fg-muted)]">Nothing here yet.</p>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Code</TableHead>
                        <TableHead>Business line</TableHead>
                        <TableHead>Type</TableHead>
                        <TableHead>Stage</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {report.cases.map((row) => (
                        <TableRow key={row.id}>
                          <TableCell>
                            <Link href={`/admin/cases/${row.id}`} className="font-medium text-[var(--color-fg)] hover:underline">
                              {row.code}
                            </Link>
                          </TableCell>
                          <TableCell className="text-[var(--color-fg-muted)]">{row.businessLine}</TableCell>
                          <TableCell className="text-[var(--color-fg-muted)]">{row.memoType.replace(/_/g, " ")}</TableCell>
                          <TableCell className="text-[var(--color-fg-muted)] capitalize">{row.stageType?.replace(/_/g, " ") ?? "—"}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </div>
        )}
      </QueryBoundary>
    </div>
  );
}
