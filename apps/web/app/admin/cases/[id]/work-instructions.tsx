"use client";

import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Plus, Trash } from "@phosphor-icons/react/dist/ssr";
import { apiFetch, ApiError } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import type { CaseDetail } from "./types";

function useInvalidateCase(caseId: string) {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: ["case", caseId] });
}

const instructionSchema = z.object({ description: z.string().min(1).max(20000), workOrderCode: z.string().optional() });
type InstructionValues = z.infer<typeof instructionSchema>;

function NewWorkInstructionDialog({ caseId }: { caseId: string }) {
  const [open, setOpen] = useState(false);
  const invalidate = useInvalidateCase(caseId);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
    setError,
  } = useForm<InstructionValues>({ resolver: zodResolver(instructionSchema) });

  const onSubmit = async (values: InstructionValues) => {
    try {
      await apiFetch(`/cases/${caseId}/work-instructions`, { method: "POST", body: JSON.stringify(values) });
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
        <Button size="sm" variant="secondary">
          <Plus size={14} aria-hidden />
          New work instruction
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>New work instruction</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="description">Description</Label>
            <Input id="description" {...register("description")} />
            {errors.description ? <p className="text-xs text-red-500">{errors.description.message}</p> : null}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="workOrderCode">Work order code (optional)</Label>
            <Input id="workOrderCode" {...register("workOrderCode")} />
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

const lineSchema = z.object({
  item: z.string().min(1).max(300),
  workPrice: z.number().min(0),
  referenceAgreement: z.string().optional(),
  poOrQuoteNumber: z.string().optional(),
});
type LineValues = z.infer<typeof lineSchema>;

function AddLineDialog({ caseId, workInstructionId }: { caseId: string; workInstructionId: string }) {
  const [open, setOpen] = useState(false);
  const invalidate = useInvalidateCase(caseId);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
    setError,
  } = useForm<LineValues>({ resolver: zodResolver(lineSchema) });

  const onSubmit = async (values: LineValues) => {
    try {
      await apiFetch(`/work-instructions/${workInstructionId}/lines`, { method: "POST", body: JSON.stringify(values) });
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
        <Button size="sm" variant="secondary">
          <Plus size={12} aria-hidden />
          Add line
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add line</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="item">Item</Label>
              <Input id="item" {...register("item")} />
              {errors.item ? <p className="text-xs text-red-500">{errors.item.message}</p> : null}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="workPrice">Work price</Label>
              <Input id="workPrice" type="number" step="0.01" min="0" {...register("workPrice", { valueAsNumber: true })} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="referenceAgreement">Reference agreement (optional)</Label>
              <Input id="referenceAgreement" {...register("referenceAgreement")} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="poOrQuoteNumber">PO/quote number (optional)</Label>
              <Input id="poOrQuoteNumber" {...register("poOrQuoteNumber")} />
            </div>
          </div>
          {errors.root ? <p className="text-xs text-red-500">{errors.root.message}</p> : null}
          <DialogFooter>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? "Adding…" : "Add"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function DeleteLineButton({ caseId, workInstructionId, lineId }: { caseId: string; workInstructionId: string; lineId: string }) {
  const invalidate = useInvalidateCase(caseId);
  const [pending, setPending] = useState(false);

  const onClick = async () => {
    setPending(true);
    try {
      await apiFetch(`/work-instructions/${workInstructionId}/lines/${lineId}`, { method: "DELETE" });
      await invalidate();
    } finally {
      setPending(false);
    }
  };

  return (
    <Button variant="ghost" size="icon" disabled={pending} onClick={onClick} aria-label="Delete line">
      <Trash size={14} aria-hidden />
    </Button>
  );
}

export function WorkInstructionsCard({ caseId, workInstructions }: { caseId: string; workInstructions: CaseDetail["workInstructions"] }) {
  return (
    <Card>
      <CardContent>
        <div className="mb-3 flex items-center justify-between">
          <p className="text-sm font-medium text-[var(--color-fg-muted)]">Work instructions</p>
          <NewWorkInstructionDialog caseId={caseId} />
        </div>
        {workInstructions.length === 0 ? (
          <p className="text-sm text-[var(--color-fg-muted)]">No work instructions yet.</p>
        ) : (
          workInstructions.map((wi) => (
            <div key={wi.id} className="mb-4 last:mb-0">
              <div className="flex items-center justify-between text-sm">
                <span className="font-medium text-[var(--color-fg)]">{wi.description}</span>
                <span className="text-[var(--color-fg-muted)]">{wi.workOrderCode ?? "—"}</span>
              </div>
              <ul className="mt-2 divide-y divide-[var(--color-border)]">
                {wi.lines.map((line) => (
                  <li key={line.id} className="flex items-center justify-between py-1.5 text-sm">
                    <span className="text-[var(--color-fg-muted)]">{line.item}</span>
                    <span className="flex items-center gap-2">
                      <span className="text-[var(--color-fg)]">{line.workPrice}</span>
                      <DeleteLineButton caseId={caseId} workInstructionId={wi.id} lineId={line.id} />
                    </span>
                  </li>
                ))}
              </ul>
              <div className="mt-2 flex items-center justify-between">
                <span className="text-xs font-medium text-[var(--color-fg-muted)]">Total: {wi.totalWorkPrice}</span>
                <AddLineDialog caseId={caseId} workInstructionId={wi.id} />
              </div>
            </div>
          ))
        )}
      </CardContent>
    </Card>
  );
}
