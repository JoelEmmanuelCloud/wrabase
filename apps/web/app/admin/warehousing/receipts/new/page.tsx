"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { ArrowLeft } from "@phosphor-icons/react/dist/ssr";
import { apiFetch, ApiError } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { PageHeader } from "../../../ui";

interface TenantCustomer {
  id: string;
  name: string;
  isCarrier: boolean;
}

interface ShipmentGroup {
  id: string;
  name: string;
}

const schema = z.object({
  tenantCustomerId: z.string().uuid(),
  carrierId: z.string().optional(),
  shipmentGroupId: z.string().optional(),
});
type FormValues = z.infer<typeof schema>;

export default function NewReceiptPage() {
  const router = useRouter();
  const [submitError, setSubmitError] = useState<string | null>(null);
  const customersQuery = useQuery({ queryKey: ["tenant-customers"], queryFn: () => apiFetch<TenantCustomer[]>("/tenant-customers") });
  const shipmentGroupsQuery = useQuery({ queryKey: ["shipment-groups"], queryFn: () => apiFetch<ShipmentGroup[]>("/shipment-groups") });

  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({ resolver: zodResolver(schema) });

  const customers = customersQuery.data ?? [];
  const carriers = customers.filter((c) => c.isCarrier);

  const onSubmit = async (values: FormValues) => {
    setSubmitError(null);
    try {
      const created = await apiFetch<{ id: string }>("/receipts", { method: "POST", body: JSON.stringify(values) });
      router.push(`/admin/warehousing/receipts/${created.id}`);
    } catch (error) {
      setSubmitError(error instanceof ApiError ? error.message : "Something went wrong");
    }
  };

  return (
    <div>
      <Link href="/admin/warehousing/receipts" className="mb-6 inline-flex items-center gap-2 text-sm text-[var(--color-fg-muted)] hover:text-[var(--color-fg)]">
        <ArrowLeft size={16} aria-hidden />
        Back to receipts
      </Link>
      <PageHeader title="New receipt" description="Register inbound goods before allocating them to a location." />

      <form onSubmit={handleSubmit(onSubmit)} className="max-w-lg space-y-4">
        <div className="space-y-1.5">
          <Label>Customer</Label>
          <Controller
            control={control}
            name="tenantCustomerId"
            render={({ field }) => (
              <Select value={field.value} onValueChange={field.onChange}>
                <SelectTrigger>
                  <SelectValue placeholder="Choose a customer…" />
                </SelectTrigger>
                <SelectContent>
                  {customers.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
          {errors.tenantCustomerId ? <p className="text-xs text-red-500">Choose a customer</p> : null}
        </div>

        <div className="space-y-1.5">
          <Label>Carrier</Label>
          <Controller
            control={control}
            name="carrierId"
            render={({ field }) => (
              <Select value={field.value} onValueChange={field.onChange}>
                <SelectTrigger>
                  <SelectValue placeholder="None" />
                </SelectTrigger>
                <SelectContent>
                  {carriers.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
        </div>

        <div className="space-y-1.5">
          <Label>Shipment group</Label>
          <Controller
            control={control}
            name="shipmentGroupId"
            render={({ field }) => (
              <Select value={field.value} onValueChange={field.onChange}>
                <SelectTrigger>
                  <SelectValue placeholder="None" />
                </SelectTrigger>
                <SelectContent>
                  {(shipmentGroupsQuery.data ?? []).map((g) => (
                    <SelectItem key={g.id} value={g.id}>
                      {g.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
        </div>

        {submitError ? <p className="text-sm text-red-500">{submitError}</p> : null}

        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? "Creating…" : "Create receipt"}
        </Button>
      </form>
    </div>
  );
}
