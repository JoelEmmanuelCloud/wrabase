"use client";

import { useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm, useFieldArray, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { ArrowLeft, Plus, Trash } from "@phosphor-icons/react/dist/ssr";
import { apiFetch, ApiError } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { QueryBoundary } from "../../../query-boundary";
import { PICKING_STATE_TONE } from "../../constants";

interface Location {
  id: string;
  name: string;
}

interface StoredItem {
  id: string;
  productId: string;
  qty: string;
  location: { name: string };
  dangerous: boolean;
  temperatureSensitive: boolean;
  critical: boolean;
  osd: boolean;
  dispatchedAt: string | null;
}

interface ReceiptDetail {
  id: string;
  state: string;
  tenantCustomer: { name: string };
  carrier: { name: string } | null;
  shipmentGroup: { name: string } | null;
  caseFile: { id: string; code: string } | null;
  storedItems: StoredItem[];
  createdAt: string;
}

function useInvalidateReceipt(id: string) {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: ["receipt", id] });
}

function TransitionButton({ label, action, receiptId }: { label: string; action: "arrive" | "complete"; receiptId: string }) {
  const invalidate = useInvalidateReceipt(receiptId);
  const [loading, setLoading] = useState(false);
  const [error, setErrorMsg] = useState<string | null>(null);

  const onClick = async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      await apiFetch(`/receipts/${receiptId}/${action}`, { method: "POST" });
      await invalidate();
    } catch (error) {
      setErrorMsg(error instanceof ApiError ? error.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex items-center gap-2">
      <Button onClick={onClick} disabled={loading}>
        {loading ? "Working…" : label}
      </Button>
      {error ? <span className="text-xs text-red-500">{error}</span> : null}
    </div>
  );
}

const allocateItemSchema = z.object({
  productId: z.string().min(1),
  locationId: z.string().uuid(),
  qty: z.number().min(0.0001),
  lengthM: z.number().optional(),
  widthM: z.number().optional(),
  heightM: z.number().optional(),
  weightKg: z.number().optional(),
  dangerous: z.boolean(),
  temperatureSensitive: z.boolean(),
  critical: z.boolean(),
  osd: z.boolean(),
});
const allocateSchema = z.object({ items: z.array(allocateItemSchema).min(1) });
type AllocateValues = z.infer<typeof allocateSchema>;

