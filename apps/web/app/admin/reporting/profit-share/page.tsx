"use client";

import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { apiFetch, ApiError } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PageHeader } from "../../ui";
import { QueryBoundary } from "../../query-boundary";
import { formatCurrency } from "../../finance/constants";

interface OptionEntity {
  id: string;
  name: string;
}

interface ProfitShareConfig {
  id: string;
  vendorId: string;
  vendor: { name: string };
  profitSharePct: string;
  withholdingTaxPct: string;
  active: boolean;
}

interface ProfitShareReport {
  totalRevenue: number;
  totalCost: number;
  activeVendorId: string | null;
  totals: { margin: number; profitShareAmount: number; withholdingTaxAmount: number; netProfitShare: number };
  lines: {
    caseFileId: string;
    code: string;
    revenue: number;
    cost: number;
    margin: number;
    profitShareAmount: number;
    withholdingTaxAmount: number;
    netProfitShare: number;
  }[];
}

const configSchema = z.object({
  vendorId: z.string().uuid({ message: "Choose a vendor" }),
  profitSharePct: z.number().min(0).max(100),
  withholdingTaxPct: z.number().min(0).max(100),
});
type ConfigValues = z.infer<typeof configSchema>;

function ConfigDialog({ vendors }: { vendors: OptionEntity[] }) {
  const [open, setOpen] = useState(false);
  const queryClient = useQueryClient();
  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
    setError,
  } = useForm<ConfigValues>({ resolver: zodResolver(configSchema) });

  const onSubmit = async (values: ConfigValues) => {
    try {
      await apiFetch("/profit-share-config", { method: "PUT", body: JSON.stringify(values) });
      await queryClient.invalidateQueries({ queryKey: ["profit-share-config"] });
      setOpen(false);
      reset();
    } catch (error) {
      setError("root", { message: error instanceof ApiError ? error.message : "Something went wrong" });
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" variant="secondary">
          Set active vendor
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Set active profit-share vendor</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-1.5">
            <Label>Vendor</Label>
            <Controller
              control={control}
              name="vendorId"
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger>
                    <SelectValue placeholder="Choose a vendor…" />
                  </SelectTrigger>
                  <SelectContent>
                    {vendors.map((v) => (
                      <SelectItem key={v.id} value={v.id}>
                        {v.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
            {errors.vendorId ? <p className="text-xs text-red-500">{errors.vendorId.message}</p> : null}
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="profitSharePct">Profit share %</Label>
              <Input id="profitSharePct" type="number" step="0.01" min="0" max="100" {...register("profitSharePct", { valueAsNumber: true })} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="withholdingTaxPct">Withholding tax %</Label>
              <Input id="withholdingTaxPct" type="number" step="0.01" min="0" max="100" {...register("withholdingTaxPct", { valueAsNumber: true })} />
            </div>
          </div>
          {errors.root ? <p className="text-xs text-red-500">{errors.root.message}</p> : null}
          <DialogFooter>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? "Saving…" : "Save"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export default function ProfitSharePage() {
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState<number | undefined>(now.getMonth() + 1);
  const [currency, setCurrency] = useState("NGN");

  const vendorsQuery = useQuery({ queryKey: ["tenant-customers"], queryFn: () => apiFetch<OptionEntity[]>("/tenant-customers") });
  const configQuery = useQuery({ queryKey: ["profit-share-config"], queryFn: () => apiFetch<ProfitShareConfig[]>("/profit-share-config") });
  const activeConfig = (configQuery.data ?? []).find((c) => c.active);

  const params = new URLSearchParams({ year: String(year), currency });
  if (month) params.set("month", String(month));
  const reportQuery = useQuery({
    queryKey: ["profit-share-report", year, month, currency],
    queryFn: () => apiFetch<ProfitShareReport>(`/profit-share-report?${params.toString()}`),
  });

  return (
    <div>
      <PageHeader
        title="Profit share"
        description="Vendor profit-share and withholding tax computed against closed cases."
        action={<ConfigDialog vendors={vendorsQuery.data ?? []} />}
      />

      <Card className="mb-6 p-4">
        <p className="text-sm font-medium text-[var(--color-fg-muted)]">Active configuration</p>
        {activeConfig ? (
          <p className="mt-1 text-sm text-[var(--color-fg)]">
            {activeConfig.vendor.name} · {activeConfig.profitSharePct}% profit share · {activeConfig.withholdingTaxPct}% withholding tax
          </p>
        ) : (
          <p className="mt-1 text-sm text-[var(--color-fg-muted)]">No active vendor configured.</p>
        )}
      </Card>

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

      <QueryBoundary query={reportQuery}>
        {(report) => (
          <div className="space-y-6">
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              <Card className="p-4">
                <p className="text-xs font-medium text-[var(--color-fg-muted)]">Revenue</p>
                <p className="mt-1 text-xl font-bold text-[var(--color-fg)]">{formatCurrency(report.totalRevenue, currency)}</p>
              </Card>
              <Card className="p-4">
                <p className="text-xs font-medium text-[var(--color-fg-muted)]">Cost</p>
                <p className="mt-1 text-xl font-bold text-[var(--color-fg)]">{formatCurrency(report.totalCost, currency)}</p>
              </Card>
              <Card className="p-4">
                <p className="text-xs font-medium text-[var(--color-fg-muted)]">Margin</p>
                <p className="mt-1 text-xl font-bold text-[var(--color-fg)]">{formatCurrency(report.totals.margin, currency)}</p>
              </Card>
              <Card className="p-4">
                <p className="text-xs font-medium text-[var(--color-fg-muted)]">Net profit share</p>
                <p className="mt-1 text-xl font-bold text-[var(--color-fg)]">{formatCurrency(report.totals.netProfitShare, currency)}</p>
              </Card>
            </div>

            {report.lines.length === 0 ? (
              <p className="py-6 text-sm text-[var(--color-fg-muted)]">Nothing here yet.</p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Case</TableHead>
                    <TableHead>Revenue</TableHead>
                    <TableHead>Cost</TableHead>
                    <TableHead>Margin</TableHead>
                    <TableHead>Profit share</TableHead>
                    <TableHead>Withholding tax</TableHead>
                    <TableHead>Net</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {report.lines.map((line) => (
                    <TableRow key={line.caseFileId}>
                      <TableCell className="font-medium text-[var(--color-fg)]">{line.code}</TableCell>
                      <TableCell className="text-[var(--color-fg-muted)]">{formatCurrency(line.revenue, currency)}</TableCell>
                      <TableCell className="text-[var(--color-fg-muted)]">{formatCurrency(line.cost, currency)}</TableCell>
                      <TableCell className="text-[var(--color-fg-muted)]">{formatCurrency(line.margin, currency)}</TableCell>
                      <TableCell className="text-[var(--color-fg-muted)]">{formatCurrency(line.profitShareAmount, currency)}</TableCell>
                      <TableCell className="text-[var(--color-fg-muted)]">{formatCurrency(line.withholdingTaxAmount, currency)}</TableCell>
                      <TableCell className="text-[var(--color-fg-muted)]">{formatCurrency(line.netProfitShare, currency)}</TableCell>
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
