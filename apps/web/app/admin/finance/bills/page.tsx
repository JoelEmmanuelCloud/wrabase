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

interface Bill {
  id: string;
  vendorId: string;
  currency: string;
  amount: string;
  state: "draft" | "posted" | "paid" | "cancelled";
  purchaseOrderId: string | null;
}

interface OptionEntity {
  id: string;
  name: string;
}

interface PurchaseOrderOption {
  id: string;
  vendorId: string;
  amount: string;
  currency: string;
}

const QUERY_KEY = ["bills"];

const createSchema = z.object({
  vendorId: z.string().uuid(),
  currency: z.string().length(3),
  amount: z.number().min(0),
  purchaseOrderId: z.string().optional(),
});
type CreateValues = z.infer<typeof createSchema>;

function CreateDialog({ vendors, purchaseOrders }: { vendors: OptionEntity[]; purchaseOrders: PurchaseOrderOption[] }) {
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
      await apiFetch("/bills", { method: "POST", body: JSON.stringify(values) });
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
          New bill
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>New bill</DialogTitle>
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
            {errors.vendorId ? <p className="text-xs text-red-500">Choose a vendor</p> : null}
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
            <Label>Purchase order (optional)</Label>
            <Controller
              control={control}
              name="purchaseOrderId"
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger>
                    <SelectValue placeholder="None" />
                  </SelectTrigger>
                  <SelectContent>
                    {purchaseOrders.map((po) => (
                      <SelectItem key={po.id} value={po.id}>
                        {formatCurrency(po.amount, po.currency)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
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

export default function BillsPage() {
  const query = useQuery({ queryKey: QUERY_KEY, queryFn: () => apiFetch<Bill[]>("/bills") });
  const vendorsQuery = useQuery({ queryKey: ["tenant-customers"], queryFn: () => apiFetch<OptionEntity[]>("/tenant-customers") });
  const purchaseOrdersQuery = useQuery({ queryKey: ["purchase-orders"], queryFn: () => apiFetch<PurchaseOrderOption[]>("/purchase-orders") });
  const vendorNameById = new Map((vendorsQuery.data ?? []).map((v) => [v.id, v.name]));
  const { run, error } = useDocumentAction(QUERY_KEY);

  return (
    <div>
      <PageHeader title="Bills" description="Amounts billed by vendors." action={<CreateDialog vendors={vendorsQuery.data ?? []} purchaseOrders={purchaseOrdersQuery.data ?? []} />} />
      {error ? <p className="mb-4 text-sm text-red-500">{error}</p> : null}
      <QueryBoundary query={query} empty={(data) => data.length === 0}>
        {(bills) => (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Vendor</TableHead>
                <TableHead>Amount</TableHead>
                <TableHead>State</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {bills.map((bill) => (
                <TableRow key={bill.id}>
                  <TableCell className="font-medium text-[var(--color-fg)]">{vendorNameById.get(bill.vendorId) ?? bill.vendorId.slice(0, 8)}</TableCell>
                  <TableCell className="text-[var(--color-fg-muted)]">{formatCurrency(bill.amount, bill.currency)}</TableCell>
                  <TableCell>
                    <Badge tone={DOCUMENT_STATE_TONE[bill.state]}>{bill.state}</Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" aria-label="Actions">
                          <DotsThree size={18} aria-hidden />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        {bill.state === "draft" ? (
                          <DropdownMenuItem onClick={() => run(`/bills/${bill.id}/post`)}>Post</DropdownMenuItem>
                        ) : null}
                        {bill.state !== "paid" && bill.state !== "cancelled" ? (
                          <DropdownMenuItem onClick={() => run(`/bills/${bill.id}/cancel`)}>Cancel</DropdownMenuItem>
                        ) : null}
                      </DropdownMenuContent>
                    </DropdownMenu>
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
