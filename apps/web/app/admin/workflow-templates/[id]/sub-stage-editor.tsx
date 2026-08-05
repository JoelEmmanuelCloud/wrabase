"use client";

import { useFieldArray, type Control, type UseFormRegister } from "react-hook-form";
import { Plus, Trash } from "@phosphor-icons/react/dist/ssr";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ApproverEditor } from "./approver-editor";
import type { TemplateFormValues } from "./types";

interface UserOption {
  id: string;
  name: string;
}

export function SubStageEditor({
  control,
  register,
  stageIndex,
  users,
}: {
  control: Control<TemplateFormValues>;
  register: UseFormRegister<TemplateFormValues>;
  stageIndex: number;
  users: UserOption[];
}) {
  const { fields, append, remove } = useFieldArray({ control, name: `stages.${stageIndex}.subStages` });

  return (
    <div className="space-y-3">
      <p className="text-xs font-semibold uppercase tracking-wide text-[var(--color-fg-muted)]">Sub-stages</p>
      {fields.map((field, subIndex) => (
        <div key={field.id} className="space-y-3 rounded-lg border border-[var(--color-border)] p-3">
          <div className="flex items-center justify-between gap-3">
            <div className="grid flex-1 grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>Name</Label>
                <Input {...register(`stages.${stageIndex}.subStages.${subIndex}.name` as const)} />
              </div>
              <div className="space-y-1">
                <Label>Sequence</Label>
                <Input
                  type="number"
                  min="1"
                  {...register(`stages.${stageIndex}.subStages.${subIndex}.sequence` as const, { valueAsNumber: true })}
                />
              </div>
            </div>
            <Button type="button" variant="ghost" size="icon" onClick={() => remove(subIndex)} aria-label="Remove sub-stage">
              <Trash size={16} aria-hidden />
            </Button>
          </div>
          <ApproverEditor control={control} name={`stages.${stageIndex}.subStages.${subIndex}.approvers`} users={users} />
        </div>
      ))}
      <Button
        type="button"
        variant="secondary"
        size="sm"
        onClick={() => append({ name: "", sequence: fields.length + 1, approvers: [] })}
      >
        <Plus size={14} aria-hidden />
        Add sub-stage
      </Button>
    </div>
  );
}
