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
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PageHeader } from "../../ui";
import { QueryBoundary } from "../../query-boundary";
import { CaseSelect } from "../case-select";

interface StaffLoan {
  id: string;
  caseFileId: string;
  loanType: string;
  amount: string;
  numPeriods: number;
  periodLength: string;
  startDate: string;
}

interface CaseOption {
  id: string;
  code: string;
}

const QUERY_KEY = ["staff-loans"];

const createSchema = z.object({
  caseFileId: z.string().uuid({ message: "Choose a case" }),
  loanType: z.string().min(1).max(100),
  amount: z.number().min(0),
  numPeriods: z.number().int().min(1),
  periodLength: z.string().min(1).max(100),
  periodLengthMonths: z.number().int().min(1).optional(),
  startDate: z.string().min(1),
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
  } = useForm<CreateValues>({ resolver: zodResolver(createSchema), defaultValues: { periodLength: "monthly" } });

  const onSubmit = async (values: CreateValues) => {
    try {
      await apiFetch("/staff-loans", { method: "POST", body: JSON.stringify(values) });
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
          New staff loan
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>New staff loan</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-1.5">
            <Label>Case</Label>
            <CaseSelect control={control} name="caseFileId" memoType="staff_loan" />
            {errors.caseFileId ? <p className="text-xs text-red-500">{errors.caseFileId.message}</p> : null}
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="loanType">Loan type</Label>
              <Input id="loanType" {...register("loanType")} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="amount">Amount</Label>
              <Input id="amount" type="number" step="0.01" {...register("amount", { valueAsNumber: true })} />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="numPeriods">No. of periods</Label>
              <Input id="numPeriods" type="number" min="1" {...register("numPeriods", { valueAsNumber: true })} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="periodLength">Period length</Label>
              <Input id="periodLength" {...register("periodLength")} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="periodLengthMonths">Months per period</Label>
              <Input id="periodLengthMonths" type="number" min="1" {...register("periodLengthMonths", { valueAsNumber: true })} />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="startDate">Start date</Label>
            <Input id="startDate" type="date" {...register("startDate")} />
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

export default function StaffLoansPage() {
  const query = useQuery({ queryKey: QUERY_KEY, queryFn: () => apiFetch<StaffLoan[]>("/staff-loans") });
  const casesQuery = useQuery({
    queryKey: ["cases", { memoType: "staff_loan" }],
    queryFn: () => apiFetch<CaseOption[]>("/cases?memoType=staff_loan"),
  });
  const codeById = new Map((casesQuery.data ?? []).map((c) => [c.id, c.code]));

  return (
    <div>
      <PageHeader title="Staff loans" description="Amortized staff loans posted from closed cases." action={<CreateDialog />} />
      <QueryBoundary query={query} empty={(data) => data.length === 0}>
        {(loans) => (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Case</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Amount</TableHead>
                <TableHead>Periods</TableHead>
                <TableHead>Start date</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {loans.map((loan) => (
                <TableRow key={loan.id}>
                  <TableCell className="font-medium text-[var(--color-fg)]">{codeById.get(loan.caseFileId) ?? loan.caseFileId.slice(0, 8)}</TableCell>
                  <TableCell className="text-[var(--color-fg-muted)]">{loan.loanType}</TableCell>
                  <TableCell className="text-[var(--color-fg-muted)]">{loan.amount}</TableCell>
                  <TableCell className="text-[var(--color-fg-muted)]">
                    {loan.numPeriods} × {loan.periodLength}
                  </TableCell>
                  <TableCell className="text-[var(--color-fg-muted)]">{new Date(loan.startDate).toLocaleDateString()}</TableCell>
                  <TableCell className="text-right">
                    <Link href={`/admin/finance/staff-loans/${loan.id}`} className="text-sm font-medium text-[var(--color-fg)] hover:underline">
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
