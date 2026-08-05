"use client";

import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm, Controller, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Plus } from "@phosphor-icons/react/dist/ssr";
import { apiFetch, ApiError } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PageHeader } from "../../ui";
import { QueryBoundary } from "../../query-boundary";

interface OptionEntity {
  id: string;
  name: string;
}

interface StoredItemOption {
  id: string;
  productId: string;
  qty: string;
}

interface PrepaidStorage {
  id: string;
  tenantCustomerId: string;
  containerRef: string;
  flatRate: string;
  period: string;
  items: { id: string; storedItem: { productId: string } }[];
}

const QUERY_KEY = ["prepaid-storage"];

const createSchema = z.object({
  tenantCustomerId: z.string().uuid({ message: "Choose a customer" }),
  containerRef: z.string().min(1).max(200),
  flatRate: z.number().min(0),
  period: z.string().min(1).max(100),
  storedItemIds: z.array(z.string().uuid()).optional(),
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
    setValue,
    formState: { errors, isSubmitting },
    setError,
  } = useForm<CreateValues>({ resolver: zodResolver(createSchema), defaultValues: { period: "monthly", storedItemIds: [] } });
  const tenantCustomerId = useWatch({ control, name: "tenantCustomerId" });
  const selectedIds = useWatch({ control, name: "storedItemIds" }) ?? [];

  const stockQuery = useQuery({
    queryKey: ["stock", { customer: tenantCustomerId }],
    queryFn: () => apiFetch<StoredItemOption[]>(`/stock?customer=${tenantCustomerId}`),
    enabled: Boolean(tenantCustomerId),
  });

  const toggleItem = (id: string) => {
    setValue("storedItemIds", selectedIds.includes(id) ? selectedIds.filter((iid) => iid !== id) : [...selectedIds, id]);
  };

  const onSubmit = async (values: CreateValues) => {
    try {
      await apiFetch("/prepaid-storage", { method: "POST", body: JSON.stringify(values) });
      await queryClient.invalidateQueries({ queryKey: QUERY_KEY });
      setOpen(false);
      reset();
    } catch (error) {
      setError("root", { message: error instanceof ApiError ? error.message : "Something went wrong" });
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) reset();
      }}
    >
      <DialogTrigger asChild>
        <Button>
          <Plus size={16} aria-hidden />
          New prepaid storage
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>New prepaid storage</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-1.5">
            <Label>Customer</Label>
            <Controller
              control={control}
              name="tenantCustomerId"
              render={({ field }) => (
                <Select
                  value={field.value}
                  onValueChange={(v) => {
                    field.onChange(v);
                    setValue("storedItemIds", []);
                  }}
                >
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
            {errors.tenantCustomerId ? <p className="text-xs text-red-500">{errors.tenantCustomerId.message}</p> : null}
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="containerRef">Container ref</Label>
              <Input id="containerRef" {...register("containerRef")} />
              {errors.containerRef ? <p className="text-xs text-red-500">{errors.containerRef.message}</p> : null}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="flatRate">Flat rate</Label>
              <Input id="flatRate" type="number" step="0.0001" min="0" {...register("flatRate", { valueAsNumber: true })} />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="period">Period</Label>
            <Input id="period" {...register("period")} />
          </div>
          {tenantCustomerId ? (
            <div className="space-y-1.5">
              <Label>Stored items (optional)</Label>
              <div className="max-h-40 space-y-1.5 overflow-y-auto rounded-lg border border-[var(--color-border)] p-2">
                {(stockQuery.data ?? []).length === 0 ? (
                  <p className="text-sm text-[var(--color-fg-muted)]">No stock for this customer.</p>
                ) : (
                  (stockQuery.data ?? []).map((item) => (
                    <label key={item.id} className="flex items-center gap-2 text-sm text-[var(--color-fg)]">
                      <input
                        type="checkbox"
                        checked={selectedIds.includes(item.id)}
                        onChange={() => toggleItem(item.id)}
                        className="h-4 w-4 rounded border-[var(--color-border)]"
                      />
                      {item.productId} ({item.qty})
                    </label>
                  ))
                )}
              </div>
            </div>
          ) : null}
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

export default function PrepaidStoragePage() {
  const query = useQuery({ queryKey: QUERY_KEY, queryFn: () => apiFetch<PrepaidStorage[]>("/prepaid-storage") });
  const customersQuery = useQuery({ queryKey: ["tenant-customers"], queryFn: () => apiFetch<OptionEntity[]>("/tenant-customers") });
  const customerNameById = new Map((customersQuery.data ?? []).map((c) => [c.id, c.name]));

  return (
    <div>
      <PageHeader
        title="Prepaid storage"
        description="Flat-rate container storage arrangements."
        action={<CreateDialog customers={customersQuery.data ?? []} />}
      />
      <QueryBoundary query={query} empty={(data) => data.length === 0}>
        {(records) => (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Customer</TableHead>
                <TableHead>Container</TableHead>
                <TableHead>Flat rate</TableHead>
                <TableHead>Period</TableHead>
                <TableHead>Items</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {records.map((record) => (
                <TableRow key={record.id}>
                  <TableCell className="font-medium text-[var(--color-fg)]">
                    {customerNameById.get(record.tenantCustomerId) ?? record.tenantCustomerId.slice(0, 8)}
                  </TableCell>
                  <TableCell className="text-[var(--color-fg-muted)]">{record.containerRef}</TableCell>
                  <TableCell className="text-[var(--color-fg-muted)]">{record.flatRate}</TableCell>
                  <TableCell className="text-[var(--color-fg-muted)]">{record.period}</TableCell>
                  <TableCell className="text-[var(--color-fg-muted)]">{record.items.map((i) => i.storedItem.productId).join(", ") || "—"}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </QueryBoundary>
    </div>
  );
}
