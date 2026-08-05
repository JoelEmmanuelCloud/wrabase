"use client";

import { useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { apiFetch } from "@/lib/api";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PageHeader } from "../../ui";
import { QueryBoundary } from "../../query-boundary";
import { formatCurrency } from "../../finance/constants";

interface Project {
  caseFileId: string;
  code: string;
  customerName: string | null;
  revenue: number;
  cost: number;
  margin: number;
}

interface TopProjectsReport {
  projects: Project[];
}

export default function TopProjectsPage() {
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState<number | undefined>(now.getMonth() + 1);
  const [currency, setCurrency] = useState("NGN");

  const params = new URLSearchParams({ year: String(year), currency });
  if (month) params.set("month", String(month));

  const query = useQuery({
    queryKey: ["reports-top-projects", year, month, currency],
    queryFn: () => apiFetch<TopProjectsReport>(`/reports/top-projects?${params.toString()}`),
  });

  return (
    <div>
      <PageHeader title="Top projects" description="Cases ranked by invoiced revenue for the selected period." />

      <div className="mb-6 flex flex-wrap items-end gap-3">
        <div className="space-y-1.5">
          <Label>Year</Label>
          <Input type="number" value={year} onChange={(e) => setYear(Number(e.target.value))} className="w-24" />
        </div>
        <div className="space-y-1.5">
          <Label>Month</Label>
          <Select value={month ? String(month) : "__all"} onValueChange={(v) => setMonth(v === "__all" ? undefined : Number(v))}>
            <SelectTrigger className="w-32">
              <SelectValue placeholder="All year" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="__all">All year</SelectItem>
              {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
                <SelectItem key={m} value={String(m)}>
                  {new Date(2000, m - 1).toLocaleString("en-US", { month: "long" })}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1.5">
          <Label>Currency</Label>
          <Input value={currency} onChange={(e) => setCurrency(e.target.value.toUpperCase())} className="w-20" />
        </div>
      </div>

      <QueryBoundary query={query}>
        {(report) =>
          report.projects.length === 0 ? (
            <p className="py-6 text-sm text-[var(--color-fg-muted)]">Nothing here yet.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Case</TableHead>
                  <TableHead>Customer</TableHead>
                  <TableHead>Revenue</TableHead>
                  <TableHead>Cost</TableHead>
                  <TableHead>Margin</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {report.projects.map((project) => (
                  <TableRow key={project.caseFileId}>
                    <TableCell>
                      <Link href={`/admin/cases/${project.caseFileId}`} className="font-medium text-[var(--color-fg)] hover:underline">
                        {project.code}
                      </Link>
                    </TableCell>
                    <TableCell className="text-[var(--color-fg-muted)]">{project.customerName ?? "—"}</TableCell>
                    <TableCell className="text-[var(--color-fg-muted)]">{formatCurrency(project.revenue, currency)}</TableCell>
                    <TableCell className="text-[var(--color-fg-muted)]">{formatCurrency(project.cost, currency)}</TableCell>
                    <TableCell className={project.margin < 0 ? "text-red-500" : "text-emerald-600 dark:text-emerald-400"}>
                      {formatCurrency(project.margin, currency)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )
        }
      </QueryBoundary>
    </div>
  );
}
