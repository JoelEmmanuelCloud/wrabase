"use client";

import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Plus } from "@phosphor-icons/react/dist/ssr";
import { apiFetch, ApiError } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PageHeader } from "../../ui";
import { QueryBoundary } from "../../query-boundary";

interface LocationOption {
  id: string;
  name: string;
}

interface StoredItemOption {
  id: string;
  productId: string;
  qty: string;
  location: { name: string };
}

interface PutawayTracking {
  id: string;
  state: "pending_print" | "pending_scan" | "location_mismatch" | "completed";
  storedItem: { productId: string };
  expectedLocation: { name: string } | null;
  scannedLocation: { name: string } | null;
  createdAt: string;
}

const QUERY_KEY = ["putaway"];

const STATE_TONE: Record<PutawayTracking["state"], "neutral" | "success" | "warning" | "danger"> = {
  pending_print: "neutral",
  pending_scan: "warning",
  location_mismatch: "danger",
  completed: "success",
};

const createSchema = z.object({
  storedItemId: z.string().uuid({ message: "Choose a stored item" }),
  expectedLocationId: z.string().optional(),
});
type CreateValues = z.infer<typeof createSchema>;

function CreateDialog({ storedItems, locations }: { storedItems: StoredItemOption[]; locations: LocationOption[] }) {
  const [open, setOpen] = useState(false);
  const queryClient = useQueryClient();
  const {
    control,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
    setError,
  } = useForm<CreateValues>({ resolver: zodResolver(createSchema) });

  const onSubmit = async (values: CreateValues) => {
    try {
      await apiFetch("/putaway", { method: "POST", body: JSON.stringify(values) });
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
          New putaway
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>New putaway</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-1.5">
            <Label>Stored item</Label>
            <Controller
              control={control}
              name="storedItemId"
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger>
                    <SelectValue placeholder="Choose…" />
                  </SelectTrigger>
                  <SelectContent>
                    {storedItems.map((item) => (
                      <SelectItem key={item.id} value={item.id}>
                        {item.productId} · {item.qty} · currently {item.location.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
            {errors.storedItemId ? <p className="text-xs text-red-500">{errors.storedItemId.message}</p> : null}
          </div>
          <div className="space-y-1.5">
            <Label>Expected location (optional, defaults to current)</Label>
            <Controller
              control={control}
              name="expectedLocationId"
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger>
                    <SelectValue placeholder="Same as current" />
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

const scanSchema = z.object({ locationId: z.string().uuid({ message: "Choose a location" }) });
type ScanValues = z.infer<typeof scanSchema>;

function ScanDialog({ trackingId, locations }: { trackingId: string; locations: LocationOption[] }) {
  const [open, setOpen] = useState(false);
  const queryClient = useQueryClient();
  const {
    control,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
    setError,
  } = useForm<ScanValues>({ resolver: zodResolver(scanSchema) });

  const onSubmit = async (values: ScanValues) => {
    try {
      await apiFetch(`/putaway/${trackingId}/scan`, { method: "POST", body: JSON.stringify(values) });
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
          Scan
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Scan location</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-1.5">
            <Label>Scanned location</Label>
            <Controller
              control={control}
              name="locationId"
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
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
            {errors.locationId ? <p className="text-xs text-red-500">{errors.locationId.message}</p> : null}
          </div>
          {errors.root ? <p className="text-xs text-red-500">{errors.root.message}</p> : null}
          <DialogFooter>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? "Scanning…" : "Scan"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function ResolveMismatchMenu({ trackingId }: { trackingId: string }) {
  const queryClient = useQueryClient();
  const [pending, setPending] = useState(false);
  const [error, setErrorMsg] = useState<string | null>(null);

  const resolve = async (acceptScannedLocation: boolean) => {
    setPending(true);
    setErrorMsg(null);
    try {
      await apiFetch(`/putaway/${trackingId}/resolve-mismatch`, {
        method: "POST",
        body: JSON.stringify({ acceptScannedLocation }),
      });
      await queryClient.invalidateQueries({ queryKey: QUERY_KEY });
    } catch (err) {
      setErrorMsg(err instanceof ApiError ? err.message : "Something went wrong");
    } finally {
      setPending(false);
    }
  };

  return (
    <div className="flex flex-col items-end gap-1">
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button size="sm" variant="secondary" disabled={pending}>
            Resolve
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onClick={() => resolve(true)}>Accept scanned location</DropdownMenuItem>
          <DropdownMenuItem onClick={() => resolve(false)}>Reject, revert to expected</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      {error ? <p className="text-xs text-red-500">{error}</p> : null}
    </div>
  );
}

export default function PutawayPage() {
  const query = useQuery({ queryKey: QUERY_KEY, queryFn: () => apiFetch<PutawayTracking[]>("/putaway") });
  const stockQuery = useQuery({ queryKey: ["stock", {}], queryFn: () => apiFetch<StoredItemOption[]>("/stock") });
  const locationsQuery = useQuery({ queryKey: ["locations"], queryFn: () => apiFetch<LocationOption[]>("/locations") });
  const locations = locationsQuery.data ?? [];

  return (
    <div>
      <PageHeader
        title="Putaway"
        description="Scan-confirmed placement of stored items into their expected location."
        action={<CreateDialog storedItems={stockQuery.data ?? []} locations={locations} />}
      />
      <QueryBoundary query={query} empty={(data) => data.length === 0}>
        {(records) => (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Product</TableHead>
                <TableHead>Expected</TableHead>
                <TableHead>Scanned</TableHead>
                <TableHead>State</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {records.map((record) => (
                <TableRow key={record.id}>
                  <TableCell className="font-medium text-[var(--color-fg)]">{record.storedItem.productId}</TableCell>
                  <TableCell className="text-[var(--color-fg-muted)]">{record.expectedLocation?.name ?? "—"}</TableCell>
                  <TableCell className="text-[var(--color-fg-muted)]">{record.scannedLocation?.name ?? "—"}</TableCell>
                  <TableCell>
                    <Badge tone={STATE_TONE[record.state]}>{record.state.replace(/_/g, " ")}</Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-1">
                      {record.state === "pending_scan" ? <ScanDialog trackingId={record.id} locations={locations} /> : null}
                      {record.state === "location_mismatch" ? <ResolveMismatchMenu trackingId={record.id} /> : null}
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
