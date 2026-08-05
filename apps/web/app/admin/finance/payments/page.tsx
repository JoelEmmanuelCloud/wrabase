"use client";

import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Plus } from "@phosphor-icons/react/dist/ssr";
import { apiFetch, ApiError } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PageHeader } from "../../ui";
import { QueryBoundary } from "../../query-boundary";
import { formatCurrency } from "../constants";
import { useDocumentAction } from "../use-document-action";

interface Payment {
  id: string;
  direction: "inbound" | "outbound";
  amount: string;
  currency: string;
  method: string;
  date: string;
  relatedInvoiceId: string | null;
  relatedBillId: string | null;
  isInternalTransfer: boolean;
}

interface InvoiceOption {
  id: string;
  amount: string;
  currency: string;
  state: string;
}

interface BillOption {
  id: string;
  amount: string;
  currency: string;
  state: string;
}

const QUERY_KEY = ["payments"];
const DIRECTIONS = ["inbound", "outbound"] as const;

const createSchema = z.object({
  direction: z.enum(DIRECTIONS),
  amount: z.number().min(0),
  currency: z.string().length(3),
  method: z.string().min(1).max(100),
  date: z.string().min(1),
  relatedInvoiceId: z.string().optional(),
  relatedBillId: z.string().optional(),
  isInternalTransfer: z.boolean(),
});
type CreateValues = z.infer<typeof createSchema>;

function CreateDialog({ invoices, bills }: { invoices: InvoiceOption[]; bills: BillOption[] }) {
  const [open, setOpen] = useState(false);
  const queryClient = useQueryClient();
  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
    setError,
  } = useForm<CreateValues>({
    resolver: zodResolver(createSchema),
    defaultValues: { direction: "inbound", currency: "NGN", isInternalTransfer: false },
  });

  const onSubmit = async (values: CreateValues) => {
    try {
      await apiFetch("/payments", { method: "POST", body: JSON.stringify(values) });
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
          New payment
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>New payment</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label>Direction</Label>
              <Controller
                control={control}
                name="direction"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {DIRECTIONS.map((d) => (
                        <SelectItem key={d} value={d}>
                          {d}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="date">Date</Label>
              <Input id="date" type="date" {...register("date")} />
              {errors.date ? <p className="text-xs text-red-500">Required</p> : null}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="currency">Currency</Label>
              <Input id="currency" {...register("currency")} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="amount">Amount</Label>
              <Input id="amount" type="number" step="0.01" {...register("amount", { valueAsNumber: true })} />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="method">Method</Label>
            <Input id="method" {...register("method")} placeholder="bank_transfer, cash, card…" />
            {errors.method ? <p className="text-xs text-red-500">{errors.method.message}</p> : null}
          </div>
          <div className="space-y-1.5">
            <Label>Related invoice (optional)</Label>
            <Controller
              control={control}
              name="relatedInvoiceId"
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger>
                    <SelectValue placeholder="None" />
                  </SelectTrigger>
                  <SelectContent>
                    {invoices.map((inv) => (
                      <SelectItem key={inv.id} value={inv.id}>
                        {formatCurrency(inv.amount, inv.currency)} · {inv.state}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
          </div>
          <div className="space-y-1.5">
            <Label>Related bill (optional)</Label>
            <Controller
              control={control}
              name="relatedBillId"
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger>
                    <SelectValue placeholder="None" />
                  </SelectTrigger>
                  <SelectContent>
                    {bills.map((bill) => (
                      <SelectItem key={bill.id} value={bill.id}>
                        {formatCurrency(bill.amount, bill.currency)} · {bill.state}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
          </div>
          <div className="flex items-center justify-between rounded-lg border border-[var(--color-border)] px-3 py-2.5">
            <Label htmlFor="isInternalTransfer">Internal transfer</Label>
            <Controller
              control={control}
              name="isInternalTransfer"
              render={({ field }) => <Switch id="isInternalTransfer" checked={field.value} onCheckedChange={field.onChange} />}
            />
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

export default function PaymentsPage() {
  const query = useQuery({ queryKey: QUERY_KEY, queryFn: () => apiFetch<Payment[]>("/payments") });
  const invoicesQuery = useQuery({ queryKey: ["invoices"], queryFn: () => apiFetch<InvoiceOption[]>("/invoices") });
  const billsQuery = useQuery({ queryKey: ["bills"], queryFn: () => apiFetch<BillOption[]>("/bills") });
  const { run, pendingId, error } = useDocumentAction(QUERY_KEY);

  return (
    <div>
      <PageHeader title="Payments" description="Money moving in and out against invoices and bills." action={<CreateDialog invoices={invoicesQuery.data ?? []} bills={billsQuery.data ?? []} />} />
      {error ? <p className="mb-4 text-sm text-red-500">{error}</p> : null}
      <QueryBoundary query={query} empty={(data) => data.length === 0}>
        {(payments) => (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Direction</TableHead>
                <TableHead>Amount</TableHead>
                <TableHead>Method</TableHead>
                <TableHead>Date</TableHead>
                <TableHead>Linked to</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {payments.map((payment) => (
                <TableRow key={payment.id}>
                  <TableCell>
                    <Badge tone={payment.direction === "inbound" ? "success" : "neutral"}>{payment.direction}</Badge>
                  </TableCell>
                  <TableCell className="text-[var(--color-fg-muted)]">{formatCurrency(payment.amount, payment.currency)}</TableCell>
                  <TableCell className="text-[var(--color-fg-muted)]">{payment.method}</TableCell>
                  <TableCell className="text-[var(--color-fg-muted)]">{new Date(payment.date).toLocaleDateString()}</TableCell>
                  <TableCell className="text-[var(--color-fg-muted)]">
                    {payment.relatedInvoiceId ? "Invoice" : payment.relatedBillId ? "Bill" : payment.isInternalTransfer ? "Internal" : "—"}
                  </TableCell>
                  <TableCell className="text-right">
                    {payment.relatedInvoiceId || payment.relatedBillId ? (
                      <Button
                        variant="secondary"
                        size="sm"
                        disabled={pendingId === `/payments/${payment.id}/register`}
                        onClick={() => run(`/payments/${payment.id}/register`, { rowId: `/payments/${payment.id}/register` })}
                      >
                        Register
                      </Button>
                    ) : null}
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
