"use client";

import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { DotsThree, Plus } from "@phosphor-icons/react/dist/ssr";
import { apiFetch, ApiError } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PageHeader } from "../../ui";
import { QueryBoundary } from "../../query-boundary";
import { DOCUMENT_STATE_TONE, formatCurrency } from "../constants";
import { useDocumentAction } from "../use-document-action";

interface Invoice {
  id: string;
  tenantCustomerId: string;
  currency: string;
  amount: string;
  state: "draft" | "posted" | "paid" | "cancelled";
  postedAt: string | null;
}

interface OptionEntity {
  id: string;
  name: string;
}

const QUERY_KEY = ["invoices"];

const createSchema = z.object({
  tenantCustomerId: z.string().uuid(),
  currency: z.string().length(3),
  amount: z.number().min(0),
  caseFileId: z.string().optional(),
  saleOrderId: z.string().optional(),
});
type CreateValues = z.infer<typeof createSchema>;

function CreateDialog({ customers }: { customers: OptionEntity[] }) {
  const [open, setOpen] = useState(false);
  const queryClient = useQueryClient();
  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
    setError,
  } = useForm<CreateValues>({ resolver: zodResolver(createSchema), defaultValues: { currency: "NGN" } });

  const onSubmit = async (values: CreateValues) => {
    try {
      await apiFetch("/invoices", { method: "POST", body: JSON.stringify(values) });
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
          New invoice
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>New invoice</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-1.5">
            <Label>Customer</Label>
            <Controller
              control={control}
              name="tenantCustomerId"
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger>
                    <SelectValue placeholder="Choose a customer…" />
                  </SelectTrigger>
                  <SelectContent>
                    {customers.map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
            {errors.tenantCustomerId ? <p className="text-xs text-red-500">Choose a customer</p> : null}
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
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="caseFileId">Case ID (optional)</Label>
              <Input id="caseFileId" {...register("caseFileId")} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="saleOrderId">Sale order ID (optional)</Label>
              <Input id="saleOrderId" {...register("saleOrderId")} />
            </div>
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

const postSchema = z.object({ fxRate: z.number().min(0.000001).optional() });

function PostDialog({ invoiceId }: { invoiceId: string }) {
  const [open, setOpen] = useState(false);
  const queryClient = useQueryClient();
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
    setError,
  } = useForm<z.infer<typeof postSchema>>({ resolver: zodResolver(postSchema) });

  const onSubmit = async (values: z.infer<typeof postSchema>) => {
    try {
      await apiFetch(`/invoices/${invoiceId}/post`, { method: "POST", body: JSON.stringify(values) });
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
        <Button size="sm" variant="secondary">
          Post
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Post invoice</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="fxRate">FX rate (only required if a linked PO is in a different currency)</Label>
            <Input id="fxRate" type="number" step="0.000001" {...register("fxRate", { valueAsNumber: true })} />
          </div>
          {errors.root ? <p className="text-xs text-red-500">{errors.root.message}</p> : null}
          <DialogFooter>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? "Posting…" : "Post"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export default function InvoicesPage() {
  const query = useQuery({ queryKey: QUERY_KEY, queryFn: () => apiFetch<Invoice[]>("/invoices") });
  const customersQuery = useQuery({ queryKey: ["tenant-customers"], queryFn: () => apiFetch<OptionEntity[]>("/tenant-customers") });
  const customerNameById = new Map((customersQuery.data ?? []).map((c) => [c.id, c.name]));
  const { run, error } = useDocumentAction(QUERY_KEY);

  return (
    <div>
      <PageHeader title="Invoices" description="Amounts billed to customers." action={<CreateDialog customers={customersQuery.data ?? []} />} />
      {error ? <p className="mb-4 text-sm text-red-500">{error}</p> : null}
      <QueryBoundary query={query} empty={(data) => data.length === 0}>
        {(invoices) => (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Customer</TableHead>
                <TableHead>Amount</TableHead>
                <TableHead>State</TableHead>
                <TableHead>Posted</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {invoices.map((invoice) => (
                <TableRow key={invoice.id}>
                  <TableCell className="font-medium text-[var(--color-fg)]">{customerNameById.get(invoice.tenantCustomerId) ?? invoice.tenantCustomerId.slice(0, 8)}</TableCell>
                  <TableCell className="text-[var(--color-fg-muted)]">{formatCurrency(invoice.amount, invoice.currency)}</TableCell>
                  <TableCell>
                    <Badge tone={DOCUMENT_STATE_TONE[invoice.state]}>{invoice.state}</Badge>
                  </TableCell>
                  <TableCell className="text-[var(--color-fg-muted)]">{invoice.postedAt ? new Date(invoice.postedAt).toLocaleDateString() : "—"}</TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-1">
                      {invoice.state === "draft" ? <PostDialog invoiceId={invoice.id} /> : null}
                      {invoice.state !== "paid" && invoice.state !== "cancelled" ? (
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" aria-label="Actions">
                              <DotsThree size={18} aria-hidden />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onClick={() => run(`/invoices/${invoice.id}/cancel`)}>Cancel</DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      ) : null}
                    </div>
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
