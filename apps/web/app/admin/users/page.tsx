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
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PageHeader } from "../ui";
import { QueryBoundary } from "../query-boundary";
import { useIsAdmin } from "../admin-context";

interface StaffUser {
  id: string;
  name: string;
  email: string;
  role: "admin" | "manager" | "ops" | "driver";
  branchId: string | null;
  departmentId: string | null;
  isDeliveryPerson: boolean;
  isAvailable: boolean;
}

interface OptionEntity {
  id: string;
  name: string;
}

const ROLES = ["admin", "manager", "ops", "driver"] as const;

const createUserSchema = z.object({
  authUserId: z.string().min(1),
  email: z.string().email(),
  name: z.string().min(1).max(200),
  role: z.enum(ROLES),
  branchId: z.string().optional(),
  departmentId: z.string().optional(),
  isDeliveryPerson: z.boolean(),
});
const updateUserSchema = createUserSchema.omit({ authUserId: true, email: true });
type CreateUserValues = z.infer<typeof createUserSchema>;
type UpdateUserValues = z.infer<typeof updateUserSchema>;

const ROLE_TONE: Record<StaffUser["role"], "danger" | "warning" | "info" | "neutral"> = {
  admin: "danger",
  manager: "warning",
  ops: "info",
  driver: "neutral",
};

