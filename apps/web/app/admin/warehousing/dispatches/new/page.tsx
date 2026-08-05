"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { useForm, useFieldArray, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { ArrowLeft, Trash } from "@phosphor-icons/react/dist/ssr";
import { apiFetch, ApiError } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PageHeader } from "../../../ui";

interface TenantCustomer {
  id: string;
  name: string;
  isCarrier: boolean;
}

interface ShipmentGroup {
  id: string;
  name: string;
}

interface StoredItem {
  id: string;
  productId: string;
  qty: string;
  receiptId: string;
  dispatchedAt: string | null;
}

const DISPATCH_TYPES = ["full", "partial", "fractional"] as const;

const sourceLineSchema = z.object({
  receiptPickingId: z.string().uuid(),
  productId: z.string().min(1),
  qty: z.number().min(0.0001),
});
const schema = z.object({
  tenantCustomerId: z.string().uuid(),
  dispatchType: z.enum(DISPATCH_TYPES),
  carrierId: z.string().optional(),
  shipmentGroupId: z.string().optional(),
  sourceLines: z.array(sourceLineSchema).min(1),
});
type FormValues = z.infer<typeof schema>;

export default function NewDispatchPage() {
  const router = useRouter();
  const [submitError, setSubmitError] = useState<string | null>(null);
  const customersQuery = useQuery({ queryKey: ["tenant-customers"], queryFn: () => apiFetch<TenantCustomer[]>("/tenant-customers") });
  const shipmentGroupsQuery = useQuery({ queryKey: ["shipment-groups"], queryFn: () => apiFetch<ShipmentGroup[]>("/shipment-groups") });

  const {
    control,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({ resolver: zodResolver(schema), defaultValues: { dispatchType: "partial", sourceLines: [] } });
  const { fields, append, remove } = useFieldArray({ control, name: "sourceLines" });
  const customerId = watch("tenantCustomerId");

  const stockQuery = useQuery({
    queryKey: ["stock", customerId],
    queryFn: () => apiFetch<StoredItem[]>(`/stock?customer=${customerId}`),
    enabled: Boolean(customerId),
  });

  const availableLines = useMemo(() => {
    const items = (stockQuery.data ?? []).filter((item) => !item.dispatchedAt);
    const grouped = new Map<string, { receiptId: string; productId: string; qty: number }>();
    for (const item of items) {
      const key = `${item.receiptId}:${item.productId}`;
      const entry = grouped.get(key) ?? { receiptId: item.receiptId, productId: item.productId, qty: 0 };
      entry.qty += Number(item.qty);
      grouped.set(key, entry);
    }
    return Array.from(grouped.values());
  }, [stockQuery.data]);

  const customers = customersQuery.data ?? [];
  const carriers = customers.filter((c) => c.isCarrier);

  const onSubmit = async (values: FormValues) => {
    setSubmitError(null);
    try {
      const created = await apiFetch<{ id: string }>("/dispatches", {
        method: "POST",
        body: JSON.stringify({
          ...values,
          sourceLines: values.sourceLines.map(({ receiptPickingId, productId, qty }) => ({ receiptPickingId, productId, qty })),
        }),
      });
      router.push(`/admin/warehousing/dispatches/${created.id}`);
    } catch (error) {
      setSubmitError(error instanceof ApiError ? error.message : "Something went wrong");
    }
  };

  return (
    <div>
      <Link href="/admin/warehousing/dispatches" className="mb-6 inline-flex items-center gap-2 text-sm text-[var(--color-fg-muted)] hover:text-[var(--color-fg)]">
        <ArrowLeft size={16} aria-hidden />
        Back to dispatches
      </Link>
      <PageHeader title="New dispatch" description="Source specific quantities from a customer's stored items." />

      <form onSubmit={handleSubmit(onSubmit)} className="max-w-2xl space-y-6">
        <div className="grid grid-cols-3 gap-4">
          <div className="space-y-1.5">
            <Label>Customer</Label>
            <Controller
              control={control}
              name="tenantCustomerId"
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger>
                    <SelectValue placeholder="Choose…" />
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
          <div className="space-y-1.5">
            <Label>Dispatch type</Label>
            <Controller
              control={control}
              name="dispatchType"
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {DISPATCH_TYPES.map((t) => (
                      <SelectItem key={t} value={t}>
                        {t}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
          </div>
          <div className="space-y-1.5">
            <Label>Carrier</Label>
            <Controller
              control={control}
              name="carrierId"
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger>
                    <SelectValue placeholder="None" />
                  </SelectTrigger>
                  <SelectContent>
                    {carriers.map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <Label>Shipment group</Label>
          <Controller
            control={control}
            name="shipmentGroupId"
            render={({ field }) => (
              <Select value={field.value} onValueChange={field.onChange}>
                <SelectTrigger className="w-64">
                  <SelectValue placeholder="None" />
                </SelectTrigger>
                <SelectContent>
                  {(shipmentGroupsQuery.data ?? []).map((g) => (
                    <SelectItem key={g.id} value={g.id}>
                      {g.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
        </div>

        {customerId ? (
          <div>
            <Label>Available stock</Label>
            {availableLines.length === 0 ? (
              <p className="mt-2 text-sm text-[var(--color-fg-muted)]">No stock available for this customer.</p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Product</TableHead>
                    <TableHead>Available</TableHead>
                    <TableHead />
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {availableLines.map((line) => (
                    <TableRow key={`${line.receiptId}:${line.productId}`}>
                      <TableCell className="text-[var(--color-fg)]">{line.productId}</TableCell>
                      <TableCell className="text-[var(--color-fg-muted)]">{line.qty}</TableCell>
                      <TableCell className="text-right">
                        <Button
                          type="button"
                          variant="secondary"
                          size="sm"
                          onClick={() => append({ receiptPickingId: line.receiptId, productId: line.productId, qty: line.qty })}
                        >
                          Add
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </div>
        ) : null}

        {fields.length > 0 ? (
          <div>
            <Label>Dispatch lines</Label>
            <div className="mt-2 space-y-2">
              {fields.map((field, index) => (
                <div key={field.id} className="flex items-center gap-2 rounded-lg border border-[var(--color-border)] p-2">
                  <span className="flex-1 text-sm text-[var(--color-fg)]">{field.productId}</span>
                  <Controller
                    control={control}
                    name={`sourceLines.${index}.qty` as const}
                    render={({ field: qtyField }) => (
                      <Input
                        type="number"
                        step="0.0001"
                        min="0"
                        value={qtyField.value}
                        onChange={(e) => qtyField.onChange(Number(e.target.value))}
                        className="w-28"
                      />
                    )}
                  />
                  <Button type="button" variant="ghost" size="icon" onClick={() => remove(index)} aria-label="Remove line">
                    <Trash size={16} aria-hidden />
                  </Button>
                </div>
              ))}
            </div>
          </div>
        ) : null}
        {errors.sourceLines ? <p className="text-xs text-red-500">Add at least one source line</p> : null}

        {submitError ? <p className="text-sm text-red-500">{submitError}</p> : null}

        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? "Creating…" : "Create dispatch"}
        </Button>
      </form>
    </div>
  );
}
