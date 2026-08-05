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

interface FrameAgreement {
  id: string;
  agreementNo: string;
  revisionNo: number;
  currency: string;
  budgetCeiling: string;
  status: "draft" | "active" | "closed";
}

interface OptionEntity {
  id: string;
  name: string;
}

const QUERY_KEY = ["frame-agreements"];

const createSchema = z.object({
  agreementNo: z.string().min(1).max(100),
  currency: z.string().length(3),
  budgetCeiling: z.number().min(0),
  tenantCustomerIds: z.array(z.string().uuid()).min(1, "Choose at least one customer"),
});
type CreateValues = z.infer<typeof createSchema>;

function CreateDialog({ customers }: { customers: OptionEntity[] }) {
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
  } = useForm<CreateValues>({ resolver: zodResolver(createSchema), defaultValues: { currency: "NGN", tenantCustomerIds: [] } });
  const selectedIds = watch("tenantCustomerIds");

  const toggleCustomer = (id: string) => {
    setValue(
      "tenantCustomerIds",
      selectedIds.includes(id) ? selectedIds.filter((cid) => cid !== id) : [...selectedIds, id],
    );
  };

  const onSubmit = async (values: CreateValues) => {
    try {
      await apiFetch("/frame-agreements", { method: "POST", body: JSON.stringify(values) });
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
          New agreement
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>New frame agreement</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="agreementNo">Agreement no.</Label>
            <Input id="agreementNo" {...register("agreementNo")} />
            {errors.agreementNo ? <p className="text-xs text-red-500">{errors.agreementNo.message}</p> : null}
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="currency">Currency</Label>
              <Input id="currency" {...register("currency")} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="budgetCeiling">Budget ceiling</Label>
              <Input id="budgetCeiling" type="number" step="0.01" {...register("budgetCeiling", { valueAsNumber: true })} />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label>Customers</Label>
            <div className="max-h-40 space-y-1.5 overflow-y-auto rounded-lg border border-[var(--color-border)] p-2">
              {customers.map((customer) => (
                <label key={customer.id} className="flex items-center gap-2 text-sm text-[var(--color-fg)]">
                  <input
                    type="checkbox"
                    checked={selectedIds.includes(customer.id)}
                    onChange={() => toggleCustomer(customer.id)}
                    className="h-4 w-4 rounded border-[var(--color-border)]"
                  />
                  {customer.name}
                </label>
              ))}
            </div>
            {errors.tenantCustomerIds ? <p className="text-xs text-red-500">{errors.tenantCustomerIds.message}</p> : null}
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

export default function FrameAgreementsPage() {
  const query = useQuery({ queryKey: QUERY_KEY, queryFn: () => apiFetch<FrameAgreement[]>("/frame-agreements") });
  const customersQuery = useQuery({ queryKey: ["tenant-customers"], queryFn: () => apiFetch<OptionEntity[]>("/tenant-customers") });

  return (
    <div>
      <PageHeader
        title="Frame agreements"
        description="Standing budget ceilings shared across cases for a set of customers."
        action={<CreateDialog customers={customersQuery.data ?? []} />}
      />
      <QueryBoundary query={query} empty={(data) => data.length === 0}>
        {(agreements) => (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Agreement no.</TableHead>
                <TableHead>Revision</TableHead>
                <TableHead>Budget ceiling</TableHead>
                <TableHead>Status</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {agreements.map((agreement) => (
                <TableRow key={agreement.id}>
                  <TableCell className="font-medium text-[var(--color-fg)]">{agreement.agreementNo}</TableCell>
                  <TableCell className="text-[var(--color-fg-muted)]">{agreement.revisionNo}</TableCell>
                  <TableCell className="text-[var(--color-fg-muted)]">{formatCurrency(agreement.budgetCeiling, agreement.currency)}</TableCell>
                  <TableCell>
                    <Badge tone={DOCUMENT_STATE_TONE[agreement.status]}>{agreement.status}</Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <Link href={`/admin/finance/frame-agreements/${agreement.id}`} className="text-sm font-medium text-[var(--color-fg)] hover:underline">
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
