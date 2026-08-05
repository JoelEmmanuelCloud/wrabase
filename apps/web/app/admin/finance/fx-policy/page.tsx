"use client";

import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { apiFetch, ApiError } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { PageHeader } from "../../ui";
import { QueryBoundary } from "../../query-boundary";

interface FxPolicy {
  id: string;
  provider: string;
  stalenessHours: number;
  fallbackBehavior: "block" | "last_known_with_alert";
}

const QUERY_KEY = ["fx-policy"];

const formSchema = z.object({
  provider: z.string().min(1).max(100),
  stalenessHours: z.number().int().min(1),
  fallbackBehavior: z.enum(["block", "last_known_with_alert"]),
});
type FormValues = z.infer<typeof formSchema>;

function PolicyForm({ policy }: { policy: FxPolicy | null }) {
  const queryClient = useQueryClient();
  const [savedAt, setSavedAt] = useState<number | null>(null);
  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
    setError,
  } = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      provider: policy?.provider ?? "",
      stalenessHours: policy?.stalenessHours ?? 24,
      fallbackBehavior: policy?.fallbackBehavior ?? "block",
    },
  });

  useEffect(() => {
    reset({
      provider: policy?.provider ?? "",
      stalenessHours: policy?.stalenessHours ?? 24,
      fallbackBehavior: policy?.fallbackBehavior ?? "block",
    });
  }, [policy, reset]);

  const onSubmit = async (values: FormValues) => {
    setSavedAt(null);
    try {
      await apiFetch("/fx-policy", { method: "PUT", body: JSON.stringify(values) });
      await queryClient.invalidateQueries({ queryKey: QUERY_KEY });
      setSavedAt(Date.now());
    } catch (error) {
      setError("root", { message: error instanceof ApiError ? error.message : "Something went wrong" });
    }
  };

  return (
    <Card className="max-w-xl p-4">
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="provider">Rate provider</Label>
          <Input id="provider" {...register("provider")} />
          {errors.provider ? <p className="text-xs text-red-500">{errors.provider.message}</p> : null}
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="stalenessHours">Staleness threshold (hours)</Label>
          <Input id="stalenessHours" type="number" min="1" {...register("stalenessHours", { valueAsNumber: true })} />
          {errors.stalenessHours ? <p className="text-xs text-red-500">{errors.stalenessHours.message}</p> : null}
        </div>
        <div className="space-y-1.5">
          <Label>Fallback behavior when rate is stale</Label>
          <Controller
            control={control}
            name="fallbackBehavior"
            render={({ field }) => (
              <Select value={field.value} onValueChange={field.onChange}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="block">Block the operation</SelectItem>
                  <SelectItem value="last_known_with_alert">Use last known rate, with an alert</SelectItem>
                </SelectContent>
              </Select>
            )}
          />
        </div>
        {errors.root ? <p className="text-sm text-red-500">{errors.root.message}</p> : null}
        {savedAt ? <p className="text-sm text-emerald-600 dark:text-emerald-400">Saved.</p> : null}
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? "Saving…" : "Save policy"}
        </Button>
      </form>
    </Card>
  );
}

export default function FxPolicyPage() {
  const query = useQuery({ queryKey: QUERY_KEY, queryFn: () => apiFetch<FxPolicy | null>("/fx-policy") });

  return (
    <div>
      <PageHeader title="FX rate policy" description="Controls which provider is used and how stale rates are handled." />
      <QueryBoundary query={query}>{(policy) => <PolicyForm policy={policy} />}</QueryBoundary>
    </div>
  );
}
