"use client";

import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Plus } from "@phosphor-icons/react/dist/ssr";
import { apiFetch, ApiError } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PageHeader } from "../../ui";
import { QueryBoundary } from "../../query-boundary";

const LEVELS = ["product", "category", "location"] as const;

interface NegativeStockPolicy {
  id: string;
  level: (typeof LEVELS)[number];
  refId: string;
  disallowNegative: boolean;
}

const QUERY_KEY = ["negative-stock-policies"];

const createSchema = z.object({
  level: z.enum(LEVELS),
  refId: z.string().min(1).max(200),
  disallowNegative: z.boolean(),
});
type CreateValues = z.infer<typeof createSchema>;

function CreateDialog() {
  const [open, setOpen] = useState(false);
  const queryClient = useQueryClient();
  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
    setError,
  } = useForm<CreateValues>({ resolver: zodResolver(createSchema), defaultValues: { level: "product", disallowNegative: false } });

  const onSubmit = async (values: CreateValues) => {
    try {
      await apiFetch("/negative-stock-policies", { method: "POST", body: JSON.stringify(values) });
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
          New policy
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>New negative stock policy</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-1.5">
            <Label>Level</Label>
            <Controller
              control={control}
              name="level"
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {LEVELS.map((l) => (
                      <SelectItem key={l} value={l}>
                        {l}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="refId">Reference (product ID, category, or location ID)</Label>
            <Input id="refId" {...register("refId")} />
            {errors.refId ? <p className="text-xs text-red-500">{errors.refId.message}</p> : null}
          </div>
          <div className="flex items-center justify-between rounded-lg border border-[var(--color-border)] px-3 py-2.5">
            <Label htmlFor="disallowNegative">Disallow negative stock</Label>
            <Controller
              control={control}
              name="disallowNegative"
              render={({ field }) => <Switch id="disallowNegative" checked={field.value} onCheckedChange={field.onChange} />}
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

function DisallowToggle({ policy }: { policy: NegativeStockPolicy }) {
  const queryClient = useQueryClient();
  const [pending, setPending] = useState(false);

  const onChange = async (checked: boolean) => {
    setPending(true);
    try {
      await apiFetch(`/negative-stock-policies/${policy.id}`, { method: "PATCH", body: JSON.stringify({ disallowNegative: checked }) });
      await queryClient.invalidateQueries({ queryKey: QUERY_KEY });
    } finally {
      setPending(false);
    }
  };

  return <Switch checked={policy.disallowNegative} onCheckedChange={onChange} disabled={pending} />;
}

export default function NegativeStockPoliciesPage() {
  const query = useQuery({ queryKey: QUERY_KEY, queryFn: () => apiFetch<NegativeStockPolicy[]>("/negative-stock-policies") });

  return (
    <div>
      <PageHeader
        title="Negative stock policies"
        description="Control whether stock is allowed to go negative, per product, category, or location."
        action={<CreateDialog />}
      />
      <QueryBoundary query={query} empty={(data) => data.length === 0}>
        {(policies) => (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Level</TableHead>
                <TableHead>Reference</TableHead>
                <TableHead>Disallow negative</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {policies.map((policy) => (
                <TableRow key={policy.id}>
                  <TableCell className="font-medium text-[var(--color-fg)]">{policy.level}</TableCell>
                  <TableCell className="text-[var(--color-fg-muted)]">{policy.refId}</TableCell>
                  <TableCell>
                    <DisallowToggle policy={policy} />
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
