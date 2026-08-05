"use client";

import { useFieldArray, Controller, type Control, type UseFormRegister } from "react-hook-form";
import { Plus, Trash } from "@phosphor-icons/react/dist/ssr";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { GATE_FIELDS, STAGE_TYPES } from "../constants";
import { ApproverEditor } from "./approver-editor";
import { SubStageEditor } from "./sub-stage-editor";
import type { StageForm, TemplateFormValues } from "./types";

interface UserOption {
  id: string;
  name: string;
}

export function StageEditor({
  control,
  register,
  stageIndex,
  users,
  otherStages,
  onRemove,
}: {
  control: Control<TemplateFormValues>;
  register: UseFormRegister<TemplateFormValues>;
  stageIndex: number;
  users: UserOption[];
  otherStages: { index: number; id?: string; sequence: number }[];
  onRemove: () => void;
}) {
  const documentRequirements = useFieldArray({ control, name: `stages.${stageIndex}.documentRequirements` });
  const invoiceRequirements = useFieldArray({ control, name: `stages.${stageIndex}.invoiceRequirements` });
  const branchTargets = otherStages.filter((s) => s.id);

  return (
    <div className="space-y-4 rounded-xl border border-[var(--color-border)] p-4">
      <div className="flex items-center justify-between">
        <div className="grid grid-cols-3 gap-3">
          <div className="space-y-1">
            <Label>Sequence</Label>
            <Input type="number" min="1" {...register(`stages.${stageIndex}.sequence` as const, { valueAsNumber: true })} />
          </div>
          <div className="space-y-1">
            <Label>Stage type</Label>
            <Controller
              control={control}
              name={`stages.${stageIndex}.stageType`}
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {STAGE_TYPES.map((t) => (
                      <SelectItem key={t} value={t}>
                        {t.replace(/_/g, " ")}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
          </div>
          <div className="space-y-1">
            <Label>SLA days</Label>
            <Input type="number" min="1" {...register(`stages.${stageIndex}.slaDays` as const, { valueAsNumber: true })} />
          </div>
        </div>
        <Button type="button" variant="ghost" size="icon" onClick={onRemove} aria-label="Remove stage">
          <Trash size={16} aria-hidden />
        </Button>
      </div>

      <div>
        <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-[var(--color-fg-muted)]">Gates</p>
        <div className="flex flex-wrap gap-4 text-sm">
          {GATE_FIELDS.map((gate) => (
            <label key={gate.key} className="flex items-center gap-1.5 text-[var(--color-fg)]">
              <input type="checkbox" {...register(`stages.${stageIndex}.${gate.key}` as const)} className="h-4 w-4 rounded border-[var(--color-border)]" />
              {gate.label}
            </label>
          ))}
        </div>
      </div>

      {branchTargets.length > 0 ? (
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-[var(--color-fg-muted)]">
            Branch condition (only targets already-saved stages)
          </p>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label>If "yes", skip to</Label>
              <Controller
                control={control}
                name={`stages.${stageIndex}.yesSkipsStageId`}
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger>
                      <SelectValue placeholder="None" />
                    </SelectTrigger>
                    <SelectContent>
                      {branchTargets.map((s) => (
                        <SelectItem key={s.id} value={s.id!}>
                          Stage {s.sequence}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
            </div>
            <div className="space-y-1">
              <Label>If "no", skip to</Label>
              <Controller
                control={control}
                name={`stages.${stageIndex}.noSkipsStageId`}
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger>
                      <SelectValue placeholder="None" />
                    </SelectTrigger>
                    <SelectContent>
                      {branchTargets.map((s) => (
                        <SelectItem key={s.id} value={s.id!}>
                          Stage {s.sequence}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
            </div>
          </div>
        </div>
      ) : null}

      <ApproverEditor control={control} name={`stages.${stageIndex}.approvers`} users={users} />

      <div className="space-y-2">
        <p className="text-xs font-semibold uppercase tracking-wide text-[var(--color-fg-muted)]">Document checklist</p>
        {documentRequirements.fields.map((field, index) => (
          <div key={field.id} className="flex items-center gap-2">
            <Input {...register(`stages.${stageIndex}.documentRequirements.${index}.name` as const)} className="flex-1" placeholder="Document name" />
            <label className="flex items-center gap-1.5 text-sm text-[var(--color-fg)]">
              <input type="checkbox" {...register(`stages.${stageIndex}.documentRequirements.${index}.required` as const)} className="h-4 w-4 rounded border-[var(--color-border)]" />
              Required
            </label>
            <Button type="button" variant="ghost" size="icon" onClick={() => documentRequirements.remove(index)} aria-label="Remove requirement">
              <Trash size={14} aria-hidden />
            </Button>
          </div>
        ))}
        <Button type="button" variant="secondary" size="sm" onClick={() => documentRequirements.append({ name: "", required: true })}>
          <Plus size={12} aria-hidden />
          Add document requirement
        </Button>
      </div>

      <div className="space-y-2">
        <p className="text-xs font-semibold uppercase tracking-wide text-[var(--color-fg-muted)]">Invoice checklist</p>
        {invoiceRequirements.fields.map((field, index) => (
          <div key={field.id} className="flex items-center gap-2">
            <Input {...register(`stages.${stageIndex}.invoiceRequirements.${index}.description` as const)} className="flex-1" placeholder="Description" />
            <Button type="button" variant="ghost" size="icon" onClick={() => invoiceRequirements.remove(index)} aria-label="Remove requirement">
              <Trash size={14} aria-hidden />
            </Button>
          </div>
        ))}
        <Button type="button" variant="secondary" size="sm" onClick={() => invoiceRequirements.append({ description: "" })}>
          <Plus size={12} aria-hidden />
          Add invoice requirement
        </Button>
      </div>

      <SubStageEditor control={control} register={register} stageIndex={stageIndex} users={users} />
    </div>
  );
}

export type { StageForm };
