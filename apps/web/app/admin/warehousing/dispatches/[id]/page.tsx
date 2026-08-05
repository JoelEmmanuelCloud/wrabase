"use client";

import { useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm, useFieldArray, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { ArrowLeft } from "@phosphor-icons/react/dist/ssr";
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

interface DispatchDetail {
  id: string;
  state: string;
  dispatchType: string | null;
  tenantCustomer: { name: string };
  carrier: { name: string } | null;
  shipmentGroup: { name: string } | null;
  caseFile: { id: string; code: string } | null;
  dispatchLinesAsDispatch: { id: string; productId: string; qtyRequested: string; receiptPickingId: string }[];
  dispatchAudits: { id: string; productId: string; qtyBefore: string; qtyDispatched: string; qtyAfter: string; createdAt: string }[];
  createdAt: string;
}

function DispatchButton({ dispatchId }: { dispatchId: string }) {
  const queryClient = useQueryClient();
  const [idempotencyKey] = useState(() => crypto.randomUUID());
  const [loading, setLoading] = useState(false);
  const [error, setErrorMsg] = useState<string | null>(null);

  const onClick = async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      await apiFetch(`/dispatches/${dispatchId}/dispatch`, {
        method: "POST",
        headers: { "Idempotency-Key": idempotencyKey },
      });
      await queryClient.invalidateQueries({ queryKey: ["dispatch", dispatchId] });
    } catch (error) {
      setErrorMsg(error instanceof ApiError ? error.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex items-center gap-2">
      <Button onClick={onClick} disabled={loading}>
        {loading ? "Dispatching…" : "Dispatch"}
      </Button>
      {error ? <span className="text-xs text-red-500">{error}</span> : null}
    </div>
  );
}

const returnLineSchema = z.object({
  receiptPickingId: z.string().uuid(),
  productId: z.string().min(1),
  locationId: z.string().uuid({ message: "Choose a location" }),
  qty: z.number().min(0.0001),
});
const returnSchema = z.object({ lines: z.array(returnLineSchema).min(1) });
type ReturnValues = z.infer<typeof returnSchema>;

function ReturnToStockDialog({
  dispatch,
  locations,
}: {
  dispatch: DispatchDetail;
  locations: Location[];
}) {
  const [open, setOpen] = useState(false);
  const queryClient = useQueryClient();
  const [idempotencyKey] = useState(() => crypto.randomUUID());
  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
    setError,
  } = useForm<ReturnValues>({
    resolver: zodResolver(returnSchema),
    defaultValues: {
      lines: dispatch.dispatchLinesAsDispatch.map((line) => ({
        receiptPickingId: line.receiptPickingId,
        productId: line.productId,
        locationId: "",
        qty: Number(line.qtyRequested),
      })),
    },
  });
  const { fields } = useFieldArray({ control, name: "lines" });

  const onSubmit = async (values: ReturnValues) => {
    try {
      await apiFetch(`/dispatches/${dispatch.id}/return-to-stock`, {
        method: "POST",
        body: JSON.stringify(values),
        headers: { "Idempotency-Key": idempotencyKey },
      });
      await queryClient.invalidateQueries({ queryKey: ["dispatch", dispatch.id] });
      setOpen(false);
      reset();
    } catch (error) {
      setError("root", { message: error instanceof ApiError ? error.message : "Something went wrong" });
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="secondary">Return to stock</Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Return to stock</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="max-h-[60vh] space-y-4 overflow-y-auto pr-1">
          {fields.map((field, index) => (
            <div key={field.id} className="space-y-3 rounded-lg border border-[var(--color-border)] p-3">
              <p className="text-xs font-medium uppercase tracking-wide text-[var(--color-fg-muted)]">{field.productId}</p>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label>Location</Label>
                  <Controller
                    control={control}
                    name={`lines.${index}.locationId` as const}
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
                  {errors.lines?.[index]?.locationId ? (
                    <p className="text-xs text-red-500">{errors.lines[index]?.locationId?.message}</p>
                  ) : null}
                </div>
                <div className="space-y-1">
                  <Label>Qty to return</Label>
                  <Input type="number" step="0.0001" min="0" {...register(`lines.${index}.qty` as const, { valueAsNumber: true })} />
                </div>
              </div>
            </div>
          ))}
          {errors.root ? <p className="text-xs text-red-500">{errors.root.message}</p> : null}
          <DialogFooter>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? "Returning…" : "Return to stock"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export default function DispatchDetailPage() {
  const params = useParams<{ id: string }>();
  const query = useQuery({
    queryKey: ["dispatch", params.id],
    queryFn: () => apiFetch<DispatchDetail>(`/dispatches/${params.id}`),
  });
  const locationsQuery = useQuery({ queryKey: ["locations"], queryFn: () => apiFetch<Location[]>("/locations") });

  return (
    <div>
      <Link href="/admin/warehousing/dispatches" className="mb-6 inline-flex items-center gap-2 text-sm text-[var(--color-fg-muted)] hover:text-[var(--color-fg)]">
        <ArrowLeft size={16} aria-hidden />
        Back to dispatches
      </Link>

      <QueryBoundary query={query}>
        {(dispatch) => (
          <div className="space-y-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-3">
                  <h1 className="text-2xl font-bold text-[var(--color-fg)]">{dispatch.tenantCustomer.name}</h1>
                  <Badge tone={PICKING_STATE_TONE[dispatch.state] ?? "neutral"}>{dispatch.state.replace(/_/g, " ")}</Badge>
                </div>
                <p className="mt-1 text-sm text-[var(--color-fg-muted)]">
                  {dispatch.dispatchType ? `${dispatch.dispatchType} · ` : ""}
                  {dispatch.carrier ? `Carrier: ${dispatch.carrier.name} · ` : ""}
                  {dispatch.shipmentGroup ? `Group: ${dispatch.shipmentGroup.name} · ` : ""}
                  Created {new Date(dispatch.createdAt).toLocaleDateString()}
                </p>
              </div>
              {dispatch.state === "awaiting_dispatch" ? <DispatchButton dispatchId={dispatch.id} /> : null}
              {dispatch.state === "dispatch" ? <ReturnToStockDialog dispatch={dispatch} locations={locationsQuery.data ?? []} /> : null}
            </div>

            {dispatch.caseFile ? (
              <p className="text-sm text-[var(--color-fg-muted)]">
                Linked case:{" "}
                <Link href={`/admin/cases/${dispatch.caseFile.id}`} className="text-[var(--color-fg)] hover:underline">
                  {dispatch.caseFile.code}
                </Link>
              </p>
            ) : null}

            <Card>
              <CardContent>
                <p className="mb-3 text-sm font-medium text-[var(--color-fg-muted)]">Requested source lines</p>
                {dispatch.dispatchLinesAsDispatch.length === 0 ? (
                  <p className="text-sm text-[var(--color-fg-muted)]">No source lines.</p>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Product</TableHead>
                        <TableHead>Requested qty</TableHead>
                        <TableHead>Source receipt</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {dispatch.dispatchLinesAsDispatch.map((line) => (
                        <TableRow key={line.id}>
                          <TableCell className="text-[var(--color-fg)]">{line.productId}</TableCell>
                          <TableCell className="text-[var(--color-fg-muted)]">{line.qtyRequested}</TableCell>
                          <TableCell className="text-[var(--color-fg-muted)]">
                            <Link href={`/admin/warehousing/receipts/${line.receiptPickingId}`} className="hover:underline">
                              {line.receiptPickingId.slice(0, 8)}
                            </Link>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>

            {dispatch.dispatchAudits.length > 0 ? (
              <Card>
                <CardContent>
                  <p className="mb-3 text-sm font-medium text-[var(--color-fg-muted)]">Execution history</p>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Product</TableHead>
                        <TableHead>Before</TableHead>
                        <TableHead>Change</TableHead>
                        <TableHead>After</TableHead>
                        <TableHead>When</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {dispatch.dispatchAudits.map((audit) => (
                        <TableRow key={audit.id}>
                          <TableCell className="text-[var(--color-fg)]">{audit.productId}</TableCell>
                          <TableCell className="text-[var(--color-fg-muted)]">{audit.qtyBefore}</TableCell>
                          <TableCell className="text-[var(--color-fg-muted)]">{audit.qtyDispatched}</TableCell>
                          <TableCell className="text-[var(--color-fg-muted)]">{audit.qtyAfter}</TableCell>
                          <TableCell className="text-[var(--color-fg-muted)]">{new Date(audit.createdAt).toLocaleString()}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            ) : null}
          </div>
        )}
      </QueryBoundary>
    </div>
  );
}
