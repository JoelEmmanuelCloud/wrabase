"use client";

import { useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { apiFetch } from "@/lib/api";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PageHeader } from "../../ui";
import { QueryBoundary } from "../../query-boundary";
import { BUSINESS_LINES, SLA_TONE } from "../../cases/constants";

interface OptionEntity {
  id: string;
  name: string;
}

interface OverdueRow {
  id: string;
  code: string;
  businessLine: string;
  stageType: string | null;
  enteredCurrentStageAt: string | null;
  slaStatus: "green" | "yellow" | "red" | null;
}

interface OverdueReport {
  total: number;
  counts: { green: number; yellow: number; red: number; unknown: number };
  cases: OverdueRow[];
}

export default function OverdueReportPage() {
  const [businessLine, setBusinessLine] = useState<string>();
  const [department, setDepartment] = useState<string>();
  const departmentsQuery = useQuery({ queryKey: ["departments"], queryFn: () => apiFetch<OptionEntity[]>("/departments") });

  const params = new URLSearchParams();
  if (businessLine) params.set("businessLine", businessLine);
  if (department) params.set("department", department);
  const queryString = params.toString();

  const query = useQuery({
    queryKey: ["reports-overdue", businessLine, department],
    queryFn: () => apiFetch<OverdueReport>(`/reports/overdue${queryString ? `?${queryString}` : ""}`),
  });

  return (
    <div>
      <PageHeader title="SLA & overdue" description="Cases currently in progress, by SLA status." />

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
        <Select value={department ?? "__all"} onValueChange={(v) => setDepartment(v === "__all" ? undefined : v)}>
          <SelectTrigger className="w-44">
            <SelectValue placeholder="Department" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="__all">All departments</SelectItem>
            {(departmentsQuery.data ?? []).map((d) => (
              <SelectItem key={d.id} value={d.id}>
                {d.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <QueryBoundary query={query}>
        {(report) => (
          <div className="space-y-6">
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              <Card>
                <CardContent>
                  <p className="text-sm font-medium text-[var(--color-fg-muted)]">Total in progress</p>
                  <p className="mt-1 text-2xl font-bold text-[var(--color-fg)]">{report.total}</p>
                </CardContent>
              </Card>
              {(["green", "yellow", "red"] as const).map((status) => (
                <Card key={status}>
                  <CardContent>
                    <Badge tone={SLA_TONE[status]}>{status}</Badge>
                    <p className="mt-2 text-2xl font-bold text-[var(--color-fg)]">{report.counts[status]}</p>
                  </CardContent>
                </Card>
              ))}
            </div>

            {report.cases.length === 0 ? (
              <p className="py-6 text-sm text-[var(--color-fg-muted)]">Nothing here yet.</p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Code</TableHead>
                    <TableHead>Business line</TableHead>
                    <TableHead>Stage</TableHead>
                    <TableHead>Entered stage</TableHead>
                    <TableHead>SLA</TableHead>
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
                      <TableCell className="text-[var(--color-fg-muted)] capitalize">{row.stageType?.replace(/_/g, " ") ?? "—"}</TableCell>
                      <TableCell className="text-[var(--color-fg-muted)]">
                        {row.enteredCurrentStageAt ? new Date(row.enteredCurrentStageAt).toLocaleDateString() : "—"}
                      </TableCell>
                      <TableCell>{row.slaStatus ? <Badge tone={SLA_TONE[row.slaStatus]}>{row.slaStatus}</Badge> : "—"}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </div>
        )}
      </QueryBoundary>
    </div>
  );
}
