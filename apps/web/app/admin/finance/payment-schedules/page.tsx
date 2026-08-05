"use client";

import { useState } from "react";
import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Plus } from "@phosphor-icons/react/dist/ssr";
import { apiFetch, ApiError } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PageHeader } from "../../ui";
import { QueryBoundary } from "../../query-boundary";
import { DOCUMENT_STATE_TONE, formatCurrency } from "../constants";

interface PaymentSchedule {
  id: string;
  bankContact: string | null;
  status: "draft" | "exported" | "completed";
  createdAt: string;
}

interface Invoice {
  id: string;
  tenantCustomerId: string;
  currency: string;
  amount: string;
  state: "draft" | "posted" | "paid" | "cancelled";
}

interface OptionEntity {
  id: string;
  name: string;
}

const QUERY_KEY = ["payment-schedules"];

const createSchema = z.object({
  invoiceIds: z.array(z.string().uuid()).min(1, "Choose at least one invoice"),
  bankContact: z.string().optional(),
});
type CreateValues = z.infer<typeof createSchema>;

function CreateDialog({ invoices, customerNameById }: { invoices: Invoice[]; customerNameById: Map<string, string> }) {
  const [open, setOpen] = useState(false);
  const queryClient = useQueryClient();
  const {
    register,
    watch,
    setValue,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
    setError,
  } = useForm<CreateValues>({ resolver: zodResolver(createSchema), defaultValues: { invoiceIds: [] } });
  const selectedIds = watch("invoiceIds");

  const toggleInvoice = (id: string) => {
    setValue("invoiceIds", selectedIds.includes(id) ? selectedIds.filter((iid) => iid !== id) : [...selectedIds, id]);
  };

  const onSubmit = async (values: CreateValues) => {
    try {
      await apiFetch("/payment-schedules", { method: "POST", body: JSON.stringify(values) });
      await queryClient.invalidateQueries({ queryKey: QUERY_KEY });
      setOpen(false);
      reset();
    } catch (error) {
      setError("root", { message: error instanceof ApiError ? error.message : "Something went wrong" });
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <Plus size={16} aria-hidden />
          New schedule
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>New payment schedule</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-1.5">
            <Label>Invoices (posted)</Label>
            <div className="max-h-48 space-y-1.5 overflow-y-auto rounded-lg border border-[var(--color-border)] p-2">
              {invoices.length === 0 ? <p className="text-sm text-[var(--color-fg-muted)]">No posted invoices available.</p> : null}
              {invoices.map((invoice) => (
                <label key={invoice.id} className="flex items-center justify-between gap-2 text-sm text-[var(--color-fg)]">
                  <span className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={selectedIds.includes(invoice.id)}
                      onChange={() => toggleInvoice(invoice.id)}
                      className="h-4 w-4 rounded border-[var(--color-border)]"
                    />
                    {customerNameById.get(invoice.tenantCustomerId) ?? invoice.tenantCustomerId.slice(0, 8)}
                  </span>
                  <span className="text-[var(--color-fg-muted)]">{formatCurrency(invoice.amount, invoice.currency)}</span>
                </label>
              ))}
            </div>
            {errors.invoiceIds ? <p className="text-xs text-red-500">{errors.invoiceIds.message}</p> : null}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="bankContact">Bank contact (optional)</Label>
            <Input id="bankContact" {...register("bankContact")} />
          </div>
          {errors.root ? <p className="text-xs text-red-500">{errors.root.message}</p> : null}
          <DialogFooter>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? "Creating…" : "Create"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export default function PaymentSchedulesPage() {
  const query = useQuery({ queryKey: QUERY_KEY, queryFn: () => apiFetch<PaymentSchedule[]>("/payment-schedules") });
  const invoicesQuery = useQuery({ queryKey: ["invoices"], queryFn: () => apiFetch<Invoice[]>("/invoices") });
  const customersQuery = useQuery({ queryKey: ["tenant-customers"], queryFn: () => apiFetch<OptionEntity[]>("/tenant-customers") });
  const customerNameById = new Map((customersQuery.data ?? []).map((c) => [c.id, c.name]));
  const postedInvoices = (invoicesQuery.data ?? []).filter((i) => i.state === "posted");

  return (
    <div>
      <PageHeader
        title="Payment schedules"
        description="Batches of posted invoices exported for bank payment."
        action={<CreateDialog invoices={postedInvoices} customerNameById={customerNameById} />}
      />
      <QueryBoundary query={query} empty={(data) => data.length === 0}>
        {(schedules) => (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Bank contact</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Created</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {schedules.map((schedule) => (
                <TableRow key={schedule.id}>
                  <TableCell className="font-medium text-[var(--color-fg)]">{schedule.bankContact ?? "—"}</TableCell>
                  <TableCell>
                    <Badge tone={DOCUMENT_STATE_TONE[schedule.status]}>{schedule.status}</Badge>
                  </TableCell>
                  <TableCell className="text-[var(--color-fg-muted)]">{new Date(schedule.createdAt).toLocaleDateString()}</TableCell>
                  <TableCell className="text-right">
                    <Link href={`/admin/finance/payment-schedules/${schedule.id}`} className="text-sm font-medium text-[var(--color-fg)] hover:underline">
                      View
                    </Link>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </QueryBoundary>
    </div>
  );
}
