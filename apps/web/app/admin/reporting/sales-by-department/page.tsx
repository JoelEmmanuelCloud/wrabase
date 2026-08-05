"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { apiFetch } from "@/lib/api";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PageHeader } from "../../ui";
import { QueryBoundary } from "../../query-boundary";
import { formatCurrency } from "../../finance/constants";

interface OptionEntity {
  id: string;
  name: string;
}

interface SalesReport {
  departments: { departmentId: string; departmentName: string; amount: number; orderCount: number }[];
}

export default function SalesByDepartmentPage() {
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState<number | undefined>(now.getMonth() + 1);
  const [department, setDepartment] = useState<string>();
  const [currency, setCurrency] = useState("NGN");
  const departmentsQuery = useQuery({ queryKey: ["departments"], queryFn: () => apiFetch<OptionEntity[]>("/departments") });

  const params = new URLSearchParams({ year: String(year), currency });
  if (month) params.set("month", String(month));
  if (department) params.set("department", department);

  const query = useQuery({
    queryKey: ["reports-sales-by-department", year, month, department, currency],
    queryFn: () => apiFetch<SalesReport>(`/reports/sales-by-department?${params.toString()}`),
  });

  const total = query.data?.departments.reduce((sum, d) => sum + d.amount, 0) ?? 0;

  return (
    <div>
      <PageHeader title="Sales by department" description="Confirmed sale orders for the selected period." />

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
          <Label>Department</Label>
          <Select value={department ?? "__all"} onValueChange={(v) => setDepartment(v === "__all" ? undefined : v)}>
            <SelectTrigger className="w-44">
              <SelectValue placeholder="All departments" />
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
        <div className="space-y-1.5">
          <Label>Currency</Label>
          <Input value={currency} onChange={(e) => setCurrency(e.target.value.toUpperCase())} className="w-20" />
        </div>
      </div>

      <QueryBoundary query={query}>
        {(report) => (
          <div className="space-y-6">
            <Card>
              <CardContent>
                <p className="text-sm font-medium text-[var(--color-fg-muted)]">Total confirmed sales</p>
                <p className="mt-1 text-3xl font-bold text-[var(--color-fg)]">{formatCurrency(total, currency)}</p>
              </CardContent>
            </Card>

            {report.departments.length === 0 ? (
              <p className="py-6 text-sm text-[var(--color-fg-muted)]">Nothing here yet.</p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Department</TableHead>
                    <TableHead>Orders</TableHead>
                    <TableHead>Amount</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {report.departments
                    .sort((a, b) => b.amount - a.amount)
                    .map((row) => (
                      <TableRow key={row.departmentId}>
                        <TableCell className="font-medium text-[var(--color-fg)]">{row.departmentName}</TableCell>
                        <TableCell className="text-[var(--color-fg-muted)]">{row.orderCount}</TableCell>
                        <TableCell className="text-[var(--color-fg-muted)]">{formatCurrency(row.amount, currency)}</TableCell>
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
