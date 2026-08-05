"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { ArrowLeft } from "@phosphor-icons/react/dist/ssr";
import { apiFetch, ApiError } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { PageHeader } from "../../ui";
import { ASSET_TYPES, FUEL_TYPES, OWNERSHIP_STATUSES } from "../constants";

const schema = z.object({
  assetCode: z.string().min(1).max(50),
  assetType: z.enum(ASSET_TYPES),
  make: z.string().optional(),
  model: z.string().optional(),
  year: z.number().int().optional(),
  vinSerialNumber: z.string().optional(),
  fuelType: z.enum(FUEL_TYPES).optional(),
  ownershipStatus: z.enum(OWNERSHIP_STATUSES).optional(),
  garageLocation: z.string().optional(),
});
type FormValues = z.infer<typeof schema>;

export default function NewFleetAssetPage() {
  const router = useRouter();
  const [submitError, setSubmitError] = useState<string | null>(null);
  const {
    register,
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({ resolver: zodResolver(schema), defaultValues: { assetType: "truck" } });

  const onSubmit = async (values: FormValues) => {
    setSubmitError(null);
    try {
      const created = await apiFetch<{ id: string }>("/fleet-assets", { method: "POST", body: JSON.stringify(values) });
      router.push(`/admin/fleet/${created.id}`);
    } catch (error) {
      setSubmitError(error instanceof ApiError ? error.message : "Something went wrong");
    }
  };

  return (
    <div>
      <Link href="/admin/fleet" className="mb-6 inline-flex items-center gap-2 text-sm text-[var(--color-fg-muted)] hover:text-[var(--color-fg)]">
        <ArrowLeft size={16} aria-hidden />
        Back to fleet
      </Link>
      <PageHeader title="New asset" description="Register a vehicle or piece of equipment." />

      <form onSubmit={handleSubmit(onSubmit)} className="max-w-lg space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <Label htmlFor="assetCode">Asset code</Label>
            <Input id="assetCode" {...register("assetCode")} />
            {errors.assetCode ? <p className="text-xs text-red-500">{errors.assetCode.message}</p> : null}
          </div>
          <div className="space-y-1.5">
            <Label>Type</Label>
            <Controller
              control={control}
              name="assetType"
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {ASSET_TYPES.map((t) => (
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
            <Label htmlFor="make">Make</Label>
            <Input id="make" {...register("make")} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="model">Model</Label>
            <Input id="model" {...register("model")} />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <Label htmlFor="year">Year</Label>
            <Input id="year" type="number" {...register("year", { valueAsNumber: true })} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="vinSerialNumber">VIN / Serial</Label>
            <Input id="vinSerialNumber" {...register("vinSerialNumber")} />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <Label>Fuel type</Label>
            <Controller
              control={control}
              name="fuelType"
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger>
                    <SelectValue placeholder="None" />
                  </SelectTrigger>
                  <SelectContent>
                    {FUEL_TYPES.map((t) => (
                      <SelectItem key={t} value={t}>
                        {t}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
          </div>
          <div className="space-y-1.5">
            <Label>Ownership</Label>
            <Controller
              control={control}
              name="ownershipStatus"
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger>
                    <SelectValue placeholder="Owned" />
                  </SelectTrigger>
                  <SelectContent>
                    {OWNERSHIP_STATUSES.map((t) => (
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

        <div className="space-y-1.5">
          <Label htmlFor="garageLocation">Garage location</Label>
          <Input id="garageLocation" {...register("garageLocation")} />
        </div>

        {submitError ? <p className="text-sm text-red-500">{submitError}</p> : null}

        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? "Creating…" : "Create asset"}
        </Button>
      </form>
    </div>
  );
}
