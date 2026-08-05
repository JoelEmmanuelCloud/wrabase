"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { useForm, useFieldArray, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { ArrowLeft, Plus, Trash } from "@phosphor-icons/react/dist/ssr";
import { apiFetch, ApiError } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { PageHeader } from "../../ui";
import { QueryBoundary } from "../../query-boundary";

interface WorkflowTemplateOption {
  id: string;
  name: string;
  businessLine: string;
  memoType: string;
}

interface OptionEntity {
  id: string;
  name: string;
}

const requestLineSchema = z.object({
  description: z.string().min(1),
  qtyRequested: z.number().min(0),
});

const createCaseSchema = z.object({
  templateId: z.string().uuid(),
  departmentId: z.string().optional(),
  branchId: z.string().optional(),
  tenantCustomerId: z.string().optional(),
  crmLeadRef: z.string().optional(),
  projectRef: z.string().optional(),
  requestLines: z.array(requestLineSchema),
});
type CreateCaseValues = z.infer<typeof createCaseSchema>;

export default function NewCasePage() {
  const router = useRouter();
  const [submitError, setSubmitError] = useState<string | null>(null);

  const templatesQuery = useQuery({
    queryKey: ["workflow-templates", "active"],
    queryFn: () => apiFetch<WorkflowTemplateOption[]>("/workflow-templates?active=true"),
  });
  const departmentsQuery = useQuery({ queryKey: ["departments"], queryFn: () => apiFetch<OptionEntity[]>("/departments") });
  const branchesQuery = useQuery({ queryKey: ["branches"], queryFn: () => apiFetch<OptionEntity[]>("/branches") });
  const customersQuery = useQuery({ queryKey: ["tenant-customers"], queryFn: () => apiFetch<OptionEntity[]>("/tenant-customers") });

  const {
    register,
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<CreateCaseValues>({
    resolver: zodResolver(createCaseSchema),
    defaultValues: { requestLines: [{ description: "", qtyRequested: 1 }] },
  });

  const onSubmit = async (values: CreateCaseValues) => {
    setSubmitError(null);
    try {
      const created = await apiFetch<{ id: string }>("/cases", {
        method: "POST",
        body: JSON.stringify({
          ...values,
          requestLines: values.requestLines.filter((line) => line.description.trim().length > 0),
        }),
      });
      router.push(`/admin/cases/${created.id}`);
    } catch (error) {
      setSubmitError(error instanceof ApiError ? error.message : "Something went wrong");
    }
  };

  return (
    <div>
      <Link href="/admin/cases" className="mb-6 inline-flex items-center gap-2 text-sm text-[var(--color-fg-muted)] hover:text-[var(--color-fg)]">
        <ArrowLeft size={16} aria-hidden />
        Back to cases
      </Link>
      <PageHeader title="New case" description="Create a case on one of your active workflow templates." />

      <QueryBoundary query={templatesQuery}>
        {(templates) => (
          <form onSubmit={handleSubmit(onSubmit)} className="max-w-2xl space-y-6">
            <div className="space-y-1.5">
              <Label>Template</Label>
              <Controller
                control={control}
                name="templateId"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger>
                      <SelectValue placeholder="Choose a workflow template…" />
                    </SelectTrigger>
                    <SelectContent>
                      {templates.map((template) => (
                        <SelectItem key={template.id} value={template.id}>
                          {template.name} ({template.businessLine} · {template.memoType.replace(/_/g, " ")})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
              {errors.templateId ? <p className="text-xs text-red-500">Choose a template</p> : null}
            </div>

            <div className="grid grid-cols-3 gap-4">
              <div className="space-y-1.5">
                <Label>Department</Label>
                <Controller
                  control={control}
                  name="departmentId"
                  render={({ field }) => (
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger>
                        <SelectValue placeholder="Auto" />
                      </SelectTrigger>
                      <SelectContent>
                        {(departmentsQuery.data ?? []).map((d) => (
                          <SelectItem key={d.id} value={d.id}>
                            {d.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Branch</Label>
                <Controller
                  control={control}
                  name="branchId"
                  render={({ field }) => (
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger>
                        <SelectValue placeholder="None" />
                      </SelectTrigger>
                      <SelectContent>
                        {(branchesQuery.data ?? []).map((b) => (
                          <SelectItem key={b.id} value={b.id}>
                            {b.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Customer</Label>
                <Controller
                  control={control}
                  name="tenantCustomerId"
                  render={({ field }) => (
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger>
                        <SelectValue placeholder="None" />
                      </SelectTrigger>
                      <SelectContent>
                        {(customersQuery.data ?? []).map((c) => (
                          <SelectItem key={c.id} value={c.id}>
                            {c.name}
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
                <Label htmlFor="crmLeadRef">CRM lead ref</Label>
                <Input id="crmLeadRef" {...register("crmLeadRef")} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="projectRef">Project ref</Label>
                <Input id="projectRef" {...register("projectRef")} />
              </div>
            </div>

            <RequestLinesField control={control} register={register} />

            {submitError ? <p className="text-sm text-red-500">{submitError}</p> : null}

            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? "Creating…" : "Create case"}
            </Button>
          </form>
        )}
      </QueryBoundary>
    </div>
  );
}

function RequestLinesField({
  control,
  register,
}: {
  control: ReturnType<typeof useForm<CreateCaseValues>>["control"];
  register: ReturnType<typeof useForm<CreateCaseValues>>["register"];
}) {
  const { fields, append, remove } = useFieldArray({ control, name: "requestLines" });
  return (
    <div className="space-y-3">
      <Label>Request lines</Label>
      {fields.map((field, index) => (
        <div key={field.id} className="flex items-center gap-2">
          <Input placeholder="Description" {...register(`requestLines.${index}.description` as const)} className="flex-1" />
          <Input
            type="number"
            min="0"
            placeholder="Qty"
            {...register(`requestLines.${index}.qtyRequested` as const, { valueAsNumber: true })}
            className="w-24"
          />
          <Button type="button" variant="ghost" size="icon" onClick={() => remove(index)} aria-label="Remove line">
            <Trash size={16} aria-hidden />
          </Button>
        </div>
      ))}
      <Button type="button" variant="secondary" size="sm" onClick={() => append({ description: "", qtyRequested: 1 })}>
        <Plus size={14} aria-hidden />
        Add line
      </Button>
    </div>
  );
}
