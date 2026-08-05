"use client";

import { useFieldArray, Controller, type Control } from "react-hook-form";
import { Plus, Trash } from "@phosphor-icons/react/dist/ssr";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { APPROVER_RESOLUTION_TYPES } from "../constants";
import type { TemplateFormValues } from "./types";

interface UserOption {
  id: string;
  name: string;
}

export function ApproverEditor({
  control,
  name,
  users,
}: {
  control: Control<TemplateFormValues>;
  name: `stages.${number}.approvers` | `stages.${number}.subStages.${number}.approvers`;
  users: UserOption[];
}) {
  const { fields, append, remove } = useFieldArray({ control, name });

  return (
    <div className="space-y-2">
      <p className="text-xs font-semibold uppercase tracking-wide text-[var(--color-fg-muted)]">Approvers</p>
      {fields.map((field, index) => (
        <div key={field.id} className="flex items-center gap-2">
          <Controller
            control={control}
            name={`${name}.${index}.resolutionType`}
            render={({ field: rtField }) => (
              <Select value={rtField.value} onValueChange={rtField.onChange}>
                <SelectTrigger className="w-56">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {APPROVER_RESOLUTION_TYPES.map((t) => (
                    <SelectItem key={t} value={t}>
                      {t.replace(/_/g, " ")}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
          <Controller
            control={control}
            name={`${name}.${index}.userId`}
            render={({ field: userField }) => (
              <Select value={userField.value} onValueChange={userField.onChange}>
                <SelectTrigger className="flex-1">
                  <SelectValue placeholder="Named user (if applicable)" />
                </SelectTrigger>
                <SelectContent>
                  {users.map((u) => (
                    <SelectItem key={u.id} value={u.id}>
                      {u.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
          <Button type="button" variant="ghost" size="icon" onClick={() => remove(index)} aria-label="Remove approver">
            <Trash size={14} aria-hidden />
          </Button>
        </div>
      ))}
      <Button type="button" variant="secondary" size="sm" onClick={() => append({ resolutionType: "department_manager" })}>
        <Plus size={12} aria-hidden />
        Add approver
      </Button>
    </div>
  );
}
