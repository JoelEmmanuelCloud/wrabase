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
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PageHeader } from "../ui";
import { QueryBoundary } from "../query-boundary";

interface Department {
  id: string;
  name: string;
  managerUserId: string | null;
  prefixCode: string | null;
  suffixCode: string | null;
}

interface UserOption {
  id: string;
  name: string;
}

const departmentSchema = z.object({
  name: z.string().min(1).max(200),
  managerUserId: z.string().optional(),
  prefixCode: z.string().max(10).optional(),
  suffixCode: z.string().max(10).optional(),
});
type DepartmentFormValues = z.infer<typeof departmentSchema>;

function DepartmentFormDialog({ department, users, onDone }: { department?: Department; users: UserOption[]; onDone: () => void }) {
  const [open, setOpen] = useState(false);
  const queryClient = useQueryClient();
  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
    setError,
  } = useForm<DepartmentFormValues>({
    resolver: zodResolver(departmentSchema),
    defaultValues: {
      name: department?.name ?? "",
      managerUserId: department?.managerUserId ?? undefined,
      prefixCode: department?.prefixCode ?? "",
      suffixCode: department?.suffixCode ?? "",
    },
  });

  const onSubmit = async (values: DepartmentFormValues) => {
    try {
      if (department) {
        await apiFetch(`/departments/${department.id}`, { method: "PATCH", body: JSON.stringify(values) });
      } else {
        await apiFetch("/departments", { method: "POST", body: JSON.stringify(values) });
      }
      await queryClient.invalidateQueries({ queryKey: ["departments"] });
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
        {department ? (
          <Button variant="ghost" size="icon" aria-label="Edit department">
            <Pencil size={16} aria-hidden />
          </Button>
        ) : (
          <Button>
            <Plus size={16} aria-hidden />
            New department
          </Button>
        )}
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{department ? "Edit department" : "New department"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="name">Name</Label>
            <Input id="name" {...register("name")} />
            {errors.name ? <p className="text-xs text-red-500">{errors.name.message}</p> : null}
          </div>
          <div className="space-y-1.5">
            <Label>Manager</Label>
            <Controller
              control={control}
              name="managerUserId"
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger>
                    <SelectValue placeholder="No manager assigned" />
                  </SelectTrigger>
                  <SelectContent>
                    {users.map((user) => (
                      <SelectItem key={user.id} value={user.id}>
                        {user.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="prefixCode">Prefix code</Label>
              <Input id="prefixCode" {...register("prefixCode")} placeholder="e.g. TRN" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="suffixCode">Suffix code</Label>
              <Input id="suffixCode" {...register("suffixCode")} />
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

export default function DepartmentsPage() {
  const query = useQuery({ queryKey: ["departments"], queryFn: () => apiFetch<Department[]>("/departments") });
  const usersQuery = useQuery({ queryKey: ["users"], queryFn: () => apiFetch<UserOption[]>("/users") });
  const users = usersQuery.data ?? [];
  const userNameById = new Map(users.map((u) => [u.id, u.name]));

  return (
    <div>
      <PageHeader
        title="Departments"
        description="Org structure used for approver resolution and case numbering."
        action={<DepartmentFormDialog users={users} onDone={() => {}} />}
      />
      <QueryBoundary query={query} empty={(data) => data.length === 0}>
        {(departments) => (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Manager</TableHead>
                <TableHead>Prefix</TableHead>
                <TableHead>Suffix</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {departments.map((department) => (
                <TableRow key={department.id}>
                  <TableCell className="font-medium text-[var(--color-fg)]">{department.name}</TableCell>
                  <TableCell className="text-[var(--color-fg-muted)]">
                    {department.managerUserId ? userNameById.get(department.managerUserId) ?? "—" : "—"}
                  </TableCell>
                  <TableCell className="text-[var(--color-fg-muted)]">{department.prefixCode ?? "—"}</TableCell>
                  <TableCell className="text-[var(--color-fg-muted)]">{department.suffixCode ?? "—"}</TableCell>
                  <TableCell className="text-right">
                    <DepartmentFormDialog department={department} users={users} onDone={() => {}} />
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
