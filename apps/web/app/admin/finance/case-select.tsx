"use client";

import { useQuery } from "@tanstack/react-query";
import { Controller, type Control, type FieldPath, type FieldValues } from "react-hook-form";
import { apiFetch } from "@/lib/api";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

interface CaseOption {
  id: string;
  code: string;
}

export function CaseSelect<TFieldValues extends FieldValues>({
  control,
  name,
  memoType,
  placeholder = "Choose a case…",
}: {
  control: Control<TFieldValues>;
  name: FieldPath<TFieldValues>;
  memoType: string;
  placeholder?: string;
}) {
  const query = useQuery({
    queryKey: ["cases", { memoType, state: "closed" }],
    queryFn: () => apiFetch<CaseOption[]>(`/cases?memoType=${memoType}&state=closed`),
  });

  return (
    <Controller
      control={control}
      name={name}
      render={({ field }) => (
        <Select value={field.value ?? ""} onValueChange={field.onChange}>
          <SelectTrigger>
            <SelectValue placeholder={placeholder} />
          </SelectTrigger>
          <SelectContent>
            {(query.data ?? []).map((c) => (
              <SelectItem key={c.id} value={c.id}>
                {c.code}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}
    />
  );
}
