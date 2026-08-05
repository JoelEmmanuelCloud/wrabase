"use client";

import { useState } from "react";
import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Plus } from "@phosphor-icons/react/dist/ssr";
import { apiFetch, ApiError } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PageHeader } from "../../ui";
import { QueryBoundary } from "../../query-boundary";
import { CaseSelect } from "../case-select";

interface CashAdvance {
  id: string;
  caseFileId: string;
  amount: string;
  retired: boolean;
}

interface CaseOption {
  id: string;
  code: string;
}

const QUERY_KEY = ["cash-advances"];

const createSchema = z.object({
  caseFileId: z.string().uuid({ message: "Choose a case" }),
  amount: z.number().min(0),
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
  } = useForm<CreateValues>({ resolver: zodResolver(createSchema) });

  const onSubmit = async (values: CreateValues) => {
    try {
      await apiFetch("/cash-advances", { method: "POST", body: JSON.stringify(values) });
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
          New cash advance
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>New cash advance</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-1.5">
            <Label>Case</Label>
            <CaseSelect control={control} name="caseFileId" memoType="cash_advance" />
            {errors.caseFileId ? <p className="text-xs text-red-500">{errors.caseFileId.message}</p> : null}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="amount">Amount</Label>
            <Input id="amount" type="number" step="0.01" {...register("amount", { valueAsNumber: true })} />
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

export default function CashAdvancesPage() {
  const query = useQuery({ queryKey: QUERY_KEY, queryFn: () => apiFetch<CashAdvance[]>("/cash-advances") });
  const casesQuery = useQuery({
    queryKey: ["cases", { memoType: "cash_advance" }],
    queryFn: () => apiFetch<CaseOption[]>("/cases?memoType=cash_advance"),
  });
  const codeById = new Map((casesQuery.data ?? []).map((c) => [c.id, c.code]));

  return (
    <div>
      <PageHeader title="Cash advances" description="Advances issued against closed cash-advance cases." action={<CreateDialog />} />
      <QueryBoundary query={query} empty={(data) => data.length === 0}>
        {(advances) => (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Case</TableHead>
                <TableHead>Amount</TableHead>
                <TableHead>Status</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {advances.map((advance) => (
                <TableRow key={advance.id}>
                  <TableCell className="font-medium text-[var(--color-fg)]">{codeById.get(advance.caseFileId) ?? advance.caseFileId.slice(0, 8)}</TableCell>
                  <TableCell className="text-[var(--color-fg-muted)]">{advance.amount}</TableCell>
                  <TableCell>
                    <Badge tone={advance.retired ? "success" : "warning"}>{advance.retired ? "retired" : "open"}</Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <Link href={`/admin/finance/cash-advances/${advance.id}`} className="text-sm font-medium text-[var(--color-fg)] hover:underline">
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