function OrgSelects({
  control,
  branches,
  departments,
}: {
  control: ReturnType<typeof useForm<CreateUserValues>>["control"] | ReturnType<typeof useForm<UpdateUserValues>>["control"];
  branches: OptionEntity[];
  departments: OptionEntity[];
}) {
  return (
    <div className="grid grid-cols-2 gap-4">
      <div className="space-y-1.5">
        <Label>Branch</Label>
        <Controller
          control={control as never}
          name="branchId"
          render={({ field }) => (
            <Select value={field.value} onValueChange={field.onChange}>
              <SelectTrigger>
                <SelectValue placeholder="None" />
              </SelectTrigger>
              <SelectContent>
                {branches.map((b) => (
                  <SelectItem key={b.id} value={b.id}>
                    {b.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        />
      </div>
      <div className="space-y-1.5">
        <Label>Department</Label>
        <Controller
          control={control as never}
          name="departmentId"
          render={({ field }) => (
            <Select value={field.value} onValueChange={field.onChange}>
              <SelectTrigger>
                <SelectValue placeholder="None" />
              </SelectTrigger>
              <SelectContent>
                {departments.map((d) => (
                  <SelectItem key={d.id} value={d.id}>
                    {d.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        />
      </div>
    </div>
  );
}

function CreateUserDialog({ branches, departments }: { branches: OptionEntity[]; departments: OptionEntity[] }) {
  const [open, setOpen] = useState(false);
  const queryClient = useQueryClient();
  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
    setError,
  } = useForm<CreateUserValues>({
    resolver: zodResolver(createUserSchema),
    defaultValues: { authUserId: "", email: "", name: "", role: "ops", isDeliveryPerson: false },
  });

  const onSubmit = async (values: CreateUserValues) => {
    try {
      await apiFetch("/users", { method: "POST", body: JSON.stringify(values) });
      await queryClient.invalidateQueries({ queryKey: ["users"] });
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
          Invite staff user
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Invite staff user</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="name">Name</Label>
            <Input id="name" {...register("name")} />
            {errors.name ? <p className="text-xs text-red-500">{errors.name.message}</p> : null}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="email">Email</Label>
            <Input id="email" type="email" {...register("email")} />
            {errors.email ? <p className="text-xs text-red-500">{errors.email.message}</p> : null}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="authUserId">WorkOS user ID</Label>
            <Input id="authUserId" {...register("authUserId")} placeholder="user_..." />
            <p className="text-xs text-[var(--color-fg-muted)]">
              The WorkOS identity for this person — find it in your WorkOS dashboard after they accept an org invite.
            </p>
            {errors.authUserId ? <p className="text-xs text-red-500">{errors.authUserId.message}</p> : null}
          </div>
          <div className="space-y-1.5">
            <Label>Role</Label>
            <Controller
              control={control}
              name="role"
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {ROLES.map((role) => (
                      <SelectItem key={role} value={role}>
                        {role}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
          </div>
          <OrgSelects control={control} branches={branches} departments={departments} />
          <div className="flex items-center justify-between rounded-lg border border-[var(--color-border)] px-3 py-2.5">
            <Label htmlFor="isDeliveryPerson">Delivery driver</Label>
            <Controller
              control={control}
              name="isDeliveryPerson"
              render={({ field }) => <Switch id="isDeliveryPerson" checked={field.value} onCheckedChange={field.onChange} />}
            />
          </div>
          {errors.root ? <p className="text-xs text-red-500">{errors.root.message}</p> : null}
          <DialogFooter>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? "Saving…" : "Invite"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function EditUserDialog({ user, branches, departments }: { user: StaffUser; branches: OptionEntity[]; departments: OptionEntity[] }) {
  const [open, setOpen] = useState(false);
  const queryClient = useQueryClient();
  const {
    control,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
    setError,
  } = useForm<UpdateUserValues>({
    resolver: zodResolver(updateUserSchema),
    defaultValues: {
      name: user.name,
      role: user.role,
      branchId: user.branchId ?? undefined,
      departmentId: user.departmentId ?? undefined,
      isDeliveryPerson: user.isDeliveryPerson,
    },
  });

  const onSubmit = async (values: UpdateUserValues) => {
    try {
      await apiFetch(`/users/${user.id}`, { method: "PATCH", body: JSON.stringify(values) });
      await queryClient.invalidateQueries({ queryKey: ["users"] });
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
        <Button variant="ghost" size="icon" aria-label="Edit user">
          <Pencil size={16} aria-hidden />
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Edit {user.name}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-1.5">
            <Label>Role</Label>
            <Controller
              control={control}
              name="role"
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {ROLES.map((role) => (
                      <SelectItem key={role} value={role}>
                        {role}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
          </div>
          <OrgSelects control={control} branches={branches} departments={departments} />
          <div className="flex items-center justify-between rounded-lg border border-[var(--color-border)] px-3 py-2.5">
            <Label htmlFor="isDeliveryPerson-edit">Delivery driver</Label>
            <Controller
              control={control}
              name="isDeliveryPerson"
              render={({ field }) => <Switch id="isDeliveryPerson-edit" checked={field.value} onCheckedChange={field.onChange} />}
            />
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

export default function UsersPage() {
  const isAdmin = useIsAdmin();
  const usersQuery = useQuery({ queryKey: ["users"], queryFn: () => apiFetch<StaffUser[]>("/users") });
  const branchesQuery = useQuery({ queryKey: ["branches"], queryFn: () => apiFetch<OptionEntity[]>("/branches") });
  const departmentsQuery = useQuery({ queryKey: ["departments"], queryFn: () => apiFetch<OptionEntity[]>("/departments") });
  const branches = branchesQuery.data ?? [];
  const departments = departmentsQuery.data ?? [];
  const branchNameById = new Map(branches.map((b) => [b.id, b.name]));
  const departmentNameById = new Map(departments.map((d) => [d.id, d.name]));

  return (
    <div>
      <PageHeader
        title="Users"
        description="Staff accounts and their org placement."
        action={isAdmin ? <CreateUserDialog branches={branches} departments={departments} /> : undefined}
      />
      <QueryBoundary query={usersQuery} empty={(data) => data.length === 0}>
        {(users) => (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Role</TableHead>
                <TableHead>Branch</TableHead>
                <TableHead>Department</TableHead>
                {isAdmin ? <TableHead /> : null}
              </TableRow>
            </TableHeader>
            <TableBody>
              {users.map((user) => (
                <TableRow key={user.id}>
                  <TableCell className="font-medium text-[var(--color-fg)]">{user.name}</TableCell>
                  <TableCell className="text-[var(--color-fg-muted)]">{user.email}</TableCell>
                  <TableCell>
                    <Badge tone={ROLE_TONE[user.role]}>{user.role}</Badge>
                  </TableCell>
                  <TableCell className="text-[var(--color-fg-muted)]">
                    {user.branchId ? branchNameById.get(user.branchId) ?? "—" : "—"}
                  </TableCell>
                  <TableCell className="text-[var(--color-fg-muted)]">
                    {user.departmentId ? departmentNameById.get(user.departmentId) ?? "—" : "—"}
                  </TableCell>
                  {isAdmin ? (
                    <TableCell className="text-right">
                      <EditUserDialog user={user} branches={branches} departments={departments} />
                    </TableCell>
                  ) : null}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </QueryBoundary>
    </div>
  );
}