function AllocateDialog({ receiptId, locations }: { receiptId: string; locations: Location[] }) {
  const [open, setOpen] = useState(false);
  const invalidate = useInvalidateReceipt(receiptId);
  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
    setError,
  } = useForm<AllocateValues>({
    resolver: zodResolver(allocateSchema),
    defaultValues: {
      items: [{ productId: "", locationId: "", qty: 1, dangerous: false, temperatureSensitive: false, critical: false, osd: false }],
    },
  });
  const { fields, append, remove } = useFieldArray({ control, name: "items" });

  const onSubmit = async (values: AllocateValues) => {
    try {
      await apiFetch(`/receipts/${receiptId}/allocate`, { method: "POST", body: JSON.stringify(values) });
      await invalidate();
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
        <Button>Allocate</Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Allocate received items</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="max-h-[60vh] space-y-4 overflow-y-auto pr-1">
          {fields.map((field, index) => (
            <div key={field.id} className="space-y-3 rounded-lg border border-[var(--color-border)] p-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium uppercase tracking-wide text-[var(--color-fg-muted)]">Item {index + 1}</span>
                {fields.length > 1 ? (
                  <Button type="button" variant="ghost" size="icon" onClick={() => remove(index)} aria-label="Remove item">
                    <Trash size={14} aria-hidden />
                  </Button>
                ) : null}
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label>Product</Label>
                  <Input {...register(`items.${index}.productId` as const)} />
                </div>
                <div className="space-y-1">
                  <Label>Location</Label>
                  <Controller
                    control={control}
                    name={`items.${index}.locationId` as const}
                    render={({ field: locField }) => (
                      <Select value={locField.value} onValueChange={locField.onChange}>
                        <SelectTrigger>
                          <SelectValue placeholder="Choose…" />
                        </SelectTrigger>
                        <SelectContent>
                          {locations.map((loc) => (
                            <SelectItem key={loc.id} value={loc.id}>
                              {loc.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    )}
                  />
                </div>
                <div className="space-y-1">
                  <Label>Qty</Label>
                  <Input type="number" step="0.0001" min="0" {...register(`items.${index}.qty` as const, { valueAsNumber: true })} />
                </div>
                <div className="space-y-1">
                  <Label>Weight (kg)</Label>
                  <Input type="number" step="0.01" min="0" {...register(`items.${index}.weightKg` as const, { valueAsNumber: true })} />
                </div>
                <div className="space-y-1">
                  <Label>Length (m)</Label>
                  <Input type="number" step="0.01" min="0" {...register(`items.${index}.lengthM` as const, { valueAsNumber: true })} />
                </div>
                <div className="space-y-1">
                  <Label>Width (m)</Label>
                  <Input type="number" step="0.01" min="0" {...register(`items.${index}.widthM` as const, { valueAsNumber: true })} />
                </div>
                <div className="space-y-1">
                  <Label>Height (m)</Label>
                  <Input type="number" step="0.01" min="0" {...register(`items.${index}.heightM` as const, { valueAsNumber: true })} />
                </div>
              </div>
              <div className="flex flex-wrap gap-4 text-sm">
                {(["dangerous", "temperatureSensitive", "critical", "osd"] as const).map((flag) => (
                  <label key={flag} className="flex items-center gap-1.5 text-[var(--color-fg)]">
                    <input type="checkbox" {...register(`items.${index}.${flag}` as const)} className="h-4 w-4 rounded border-[var(--color-border)]" />
                    {flag}
                  </label>
                ))}
              </div>
            </div>
          ))}
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() =>
              append({ productId: "", locationId: "", qty: 1, dangerous: false, temperatureSensitive: false, critical: false, osd: false })
            }
          >
            <Plus size={14} aria-hidden />
            Add item
          </Button>
          {errors.root ? <p className="text-xs text-red-500">{errors.root.message}</p> : null}
          <DialogFooter>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? "Allocating…" : "Allocate"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

const undoLineSchema = z.object({
  storedItemId: z.string().uuid(),
  productId: z.string(),
  maxQty: z.number(),
  qty: z.number().min(0.0001),
});
const undoSchema = z.object({ lines: z.array(undoLineSchema).min(1) });
type UndoValues = z.infer<typeof undoSchema>;

function UndoStorageDialog({ receiptId, storedItems }: { receiptId: string; storedItems: StoredItem[] }) {
  const [open, setOpen] = useState(false);
  const invalidate = useInvalidateReceipt(receiptId);
  const [idempotencyKey] = useState(() => crypto.randomUUID());
  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
    setError,
  } = useForm<UndoValues>({
    resolver: zodResolver(undoSchema),
    defaultValues: {
      lines: storedItems.map((item) => ({
        storedItemId: item.id,
        productId: item.productId,
        maxQty: Number(item.qty),
        qty: Number(item.qty),
      })),
    },
  });
  const { fields } = useFieldArray({ control, name: "lines" });

  const onSubmit = async (values: UndoValues) => {
    for (const line of values.lines) {
      if (line.qty > line.maxQty) {
        setError("root", { message: `Cannot undo ${line.qty} of ${line.productId}, only ${line.maxQty} stored` });
        return;
      }
    }
    try {
      await apiFetch(`/receipts/${receiptId}/undo-storage`, {
        method: "POST",
        body: JSON.stringify({ lines: values.lines.map(({ storedItemId, qty }) => ({ storedItemId, qty })) }),
        headers: { "Idempotency-Key": idempotencyKey },
      });
      await invalidate();
      setOpen(false);
      reset();
    } catch (error) {
      setError("root", { message: error instanceof ApiError ? error.message : "Something went wrong" });
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="secondary">Undo storage</Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Undo storage</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="max-h-[60vh] space-y-4 overflow-y-auto pr-1">
          {fields.map((field, index) => (
            <div key={field.id} className="flex items-center justify-between gap-3 rounded-lg border border-[var(--color-border)] p-3">
              <div>
                <p className="text-sm font-medium text-[var(--color-fg)]">{field.productId}</p>
                <p className="text-xs text-[var(--color-fg-muted)]">Stored: {field.maxQty}</p>
              </div>
              <div className="w-32 space-y-1">
                <Label className="text-xs">Qty to undo</Label>
                <Input type="number" step="0.0001" min="0" max={field.maxQty} {...register(`lines.${index}.qty` as const, { valueAsNumber: true })} />
              </div>
            </div>
          ))}
          {errors.root ? <p className="text-xs text-red-500">{errors.root.message}</p> : null}
          <DialogFooter>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? "Undoing…" : "Undo storage"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export default function ReceiptDetailPage() {
  const params = useParams<{ id: string }>();
  const query = useQuery({ queryKey: ["receipt", params.id], queryFn: () => apiFetch<ReceiptDetail>(`/receipts/${params.id}`) });
  const locationsQuery = useQuery({ queryKey: ["locations"], queryFn: () => apiFetch<Location[]>("/locations") });

  return (
    <div>
      <Link href="/admin/warehousing/receipts" className="mb-6 inline-flex items-center gap-2 text-sm text-[var(--color-fg-muted)] hover:text-[var(--color-fg)]">
        <ArrowLeft size={16} aria-hidden />
        Back to receipts
      </Link>

      <QueryBoundary query={query}>
        {(receipt) => (
          <div className="space-y-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-3">
                  <h1 className="text-2xl font-bold text-[var(--color-fg)]">{receipt.tenantCustomer.name}</h1>
                  <Badge tone={PICKING_STATE_TONE[receipt.state] ?? "neutral"}>{receipt.state.replace(/_/g, " ")}</Badge>
                </div>
                <p className="mt-1 text-sm text-[var(--color-fg-muted)]">
                  {receipt.carrier ? `Carrier: ${receipt.carrier.name} · ` : ""}
                  {receipt.shipmentGroup ? `Group: ${receipt.shipmentGroup.name} · ` : ""}
                  Created {new Date(receipt.createdAt).toLocaleDateString()}
                </p>
              </div>
              <div className="flex gap-2">
                {receipt.state === "draft" ? <TransitionButton label="Arrive" action="arrive" receiptId={receipt.id} /> : null}
                {receipt.state === "arrived" ? <AllocateDialog receiptId={receipt.id} locations={locationsQuery.data ?? []} /> : null}
                {receipt.state === "allocated" ? <TransitionButton label="Complete" action="complete" receiptId={receipt.id} /> : null}
                {receipt.storedItems.some((item) => Number(item.qty) > 0) ? (
                  <UndoStorageDialog receiptId={receipt.id} storedItems={receipt.storedItems.filter((item) => Number(item.qty) > 0)} />
                ) : null}
              </div>
            </div>

            {receipt.caseFile ? (
              <p className="text-sm text-[var(--color-fg-muted)]">
                Linked case:{" "}
                <Link href={`/admin/cases/${receipt.caseFile.id}`} className="text-[var(--color-fg)] hover:underline">
                  {receipt.caseFile.code}
                </Link>
              </p>
            ) : null}

            <Card>
              <CardContent>
                <p className="mb-3 text-sm font-medium text-[var(--color-fg-muted)]">Stored items</p>
                {receipt.storedItems.length === 0 ? (
                  <p className="text-sm text-[var(--color-fg-muted)]">No items allocated yet.</p>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Product</TableHead>
                        <TableHead>Location</TableHead>
                        <TableHead>Qty</TableHead>
                        <TableHead>Flags</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {receipt.storedItems.map((item) => (
                        <TableRow key={item.id}>
                          <TableCell className="text-[var(--color-fg)]">{item.productId}</TableCell>
                          <TableCell className="text-[var(--color-fg-muted)]">{item.location.name}</TableCell>
                          <TableCell className="text-[var(--color-fg-muted)]">{item.qty}</TableCell>
                          <TableCell>
                            <div className="flex flex-wrap gap-1">
                              {item.dangerous ? <Badge tone="warning">dangerous</Badge> : null}
                              {item.temperatureSensitive ? <Badge tone="warning">temp</Badge> : null}
                              {item.critical ? <Badge tone="warning">critical</Badge> : null}
                              {item.osd ? <Badge tone="warning">os&d</Badge> : null}
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </div>
        )}
      </QueryBoundary>
    </div>
  );
}
