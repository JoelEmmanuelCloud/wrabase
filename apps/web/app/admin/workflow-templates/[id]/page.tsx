"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm, useFieldArray, Controller } from "react-hook-form";
import { ArrowLeft, Plus } from "@phosphor-icons/react/dist/ssr";
import { apiFetch, ApiError } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { PageHeader } from "../../ui";
import { QueryBoundary } from "../../query-boundary";
import { StageEditor } from "./stage-editor";
import { toFormValues, toUpdatePayload, type RawTemplate, type TemplateFormValues } from "./types";

interface OptionEntity {
  id: string;
  name: string;
}

function TemplateForm({ template, departments, users }: { template: RawTemplate; departments: OptionEntity[]; users: OptionEntity[] }) {
  const queryClient = useQueryClient();
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [savedAt, setSavedAt] = useState<number | null>(null);

  const { control, register, handleSubmit, reset, formState: { isSubmitting } } = useForm<TemplateFormValues>({
    defaultValues: toFormValues(template),
  });
  const { fields, append, remove } = useFieldArray({ control, name: "stages" });

  useEffect(() => {
    reset(toFormValues(template));
  }, [template, reset]);

  const onSubmit = async (values: TemplateFormValues) => {
    setSubmitError(null);
    try {
      const updated = await apiFetch<RawTemplate>(`/workflow-templates/${template.id}`, {
        method: "PATCH",
        body: JSON.stringify(toUpdatePayload(values)),
      });
      await queryClient.invalidateQueries({ queryKey: ["workflow-template", template.id] });
      reset(toFormValues(updated));
      setSavedAt(Date.now());
    } catch (error) {
      setSubmitError(error instanceof ApiError ? error.message : "Something went wrong");
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      <div className="grid grid-cols-3 gap-4 rounded-xl border border-[var(--color-border)] p-4">
        <div className="space-y-1.5">
          <Label htmlFor="name">Name</Label>
          <Input id="name" {...register("name")} />
        </div>
        <div className="space-y-1.5">
          <Label>Department</Label>
          <Controller
            control={control}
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
        <div className="flex items-center justify-between rounded-lg border border-[var(--color-border)] px-3 py-2.5">
          <Label htmlFor="active">Active</Label>
          <Controller control={control} name="active" render={({ field }) => <Switch id="active" checked={field.value} onCheckedChange={field.onChange} />} />
        </div>
      </div>

      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-[var(--color-fg)]">Stages</h2>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() =>
              append({
                sequence: fields.length + 1,
                stageType: "normal",
                slaDays: 20,
                requirePoConfirmation: false,
                requireSoConfirmation: false,
                requireBillPayment: false,
                requireWaybillDetail: false,
                budgetFreezeOnEntry: false,
                approvers: [],
                documentRequirements: [],
                invoiceRequirements: [],
                subStages: [],
              })
            }
          >
            <Plus size={14} aria-hidden />
            Add stage
          </Button>
        </div>
        <p className="text-xs text-[var(--color-fg-muted)]">The highest-sequence stage must have stage type &quot;closed&quot;.</p>

        {fields.map((field, index) => (
          <StageEditor
            key={field.id}
            control={control}
            register={register}
            stageIndex={index}
            users={users}
            otherStages={fields.map((f, i) => ({ index: i, id: f.dbId, sequence: f.sequence })).filter((s) => s.index !== index)}
            onRemove={() => remove(index)}
          />
        ))}
      </div>

      {submitError ? <p className="text-sm text-red-500">{submitError}</p> : null}
      {savedAt ? <p className="text-sm text-emerald-600 dark:text-emerald-400">Saved.</p> : null}

      <Button type="submit" disabled={isSubmitting}>
        {isSubmitting ? "Saving…" : "Save template"}
      </Button>
    </form>
  );
}

export default function WorkflowTemplateDetailPage() {
  const params = useParams<{ id: string }>();
  const query = useQuery({
    queryKey: ["workflow-template", params.id],
    queryFn: () => apiFetch<RawTemplate>(`/workflow-templates/${params.id}`),
  });
  const departmentsQuery = useQuery({ queryKey: ["departments"], queryFn: () => apiFetch<OptionEntity[]>("/departments") });
  const usersQuery = useQuery({ queryKey: ["users"], queryFn: () => apiFetch<OptionEntity[]>("/users") });

  return (
    <div>
      <Link href="/admin/workflow-templates" className="mb-6 inline-flex items-center gap-2 text-sm text-[var(--color-fg-muted)] hover:text-[var(--color-fg)]">
        <ArrowLeft size={16} aria-hidden />
        Back to templates
      </Link>

      <QueryBoundary query={query}>
        {(template) => (
          <>
            <PageHeader title={template.name} description={`${template.businessLine} · ${template.memoType.replace(/_/g, " ")}`} />
            <TemplateForm template={template} departments={departmentsQuery.data ?? []} users={usersQuery.data ?? []} />
          </>
        )}
      </QueryBoundary>
    </div>
  );
}
