"use client";

import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { apiFetch, ApiError } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { SERVICE_TYPES, EXPENSE_TYPES } from "../constants";

interface UserOption {
  id: string;
  name: string;
}

function useInvalidateAsset(assetId: string) {
  const queryClient = useQueryClient();
  return () => {
    queryClient.invalidateQueries({ queryKey: ["fleet-asset", assetId] });
    queryClient.invalidateQueries({ queryKey: ["fleet-asset-fuel-logs", assetId] });
    queryClient.invalidateQueries({ queryKey: ["fleet-asset-service-logs", assetId] });
    queryClient.invalidateQueries({ queryKey: ["fleet-asset-expense-logs", assetId] });
    queryClient.invalidateQueries({ queryKey: ["fleet-asset-budget", assetId] });
  };
}

const assignDriverSchema = z.object({ driverId: z.string().uuid(), notes: z.string().optional() });

export function AssignDriverDialog({ assetId, drivers }: { assetId: string; drivers: UserOption[] }) {
  const [open, setOpen] = useState(false);
  const invalidate = useInvalidateAsset(assetId);
  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
    setError,
  } = useForm<z.infer<typeof assignDriverSchema>>({ resolver: zodResolver(assignDriverSchema) });

  const onSubmit = async (values: z.infer<typeof assignDriverSchema>) => {
    try {
      await apiFetch(`/fleet-assets/${assetId}/assign-driver`, { method: "POST", body: JSON.stringify(values) });
      invalidate();
      setOpen(false);
      reset();
    } catch (error) {
      setError("root", { message: error instanceof ApiError ? error.message : "Something went wrong" });
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="secondary" size="sm">
          Assign driver
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Assign driver</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-1.5">
            <Label>Driver</Label>
            <Controller
              control={control}
              name="driverId"
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger>
                    <SelectValue placeholder="Choose a driver…" />
                  </SelectTrigger>
                  <SelectContent>
                    {drivers.map((d) => (
                      <SelectItem key={d.id} value={d.id}>
                        {d.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
            {errors.driverId ? <p className="text-xs text-red-500">Choose a driver</p> : null}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="notes">Notes (optional)</Label>
            <Input id="notes" {...register("notes")} />
          </div>
          {errors.root ? <p className="text-xs text-red-500">{errors.root.message}</p> : null}
          <DialogFooter>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? "Assigning…" : "Assign"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

const fuelLogSchema = z.object({
  date: z.string().min(1),
  odometer: z.number().min(0),
  volume: z.number().min(0.0001),
  cost: z.number().min(0).optional(),
  currency: z.string().length(3).optional(),
});

export function LogFuelDialog({ assetId }: { assetId: string }) {
  const [open, setOpen] = useState(false);
  const invalidate = useInvalidateAsset(assetId);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
    setError,
  } = useForm<z.infer<typeof fuelLogSchema>>({ resolver: zodResolver(fuelLogSchema), defaultValues: { currency: "NGN" } });

  const onSubmit = async (values: z.infer<typeof fuelLogSchema>) => {
    try {
      await apiFetch(`/fleet-assets/${assetId}/fuel-logs`, { method: "POST", body: JSON.stringify(values) });
      invalidate();
      setOpen(false);
      reset();
    } catch (error) {
      setError("root", { message: error instanceof ApiError ? error.message : "Something went wrong" });
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm">Log fuel</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Log fuel</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="date">Date</Label>
              <Input id="date" type="date" {...register("date")} />
              {errors.date ? <p className="text-xs text-red-500">Required</p> : null}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="odometer">Odometer</Label>
              <Input id="odometer" type="number" step="0.01" {...register("odometer", { valueAsNumber: true })} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="volume">Volume (L)</Label>
              <Input id="volume" type="number" step="0.01" {...register("volume", { valueAsNumber: true })} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="cost">Cost</Label>
              <Input id="cost" type="number" step="0.01" {...register("cost", { valueAsNumber: true })} />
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

const serviceLogSchema = z.object({
  date: z.string().min(1),
  serviceType: z.enum(SERVICE_TYPES),
  odometer: z.number().min(0),
  cost: z.number().min(0).optional(),
  currency: z.string().length(3).optional(),
  location: z.string().optional(),
});

export function LogServiceDialog({ assetId }: { assetId: string }) {
  const [open, setOpen] = useState(false);
  const invalidate = useInvalidateAsset(assetId);
  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
    setError,
  } = useForm<z.infer<typeof serviceLogSchema>>({
    resolver: zodResolver(serviceLogSchema),
    defaultValues: { serviceType: "planned", currency: "NGN" },
  });

  const onSubmit = async (values: z.infer<typeof serviceLogSchema>) => {
    try {
      await apiFetch(`/fleet-assets/${assetId}/service-logs`, { method: "POST", body: JSON.stringify(values) });
      invalidate();
      setOpen(false);
      reset();
    } catch (error) {
      setError("root", { message: error instanceof ApiError ? error.message : "Something went wrong" });
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm">Log service</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Log service</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="date">Date</Label>
              <Input id="date" type="date" {...register("date")} />
              {errors.date ? <p className="text-xs text-red-500">Required</p> : null}
            </div>
            <div className="space-y-1.5">
              <Label>Type</Label>
              <Controller
                control={control}
                name="serviceType"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {SERVICE_TYPES.map((t) => (
                        <SelectItem key={t} value={t}>
                          {t}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="odometer">Odometer</Label>
              <Input id="odometer" type="number" step="0.01" {...register("odometer", { valueAsNumber: true })} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="cost">Cost</Label>
              <Input id="cost" type="number" step="0.01" {...register("cost", { valueAsNumber: true })} />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="location">Location</Label>
            <Input id="location" {...register("location")} />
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

export function MarkServiceDoneButton({ assetId, logId }: { assetId: string; logId: string }) {
  const invalidate = useInvalidateAsset(assetId);
  const [loading, setLoading] = useState(false);
  const [error, setErrorMsg] = useState<string | null>(null);

  const onClick = async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      await apiFetch(`/fleet-assets/${assetId}/service-logs/${logId}`, {
        method: "PATCH",
        body: JSON.stringify({ state: "done" }),
      });
      invalidate();
    } catch (error) {
      setErrorMsg(error instanceof ApiError ? error.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex items-center gap-2">
      <Button size="sm" variant="secondary" onClick={onClick} disabled={loading}>
        {loading ? "Saving…" : "Mark done"}
      </Button>
      {error ? <span className="text-xs text-red-500">{error}</span> : null}
    </div>
  );
}

const expenseLogSchema = z.object({
  date: z.string().min(1),
  expenseType: z.enum(EXPENSE_TYPES),
  cost: z.number().min(0).optional(),
  currency: z.string().length(3).optional(),
  description: z.string().optional(),
});

export function LogExpenseDialog({ assetId }: { assetId: string }) {
  const [open, setOpen] = useState(false);
  const invalidate = useInvalidateAsset(assetId);
  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
    setError,
  } = useForm<z.infer<typeof expenseLogSchema>>({
    resolver: zodResolver(expenseLogSchema),
    defaultValues: { expenseType: "toll", currency: "NGN" },
  });

  const onSubmit = async (values: z.infer<typeof expenseLogSchema>) => {
    try {
      await apiFetch(`/fleet-assets/${assetId}/expense-logs`, { method: "POST", body: JSON.stringify(values) });
      invalidate();
      setOpen(false);
      reset();
    } catch (error) {
      setError("root", { message: error instanceof ApiError ? error.message : "Something went wrong" });
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm">Log expense</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Log expense</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="date">Date</Label>
              <Input id="date" type="date" {...register("date")} />
              {errors.date ? <p className="text-xs text-red-500">Required</p> : null}
            </div>
            <div className="space-y-1.5">
              <Label>Type</Label>
              <Controller
                control={control}
                name="expenseType"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {EXPENSE_TYPES.map((t) => (
                        <SelectItem key={t} value={t}>
                          {t.replace(/_/g, " ")}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="cost">Cost</Label>
            <Input id="cost" type="number" step="0.01" {...register("cost", { valueAsNumber: true })} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="description">Description</Label>
            <Input id="description" {...register("description")} />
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

const budgetSchema = z.object({
  year: z.number().int(),
  plannedServiceBudget: z.number().min(0),
  unplannedServiceBudget: z.number().min(0),
  fuelBudget: z.number().min(0),
  otherExpenseBudget: z.number().min(0),
});

export function EditBudgetDialog({
  assetId,
  year,
  current,
}: {
  assetId: string;
  year: number;
  current: { plannedServiceBudget: number; unplannedServiceBudget: number; fuelBudget: number; otherExpenseBudget: number };
}) {
  const [open, setOpen] = useState(false);
  const invalidate = useInvalidateAsset(assetId);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
    setError,
  } = useForm<z.infer<typeof budgetSchema>>({
    resolver: zodResolver(budgetSchema),
    defaultValues: { year, ...current },
  });

  const onSubmit = async (values: z.infer<typeof budgetSchema>) => {
    try {
      await apiFetch(`/fleet-assets/${assetId}/budget`, { method: "PUT", body: JSON.stringify(values) });
      invalidate();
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
        <Button variant="secondary" size="sm">
          Edit budget
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Edit {year} budget</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <input type="hidden" {...register("year", { valueAsNumber: true })} />
          <div className="space-y-1.5">
            <Label htmlFor="plannedServiceBudget">Planned service</Label>
            <Input id="plannedServiceBudget" type="number" step="0.01" {...register("plannedServiceBudget", { valueAsNumber: true })} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="unplannedServiceBudget">Unplanned service</Label>
            <Input id="unplannedServiceBudget" type="number" step="0.01" {...register("unplannedServiceBudget", { valueAsNumber: true })} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="fuelBudget">Fuel</Label>
            <Input id="fuelBudget" type="number" step="0.01" {...register("fuelBudget", { valueAsNumber: true })} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="otherExpenseBudget">Other expenses</Label>
            <Input id="otherExpenseBudget" type="number" step="0.01" {...register("otherExpenseBudget", { valueAsNumber: true })} />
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
