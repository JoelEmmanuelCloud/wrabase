"use client";

import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { EnvelopeSimple, Pencil, Plus } from "@phosphor-icons/react/dist/ssr";
import { apiFetch, ApiError } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PageHeader } from "../ui";
import { QueryBoundary } from "../query-boundary";
import { useIsAdmin } from "../admin-context";

interface TenantCustomer {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  isCarrier: boolean;
  truckRegistration: string | null;
}

const customerSchema = z.object({
  name: z.string().min(1).max(200),
  email: z.string().email().optional().or(z.literal("")),
  phone: z.string().optional(),
  isCarrier: z.boolean(),
  truckRegistration: z.string().optional(),
});
type CustomerFormValues = z.infer<typeof customerSchema>;

function CustomerFormDialog({ customer, onDone }: { customer?: TenantCustomer; onDone: () => void }) {
  const [open, setOpen] = useState(false);
  const queryClient = useQueryClient();
  const {
    register,
    control,
    handleSubmit,
    reset,
    watch,
    formState: { errors, isSubmitting },
    setError,
  } = useForm<CustomerFormValues>({
    resolver: zodResolver(customerSchema),
    defaultValues: {
      name: customer?.name ?? "",
      email: customer?.email ?? "",
      phone: customer?.phone ?? "",
      isCarrier: customer?.isCarrier ?? false,
      truckRegistration: customer?.truckRegistration ?? "",
    },
  });
  const isCarrier = watch("isCarrier");

  const onSubmit = async (values: CustomerFormValues) => {
    try {
      const payload = { ...values, email: values.email || undefined };
      if (customer) {
        await apiFetch(`/tenant-customers/${customer.id}`, { method: "PATCH", body: JSON.stringify(payload) });
      } else {
        await apiFetch("/tenant-customers", { method: "POST", body: JSON.stringify(payload) });
      }
      await queryClient.invalidateQueries({ queryKey: ["tenant-customers"] });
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
        {customer ? (
          <Button variant="ghost" size="icon" aria-label="Edit customer">
            <Pencil size={16} aria-hidden />
          </Button>
        ) : (
          <Button>
            <Plus size={16} aria-hidden />
            New customer
          </Button>
        )}
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{customer ? "Edit customer" : "New customer"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="name">Name</Label>
            <Input id="name" {...register("name")} />
            {errors.name ? <p className="text-xs text-red-500">{errors.name.message}</p> : null}
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="email">Email</Label>
              <Input id="email" type="email" {...register("email")} />
              {errors.email ? <p className="text-xs text-red-500">{errors.email.message}</p> : null}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="phone">Phone</Label>
              <Input id="phone" {...register("phone")} />
            </div>
          </div>
          <div className="flex items-center justify-between rounded-lg border border-[var(--color-border)] px-3 py-2.5">
            <Label htmlFor="isCarrier">Also a carrier</Label>
            <Controller
              control={control}
              name="isCarrier"
              render={({ field }) => <Switch id="isCarrier" checked={field.value} onCheckedChange={field.onChange} />}
            />
          </div>
          {isCarrier ? (
            <div className="space-y-1.5">
              <Label htmlFor="truckRegistration">Truck registration</Label>
              <Input id="truckRegistration" {...register("truckRegistration")} />
            </div>
          ) : null}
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

interface PortalUsersResponse {
  users: { id: string; email: string; createdAt: string }[];
  pendingInvites: { id: string; email: string; expiresAt: string }[];
}

const inviteSchema = z.object({ email: z.string().email() });
type InviteFormValues = z.infer<typeof inviteSchema>;

function PortalAccessDialog({ customer }: { customer: TenantCustomer }) {
  const [open, setOpen] = useState(false);
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey: ["portal-users", customer.id],
    queryFn: () => apiFetch<PortalUsersResponse>(`/tenant-customers/${customer.id}/portal-users`),
    enabled: open,
  });
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
    setError,
  } = useForm<InviteFormValues>({ resolver: zodResolver(inviteSchema) });

  const onSubmit = async (values: InviteFormValues) => {
    try {
      await apiFetch(`/tenant-customers/${customer.id}/portal-users`, { method: "POST", body: JSON.stringify(values) });
      await queryClient.invalidateQueries({ queryKey: ["portal-users", customer.id] });
      reset();
    } catch (error) {
      setError("root", { message: error instanceof ApiError ? error.message : "Something went wrong" });
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="icon" aria-label="Portal access">
          <EnvelopeSimple size={16} aria-hidden />
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Portal access — {customer.name}</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="mb-6 flex items-start gap-2">
          <div className="flex-1">
            <Input placeholder="email@customer.com" {...register("email")} />
            {errors.email ? <p className="mt-1 text-xs text-red-500">{errors.email.message}</p> : null}
          </div>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? "Sending…" : "Invite"}
          </Button>
        </form>
        {errors.root ? <p className="mb-4 text-xs text-red-500">{errors.root.message}</p> : null}

        <QueryBoundary query={query}>
          {(data) => (
            <div className="space-y-4">
              <div>
                <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-[var(--color-fg-muted)]">Active users</p>
                {data.users.length === 0 ? (
                  <p className="text-sm text-[var(--color-fg-muted)]">No portal users yet.</p>
                ) : (
                  <ul className="space-y-1">
                    {data.users.map((u) => (
                      <li key={u.id} className="flex items-center justify-between text-sm">
                        <span className="text-[var(--color-fg)]">{u.email}</span>
                        <Badge tone="success">active</Badge>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              <div>
                <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-[var(--color-fg-muted)]">Pending invites</p>
                {data.pendingInvites.length === 0 ? (
                  <p className="text-sm text-[var(--color-fg-muted)]">No pending invites.</p>
                ) : (
                  <ul className="space-y-1">
                    {data.pendingInvites.map((invite) => (
                      <li key={invite.id} className="flex items-center justify-between text-sm">
                        <span className="text-[var(--color-fg)]">{invite.email}</span>
                        <Badge tone="warning">pending</Badge>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          )}
        </QueryBoundary>
      </DialogContent>
    </Dialog>
  );
}

export default function CustomersPage() {
  const isAdmin = useIsAdmin();
  const query = useQuery({ queryKey: ["tenant-customers"], queryFn: () => apiFetch<TenantCustomer[]>("/tenant-customers") });

  return (
    <div>
      <PageHeader title="Customers" description="Your tenant's clients and carriers, plus their portal access." action={<CustomerFormDialog onDone={() => {}} />} />
      <QueryBoundary query={query} empty={(data) => data.length === 0}>
        {(customers) => (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Contact</TableHead>
                <TableHead>Type</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {customers.map((customer) => (
                <TableRow key={customer.id}>
                  <TableCell className="font-medium text-[var(--color-fg)]">{customer.name}</TableCell>
                  <TableCell className="text-[var(--color-fg-muted)]">{customer.email ?? customer.phone ?? "—"}</TableCell>
                  <TableCell>
                    {customer.isCarrier ? <Badge tone="info">Carrier</Badge> : <Badge tone="neutral">Customer</Badge>}
                  </TableCell>
                  <TableCell className="flex items-center justify-end gap-1">
                    <PortalAccessDialog customer={customer} />
                    {isAdmin ? <CustomerFormDialog customer={customer} onDone={() => {}} /> : null}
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
