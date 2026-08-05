"use client";

import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Pencil, Plus } from "@phosphor-icons/react/dist/ssr";
import { apiFetch, ApiError } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PageHeader } from "../ui";
import { QueryBoundary } from "../query-boundary";

interface Branch {
  id: string;
  name: string;
  code: string;
  address: string | null;
}

const branchSchema = z.object({
  name: z.string().min(1).max(200),
  code: z.string().min(1).max(40),
  address: z.string().optional(),
});
type BranchFormValues = z.infer<typeof branchSchema>;

function BranchFormDialog({ branch, onDone }: { branch?: Branch; onDone: () => void }) {
  const [open, setOpen] = useState(false);
  const queryClient = useQueryClient();
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
    setError,
  } = useForm<BranchFormValues>({
    resolver: zodResolver(branchSchema),
    defaultValues: { name: branch?.name ?? "", code: branch?.code ?? "", address: branch?.address ?? "" },
  });

  const onSubmit = async (values: BranchFormValues) => {
    try {
      if (branch) {
        await apiFetch(`/branches/${branch.id}`, { method: "PATCH", body: JSON.stringify(values) });
      } else {
        await apiFetch("/branches", { method: "POST", body: JSON.stringify(values) });
      }
      await queryClient.invalidateQueries({ queryKey: ["branches"] });
      setOpen(false);
      reset();
      onDone();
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
        {branch ? (
          <Button variant="ghost" size="icon" aria-label="Edit branch">
            <Pencil size={16} aria-hidden />
          </Button>
        ) : (
          <Button>
            <Plus size={16} aria-hidden />
            New branch
          </Button>
        )}
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{branch ? "Edit branch" : "New branch"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="name">Name</Label>
            <Input id="name" {...register("name")} />
            {errors.name ? <p className="text-xs text-red-500">{errors.name.message}</p> : null}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="code">Code</Label>
            <Input id="code" {...register("code")} />
            {errors.code ? <p className="text-xs text-red-500">{errors.code.message}</p> : null}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="address">Address</Label>
            <Input id="address" {...register("address")} />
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

export default function BranchesPage() {
  const query = useQuery({ queryKey: ["branches"], queryFn: () => apiFetch<Branch[]>("/branches") });

  return (
    <div>
      <PageHeader title="Branches" description="Physical locations your operations run out of." action={<BranchFormDialog onDone={() => {}} />} />
      <QueryBoundary query={query} empty={(data) => data.length === 0}>
        {(branches) => (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Code</TableHead>
                <TableHead>Address</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {branches.map((branch) => (
                <TableRow key={branch.id}>
                  <TableCell className="font-medium text-[var(--color-fg)]">{branch.name}</TableCell>
                  <TableCell className="text-[var(--color-fg-muted)]">{branch.code}</TableCell>
                  <TableCell className="text-[var(--color-fg-muted)]">{branch.address ?? "—"}</TableCell>
                  <TableCell className="text-right">
                    <BranchFormDialog branch={branch} onDone={() => {}} />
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
