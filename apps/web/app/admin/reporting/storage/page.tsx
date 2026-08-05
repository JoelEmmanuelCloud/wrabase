"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { apiFetch } from "@/lib/api";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PageHeader } from "../../ui";
import { QueryBoundary } from "../../query-boundary";

interface OptionEntity {
  id: string;
  name: string;
}

interface StorageReport {
  taggedLines: {
    storedItemId: string;
    productId: string;
    customerPoRef: string | null;
    areaSqm: number;
    storageDays: number;
    rate: number;
    amount: number;
  }[];
  prepaidLines: { prepaidStorageId: string; containerRef: string; period: string; flatRate: number }[];
  totals: { prepaidTotal: number; taggedTotal: number; grandTotal: number };
}

function toDateInputValue(date: Date) {
  return date.toISOString().slice(0, 10);
}

export default function StorageReportPage() {
  const now = new Date();
  const monthAgo = new Date(now);
  monthAgo.setUTCMonth(monthAgo.getUTCMonth() - 1);

  const [customer, setCustomer] = useState<string>();
  const [from, setFrom] = useState(toDateInputValue(monthAgo));
  const [to, setTo] = useState(toDateInputValue(now));

  const customersQuery = useQuery({ queryKey: ["tenant-customers"], queryFn: () => apiFetch<OptionEntity[]>("/tenant-customers") });

  const params = customer ? new URLSearchParams({ customer, from, to }) : undefined;
  const reportQuery = useQuery({
    queryKey: ["storage-report", customer, from, to],
    queryFn: () => apiFetch<StorageReport>(`/storage-report?${params!.toString()}`),
    enabled: Boolean(customer),
  });

  return (
    <div>
      <PageHeader title="Storage report" description="Tagged and prepaid storage charges for a customer over a date range." />

      <div className="mb-6 flex flex-wrap items-end gap-3">
        <div className="space-y-1.5">
          <Label>Customer</Label>
          <Select value={customer} onValueChange={setCustomer}>
            <SelectTrigger className="w-56">
              <SelectValue placeholder="Choose a customer…" />
            </SelectTrigger>
            <SelectContent>
              {(customersQuery.data ?? []).map((c) => (
                <SelectItem key={c.id} value={c.id}>
                  {c.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1.5">
          <Label>From</Label>
          <Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
        </div>
        <div className="space-y-1.5">
          <Label>To</Label>
          <Input type="date" value={to} onChange={(e) => setTo(e.target.value)} />
        </div>
      </div>

      {!customer ? (
        <p className="py-6 text-sm text-[var(--color-fg-muted)]">Choose a customer to generate the report.</p>
      ) : (
        <QueryBoundary query={reportQuery}>
          {(report) => (
            <div className="space-y-6">
              <div className="grid grid-cols-3 gap-4">
                <Card className="p-4">
                  <p className="text-xs font-medium text-[var(--color-fg-muted)]">Tagged storage</p>
                  <p className="mt-1 text-xl font-bold text-[var(--color-fg)]">{report.totals.taggedTotal.toFixed(2)}</p>
                </Card>
                <Card className="p-4">
                  <p className="text-xs font-medium text-[var(--color-fg-muted)]">Prepaid storage</p>
                  <p className="mt-1 text-xl font-bold text-[var(--color-fg)]">{report.totals.prepaidTotal.toFixed(2)}</p>
                </Card>
                <Card className="p-4">
                  <p className="text-xs font-medium text-[var(--color-fg-muted)]">Grand total</p>
                  <p className="mt-1 text-xl font-bold text-[var(--color-fg)]">{report.totals.grandTotal.toFixed(2)}</p>
                </Card>
              </div>

              <div>
                <p className="mb-3 text-sm font-medium text-[var(--color-fg-muted)]">Tagged items</p>
                {report.taggedLines.length === 0 ? (
                  <p className="text-sm text-[var(--color-fg-muted)]">No tagged storage in this period.</p>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Product</TableHead>
                        <TableHead>Area (sqm)</TableHead>
                        <TableHead>Days</TableHead>
                        <TableHead>Rate</TableHead>
                        <TableHead>Amount</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {report.taggedLines.map((line) => (
                        <TableRow key={line.storedItemId}>
                          <TableCell className="text-[var(--color-fg)]">{line.productId}</TableCell>
                          <TableCell className="text-[var(--color-fg-muted)]">{line.areaSqm}</TableCell>
                          <TableCell className="text-[var(--color-fg-muted)]">{line.storageDays}</TableCell>
                          <TableCell className="text-[var(--color-fg-muted)]">{line.rate}</TableCell>
                          <TableCell className="text-[var(--color-fg-muted)]">{line.amount.toFixed(2)}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </div>

              <div>
                <p className="mb-3 text-sm font-medium text-[var(--color-fg-muted)]">Prepaid containers</p>
                {report.prepaidLines.length === 0 ? (
                  <p className="text-sm text-[var(--color-fg-muted)]">No prepaid storage for this customer.</p>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Container</TableHead>
                        <TableHead>Period</TableHead>
                        <TableHead>Flat rate</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {report.prepaidLines.map((line) => (
                        <TableRow key={line.prepaidStorageId}>
                          <TableCell className="text-[var(--color-fg)]">{line.containerRef}</TableCell>
                          <TableCell className="text-[var(--color-fg-muted)]">{line.period}</TableCell>
                          <TableCell className="text-[var(--color-fg-muted)]">{line.flatRate}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </div>
            </div>
          )}
        </QueryBoundary>
      )}
    </div>
  );
}
