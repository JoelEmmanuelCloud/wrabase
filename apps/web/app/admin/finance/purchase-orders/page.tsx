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

interface PurchaseOrder {
  id: string;
  vendorId: string;
  currency: string;
  amount: string;
  state: "draft" | "confirmed" | "cancelled";
  managerSignedBy: string | null;
  requesterSignedBy: string | null;
  caseFileId: string | null;
}

interface OptionEntity {
  id: string;
  name: string;
}

const QUERY_KEY = ["purchase-orders"];

const createSchema = z.object({
  vendorId: z.string().uuid(),
  currency: z.string().length(3),
  amount: z.number().min(0),
  caseFileId: z.string().optional(),
});
type CreateValues = z.infer<typeof createSchema>;

function CreateDialog({ vendors }: { vendors: OptionEntity[] }) {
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
      await apiFetch("/purchase-orders", { method: "POST", body: JSON.stringify(values) });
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
          New purchase order
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>New purchase order</DialogTitle>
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
            <Label htmlFor="caseFileId">Case ID (optional)</Label>
            <Input id="caseFileId" {...register("caseFileId")} placeholder="Link to a case if applicable" />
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

export default function PurchaseOrdersPage() {
  const query = useQuery({ queryKey: QUERY_KEY, queryFn: () => apiFetch<PurchaseOrder[]>("/purchase-orders") });
  const vendorsQuery = useQuery({ queryKey: ["tenant-customers"], queryFn: () => apiFetch<OptionEntity[]>("/tenant-customers") });
  const vendorNameById = new Map((vendorsQuery.data ?? []).map((v) => [v.id, v.name]));
  const { run, error } = useDocumentAction(QUERY_KEY);

  return (
    <div>
      <PageHeader title="Purchase orders" description="Commitments to vendors for goods or services." action={<CreateDialog vendors={vendorsQuery.data ?? []} />} />
      {error ? <p className="mb-4 text-sm text-red-500">{error}</p> : null}
      <QueryBoundary query={query} empty={(data) => data.length === 0}>
        {(orders) => (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Vendor</TableHead>
                <TableHead>Amount</TableHead>
                <TableHead>State</TableHead>
                <TableHead>Signatures</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {orders.map((po) => (
                <TableRow key={po.id}>
                  <TableCell className="font-medium text-[var(--color-fg)]">{vendorNameById.get(po.vendorId) ?? po.vendorId.slice(0, 8)}</TableCell>
                  <TableCell className="text-[var(--color-fg-muted)]">{formatCurrency(po.amount, po.currency)}</TableCell>
                  <TableCell>
                    <Badge tone={DOCUMENT_STATE_TONE[po.state]}>{po.state}</Badge>
                  </TableCell>
                  <TableCell className="text-[var(--color-fg-muted)]">
                    {po.managerSignedBy ? "Manager ✓" : "Manager —"} · {po.requesterSignedBy ? "Requester ✓" : "Requester —"}
                  </TableCell>
                  <TableCell className="text-right">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" aria-label="Actions">
                          <DotsThree size={18} aria-hidden />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        {po.state === "draft" ? (
                          <DropdownMenuItem onClick={() => run(`/purchase-orders/${po.id}/confirm`)}>Confirm</DropdownMenuItem>
                        ) : null}
                        {po.state === "confirmed" && !po.managerSignedBy ? (
                          <DropdownMenuItem onClick={() => run(`/purchase-orders/${po.id}/manager-sign`)}>Manager sign</DropdownMenuItem>
                        ) : null}
                        {po.managerSignedBy && !po.requesterSignedBy ? (
                          <DropdownMenuItem onClick={() => run(`/purchase-orders/${po.id}/requester-sign`)}>Requester sign</DropdownMenuItem>
                        ) : null}
                        {po.state !== "cancelled" ? (
                          <DropdownMenuItem onClick={() => run(`/purchase-orders/${po.id}/cancel`)}>Cancel</DropdownMenuItem>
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
