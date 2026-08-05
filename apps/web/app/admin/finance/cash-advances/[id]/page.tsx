"use client";

import { useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { ArrowLeft, Plus, Trash } from "@phosphor-icons/react/dist/ssr";
import { apiFetch, ApiError } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PageHeader } from "../../../ui";
import { QueryBoundary } from "../../../query-boundary";
import { CaseSelect } from "../../case-select";

interface SoeRetirement {
  id: string;
  lineDescription: string;
  amountRequested: string;
  amountUsed: string;
}

interface CashAdvance {
  id: string;
  caseFileId: string;
  amount: string;
  retired: boolean;
  soeRetirements: SoeRetirement[];
}

const retireSchema = z.object({
  soeCaseFileId: z.string().uuid({ message: "Choose a case" }),
  lines: z
    .array(
      z.object({
        lineDescription: z.string().min(1).max(500),
        amountRequested: z.number().min(0),
        amountUsed: z.number().min(0),
      }),
    )
    .min(1, "Add at least one line"),
});
type RetireValues = z.infer<typeof retireSchema>;

function RetireDialog({ advance }: { advance: CashAdvance }) {
  const [open, setOpen] = useState(false);
  const queryClient = useQueryClient();
  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
    setError,
  } = useForm<RetireValues>({
    resolver: zodResolver(retireSchema),
    defaultValues: { lines: [{ lineDescription: "", amountRequested: 0, amountUsed: 0 }] },
  });
  const { fields, append, remove } = useFieldArray({ control, name: "lines" });

  const onSubmit = async (values: RetireValues) => {
    try {
      await apiFetch(`/cash-advances/${advance.id}/retire`, { method: "POST", body: JSON.stringify(values) });
      await queryClient.invalidateQueries({ queryKey: ["cash-advance", advance.id] });
      await queryClient.invalidateQueries({ queryKey: ["cash-advances"] });
      setOpen(false);
      reset();
    } catch (error) {
      setError("root", { message: error instanceof ApiError ? error.message : "Something went wrong" });
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>Retire</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Retire cash advance</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-1.5">
            <Label>SOE case</Label>
            <CaseSelect control={control} name="soeCaseFileId" memoType="soe" />
            {errors.soeCaseFileId ? <p className="text-xs text-red-500">{errors.soeCaseFileId.message}</p> : null}
          </div>
          <div className="space-y-2">
            <Label>Lines</Label>
            {fields.map((field, index) => (
              <div key={field.id} className="flex items-end gap-2 rounded-lg border border-[var(--color-border)] p-2">
                <div className="flex-1 space-y-1">
                  <Label className="text-xs">Description</Label>
                  <Input {...register(`lines.${index}.lineDescription` as const)} />
                </div>
                <div className="w-28 space-y-1">
                  <Label className="text-xs">Requested</Label>
                  <Input type="number" step="0.01" {...register(`lines.${index}.amountRequested` as const, { valueAsNumber: true })} />
                </div>
                <div className="w-28 space-y-1">
                  <Label className="text-xs">Used</Label>
                  <Input type="number" step="0.01" {...register(`lines.${index}.amountUsed` as const, { valueAsNumber: true })} />
                </div>
                <Button type="button" variant="ghost" size="icon" onClick={() => remove(index)} aria-label="Remove line">
                  <Trash size={14} aria-hidden />
                </Button>
              </div>
            ))}
            {errors.lines?.message ? <p className="text-xs text-red-500">{errors.lines.message}</p> : null}
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => append({ lineDescription: "", amountRequested: 0, amountUsed: 0 })}
            >
              <Plus size={12} aria-hidden />
              Add line
            </Button>
          </div>
          {errors.root ? <p className="text-xs text-red-500">{errors.root.message}</p> : null}
          <DialogFooter>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? "Retiring…" : "Retire"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export default function CashAdvanceDetailPage() {
  const params = useParams<{ id: string }>();
  const query = useQuery({
    queryKey: ["cash-advance", params.id],
    queryFn: () => apiFetch<CashAdvance>(`/cash-advances/${params.id}`),
  });

  return (
    <div>
      <Link href="/admin/finance/cash-advances" className="mb-6 inline-flex items-center gap-2 text-sm text-[var(--color-fg-muted)] hover:text-[var(--color-fg)]">
        <ArrowLeft size={16} aria-hidden />
        Back to cash advances
      </Link>

      <QueryBoundary query={query}>
        {(advance) => (
          <>
            <PageHeader
              title={`Advance ${advance.amount}`}
              description={advance.retired ? "Retired" : "Open"}
              action={!advance.retired ? <RetireDialog advance={advance} /> : undefined}
            />

            <div className="mb-6 flex items-center gap-3">
              <Badge tone={advance.retired ? "success" : "warning"}>{advance.retired ? "retired" : "open"}</Badge>
            </div>

            <h2 className="mb-3 text-sm font-semibold text-[var(--color-fg)]">SOE retirement lines</h2>
            {advance.soeRetirements.length === 0 ? (
              <p className="text-sm text-[var(--color-fg-muted)]">No retirement lines yet.</p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Description</TableHead>
                    <TableHead>Requested</TableHead>
                    <TableHead>Used</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {advance.soeRetirements.map((line) => (
                    <TableRow key={line.id}>
                      <TableCell className="text-[var(--color-fg)]">{line.lineDescription}</TableCell>
                      <TableCell className="text-[var(--color-fg-muted)]">{line.amountRequested}</TableCell>
                      <TableCell className="text-[var(--color-fg-muted)]">{line.amountUsed}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </>
        )}
      </QueryBoundary>
    </div>
  );
}
