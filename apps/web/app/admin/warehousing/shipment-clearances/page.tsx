"use client";

import { useState } from "react";
import Link from "next/link";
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
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PageHeader } from "../../ui";
import { QueryBoundary } from "../../query-boundary";
import { CLEARANCE_STAGE_LABEL, CLEARANCE_STAGE_TONE, MODES_OF_TRANSPORT } from "./constants";

interface UserOption {
  id: string;
  name: string;
}

interface CaseOption {
  id: string;
  code: string;
}

interface ShipmentClearance {
  id: string;
  afsNumber: string;
  awbBlNumber: string;
  modeOfTransport: (typeof MODES_OF_TRANSPORT)[number];
  stage: keyof typeof CLEARANCE_STAGE_LABEL;
  deliveryLocation: string | null;
  coordinatorId: string | null;
  createdAt: string;
}

const QUERY_KEY = ["shipment-clearances"];

const createSchema = z.object({
  caseFileId: z.string().uuid({ message: "Choose a case" }),
  afsNumber: z.string().min(1).max(100),
  awbBlNumber: z.string().min(1).max(100),
  shippingFileNumber: z.string().optional(),
  poNumber: z.string().optional(),
  coordinatorId: z.string().optional(),
  pieceCount: z.number().int().min(0).optional(),
  containerCount20: z.number().int().min(0).optional(),
  containerCount40: z.number().int().min(0).optional(),
  weightKg: z.number().min(0).optional(),
  modeOfTransport: z.enum(MODES_OF_TRANSPORT),
  deliveryLocation: z.string().optional(),
});
type CreateValues = z.infer<typeof createSchema>;

function CreateDialog({ cases, users }: { cases: CaseOption[]; users: UserOption[] }) {
  const [open, setOpen] = useState(false);
  const queryClient = useQueryClient();
  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
    setError,
  } = useForm<CreateValues>({ resolver: zodResolver(createSchema), defaultValues: { modeOfTransport: "sea" } });

  const onSubmit = async (values: CreateValues) => {
    try {
      await apiFetch("/shipment-clearances", { method: "POST", body: JSON.stringify(values) });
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
          New clearance
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>New shipment clearance</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="max-h-[70vh] space-y-4 overflow-y-auto pr-1">
          <div className="space-y-1.5">
            <Label>Case</Label>
            <Controller
              control={control}
              name="caseFileId"
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger>
                    <SelectValue placeholder="Choose a case…" />
                  </SelectTrigger>
                  <SelectContent>
                    {cases.map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.code}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
            {errors.caseFileId ? <p className="text-xs text-red-500">{errors.caseFileId.message}</p> : null}
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="afsNumber">AFS number</Label>
              <Input id="afsNumber" {...register("afsNumber")} />
              {errors.afsNumber ? <p className="text-xs text-red-500">{errors.afsNumber.message}</p> : null}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="awbBlNumber">AWB/BL number</Label>
              <Input id="awbBlNumber" {...register("awbBlNumber")} />
              {errors.awbBlNumber ? <p className="text-xs text-red-500">{errors.awbBlNumber.message}</p> : null}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="shippingFileNumber">Shipping file no. (optional)</Label>
              <Input id="shippingFileNumber" {...register("shippingFileNumber")} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="poNumber">PO number (optional)</Label>
              <Input id="poNumber" {...register("poNumber")} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label>Mode of transport</Label>
              <Controller
                control={control}
                name="modeOfTransport"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {MODES_OF_TRANSPORT.map((m) => (
                        <SelectItem key={m} value={m}>
                          {m}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Coordinator (optional)</Label>
              <Controller
                control={control}
                name="coordinatorId"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger>
                      <SelectValue placeholder="Unassigned" />
                    </SelectTrigger>
                    <SelectContent>
                      {users.map((u) => (
                        <SelectItem key={u.id} value={u.id}>
                          {u.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="pieceCount">Pieces</Label>
              <Input id="pieceCount" type="number" min="0" {...register("pieceCount", { valueAsNumber: true })} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="containerCount20">20ft containers</Label>
              <Input id="containerCount20" type="number" min="0" {...register("containerCount20", { valueAsNumber: true })} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="containerCount40">40ft containers</Label>
              <Input id="containerCount40" type="number" min="0" {...register("containerCount40", { valueAsNumber: true })} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="weightKg">Weight (kg)</Label>
              <Input id="weightKg" type="number" step="0.01" min="0" {...register("weightKg", { valueAsNumber: true })} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="deliveryLocation">Delivery location (optional)</Label>
              <Input id="deliveryLocation" {...register("deliveryLocation")} />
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

export default function ShipmentClearancesPage() {
  const query = useQuery({ queryKey: QUERY_KEY, queryFn: () => apiFetch<ShipmentClearance[]>("/shipment-clearances") });
  const casesQuery = useQuery({
    queryKey: ["cases", { businessLine: "cfwd" }],
    queryFn: () => apiFetch<CaseOption[]>("/cases?businessLine=cfwd"),
  });
  const usersQuery = useQuery({ queryKey: ["users"], queryFn: () => apiFetch<UserOption[]>("/users") });
  const userNameById = new Map((usersQuery.data ?? []).map((u) => [u.id, u.name]));

  return (
    <div>
      <PageHeader
        title="Shipment clearances"
        description="Customs clearance tracking from AFS receipt through delivery."
        action={<CreateDialog cases={casesQuery.data ?? []} users={usersQuery.data ?? []} />}
      />
      <QueryBoundary query={query} empty={(data) => data.length === 0}>
        {(clearances) => (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>AFS number</TableHead>
                <TableHead>AWB/BL</TableHead>
                <TableHead>Mode</TableHead>
                <TableHead>Coordinator</TableHead>
                <TableHead>Stage</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {clearances.map((clearance) => (
                <TableRow key={clearance.id}>
                  <TableCell className="font-medium text-[var(--color-fg)]">{clearance.afsNumber}</TableCell>
                  <TableCell className="text-[var(--color-fg-muted)]">{clearance.awbBlNumber}</TableCell>
                  <TableCell className="text-[var(--color-fg-muted)]">{clearance.modeOfTransport}</TableCell>
                  <TableCell className="text-[var(--color-fg-muted)]">
                    {clearance.coordinatorId ? userNameById.get(clearance.coordinatorId) ?? "—" : "—"}
                  </TableCell>
                  <TableCell>
                    <Badge tone={CLEARANCE_STAGE_TONE[clearance.stage]}>{CLEARANCE_STAGE_LABEL[clearance.stage]}</Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <Link href={`/admin/warehousing/shipment-clearances/${clearance.id}`} className="text-sm font-medium text-[var(--color-fg)] hover:underline">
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
