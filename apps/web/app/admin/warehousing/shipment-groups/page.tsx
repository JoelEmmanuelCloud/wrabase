"use client";

import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Pencil, Plus } from "@phosphor-icons/react/dist/ssr";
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

interface ShipmentGroup {
  id: string;
  name: string;
  type: "vessel" | "project";
  tenantCustomerId: string;
  etd: string | null;
  eta: string | null;
}

interface OptionEntity {
  id: string;
  name: string;
}

const GROUP_TYPES = ["vessel", "project"] as const;

const createSchema = z.object({
  tenantCustomerId: z.string().uuid(),
  type: z.enum(GROUP_TYPES),
  name: z.string().min(1).max(200),
  etd: z.string().optional(),
  eta: z.string().optional(),
});
const updateSchema = createSchema.omit({ tenantCustomerId: true, type: true });
type CreateValues = z.infer<typeof createSchema>;
type UpdateValues = z.infer<typeof updateSchema>;

function CreateGroupDialog({ customers }: { customers: OptionEntity[] }) {
  const [open, setOpen] = useState(false);
  const queryClient = useQueryClient();
  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
    setError,
  } = useForm<CreateValues>({ resolver: zodResolver(createSchema), defaultValues: { type: "vessel" } });

  const onSubmit = async (values: CreateValues) => {
    try {
      await apiFetch("/shipment-groups", { method: "POST", body: JSON.stringify(values) });
      await queryClient.invalidateQueries({ queryKey: ["shipment-groups"] });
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
          New group
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>New shipment group</DialogTitle>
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
          <div className="space-y-1.5">
            <Label>Type</Label>
            <Controller
              control={control}
              name="type"
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {GROUP_TYPES.map((t) => (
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
            <Label htmlFor="name">Name</Label>
            <Input id="name" {...register("name")} />
            {errors.name ? <p className="text-xs text-red-500">{errors.name.message}</p> : null}
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="etd">ETD</Label>
              <Input id="etd" type="date" {...register("etd")} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="eta">ETA</Label>
              <Input id="eta" type="date" {...register("eta")} />
            </div>
          </div>
          {errors.root ? <p className="text-xs text-red-500">{errors.root.message}</p> : null}
          <DialogFooter>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? "Saving…" : "Save"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function EditGroupDialog({ group }: { group: ShipmentGroup }) {
  const [open, setOpen] = useState(false);
  const queryClient = useQueryClient();
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
    setError,
  } = useForm<UpdateValues>({
    resolver: zodResolver(updateSchema),
    defaultValues: { name: group.name, etd: group.etd ?? "", eta: group.eta ?? "" },
  });

  const onSubmit = async (values: UpdateValues) => {
    try {
      await apiFetch(`/shipment-groups/${group.id}`, { method: "PATCH", body: JSON.stringify(values) });
      await queryClient.invalidateQueries({ queryKey: ["shipment-groups"] });
      setOpen(false);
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
        <Button variant="ghost" size="icon" aria-label="Edit group">
          <Pencil size={16} aria-hidden />
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Edit {group.name}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="name-edit">Name</Label>
            <Input id="name-edit" {...register("name")} />
            {errors.name ? <p className="text-xs text-red-500">{errors.name.message}</p> : null}
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="etd-edit">ETD</Label>
              <Input id="etd-edit" type="date" {...register("etd")} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="eta-edit">ETA</Label>
              <Input id="eta-edit" type="date" {...register("eta")} />
            </div>
          </div>
          {errors.root ? <p className="text-xs text-red-500">{errors.root.message}</p> : null}
          <DialogFooter>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? "Saving…" : "Save"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export default function ShipmentGroupsPage() {
  const query = useQuery({ queryKey: ["shipment-groups"], queryFn: () => apiFetch<ShipmentGroup[]>("/shipment-groups") });
  const customersQuery = useQuery({ queryKey: ["tenant-customers"], queryFn: () => apiFetch<OptionEntity[]>("/tenant-customers") });
  const customers = customersQuery.data ?? [];
  const customerNameById = new Map(customers.map((c) => [c.id, c.name]));

  return (
    <div>
      <PageHeader title="Shipment groups" description="Vessels and projects that group related receipts and dispatches." action={<CreateGroupDialog customers={customers} />} />
      <QueryBoundary query={query} empty={(data) => data.length === 0}>
        {(groups) => (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Customer</TableHead>
                <TableHead>ETD</TableHead>
                <TableHead>ETA</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {groups.map((group) => (
                <TableRow key={group.id}>
                  <TableCell className="font-medium text-[var(--color-fg)]">{group.name}</TableCell>
                  <TableCell>
                    <Badge tone="neutral">{group.type}</Badge>
                  </TableCell>
                  <TableCell className="text-[var(--color-fg-muted)]">{customerNameById.get(group.tenantCustomerId) ?? "—"}</TableCell>
                  <TableCell className="text-[var(--color-fg-muted)]">{group.etd ? new Date(group.etd).toLocaleDateString() : "—"}</TableCell>
                  <TableCell className="text-[var(--color-fg-muted)]">{group.eta ? new Date(group.eta).toLocaleDateString() : "—"}</TableCell>
                  <TableCell className="text-right">
                    <EditGroupDialog group={group} />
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
