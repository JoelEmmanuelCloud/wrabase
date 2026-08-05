"use client";

import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm, useFieldArray, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Plus, Trash } from "@phosphor-icons/react/dist/ssr";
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

interface StorageBandLine {
  id: string;
  bandFrom: string;
  bandTo: string | null;
  rate: string;
}

interface StorageBandConfig {
  id: string;
  tenantCustomerId: string;
  lines: StorageBandLine[];
}

const QUERY_KEY = ["storage-bands"];

const lineSchema = z.object({
  bandFrom: z.number().min(0),
  bandTo: z.number().min(0).optional(),
  rate: z.number().min(0),
});
const formSchema = z.object({
  tenantCustomerId: z.string().uuid({ message: "Choose a customer" }),
  lines: z.array(lineSchema).min(1, "Add at least one band"),
});
type FormValues = z.infer<typeof formSchema>;

function ConfigureDialog({
  customers,
  config,
  trigger,
}: {
  customers: OptionEntity[];
  config?: StorageBandConfig;
  trigger: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const queryClient = useQueryClient();
  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
    setError,
  } = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      tenantCustomerId: config?.tenantCustomerId,
      lines: config
        ? config.lines.map((l) => ({ bandFrom: Number(l.bandFrom), bandTo: l.bandTo ? Number(l.bandTo) : undefined, rate: Number(l.rate) }))
        : [{ bandFrom: 0, rate: 0 }],
    },
  });
  const { fields, append, remove } = useFieldArray({ control, name: "lines" });

  const onSubmit = async (values: FormValues) => {
    try {
      await apiFetch("/storage-bands", { method: "PUT", body: JSON.stringify(values) });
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
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>{config ? "Edit storage bands" : "New storage bands"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="max-h-[60vh] space-y-4 overflow-y-auto pr-1">
          <div className="space-y-1.5">
            <Label>Customer</Label>
            <Controller
              control={control}
              name="tenantCustomerId"
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange} disabled={Boolean(config)}>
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

          <div className="space-y-2">
            <Label>Bands</Label>
            {fields.map((field, index) => (
              <div key={field.id} className="flex items-end gap-2 rounded-lg border border-[var(--color-border)] p-2">
                <div className="flex-1 space-y-1">
                  <Label className="text-xs">From</Label>
                  <Input type="number" step="0.0001" min="0" {...register(`lines.${index}.bandFrom` as const, { valueAsNumber: true })} />
                </div>
                <div className="flex-1 space-y-1">
                  <Label className="text-xs">To (optional)</Label>
                  <Input type="number" step="0.0001" min="0" {...register(`lines.${index}.bandTo` as const, { valueAsNumber: true })} />
                </div>
                <div className="flex-1 space-y-1">
                  <Label className="text-xs">Rate</Label>
                  <Input type="number" step="0.0001" min="0" {...register(`lines.${index}.rate` as const, { valueAsNumber: true })} />
                </div>
                <Button type="button" variant="ghost" size="icon" onClick={() => remove(index)} aria-label="Remove band">
                  <Trash size={14} aria-hidden />
                </Button>
              </div>
            ))}
            {errors.lines?.message ? <p className="text-xs text-red-500">{errors.lines.message}</p> : null}
            <Button type="button" variant="secondary" size="sm" onClick={() => append({ bandFrom: 0, rate: 0 })}>
              <Plus size={12} aria-hidden />
              Add band
            </Button>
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

export default function StorageBandsPage() {
  const query = useQuery({ queryKey: QUERY_KEY, queryFn: () => apiFetch<StorageBandConfig[]>("/storage-bands") });
  const customersQuery = useQuery({ queryKey: ["tenant-customers"], queryFn: () => apiFetch<OptionEntity[]>("/tenant-customers") });
  const customers = customersQuery.data ?? [];
  const customerNameById = new Map(customers.map((c) => [c.id, c.name]));
  const configuredCustomerIds = new Set((query.data ?? []).map((c) => c.tenantCustomerId));
  const unconfiguredCustomers = customers.filter((c) => !configuredCustomerIds.has(c.id));

  return (
    <div>
      <PageHeader
        title="Storage bands"
        description="Per-customer tiered storage rates."
        action={
          unconfiguredCustomers.length > 0 ? (
            <ConfigureDialog customers={unconfiguredCustomers} trigger={<Button><Plus size={16} aria-hidden />New bands</Button>} />
          ) : undefined
        }
      />
      <QueryBoundary query={query} empty={(data) => data.length === 0}>
        {(configs) => (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Customer</TableHead>
                <TableHead>Bands</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {configs.map((config) => (
                <TableRow key={config.id}>
                  <TableCell className="font-medium text-[var(--color-fg)]">
                    {customerNameById.get(config.tenantCustomerId) ?? config.tenantCustomerId.slice(0, 8)}
                  </TableCell>
                  <TableCell className="text-[var(--color-fg-muted)]">
                    {config.lines.map((l) => `${l.bandFrom}–${l.bandTo ?? "∞"}: ${l.rate}`).join(", ")}
                  </TableCell>
                  <TableCell className="text-right">
                    <ConfigureDialog
                      customers={customers}
                      config={config}
                      trigger={
                        <Button size="sm" variant="secondary">
                          Edit
                        </Button>
                      }
                    />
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
