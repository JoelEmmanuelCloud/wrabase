"use client";

import { useState } from "react";
import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { CopySimple, Plus } from "@phosphor-icons/react/dist/ssr";
import { apiFetch, ApiError } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PageHeader } from "../ui";
import { QueryBoundary } from "../query-boundary";
import { BUSINESS_LINES, MEMO_TYPES } from "../cases/constants";

interface WorkflowTemplate {
  id: string;
  name: string;
  businessLine: string;
  memoType: string;
  active: boolean;
  departmentId: string | null;
}

interface OptionEntity {
  id: string;
  name: string;
}

const QUERY_KEY = ["workflow-templates"];

const createSchema = z.object({
  businessLine: z.enum(BUSINESS_LINES),
  memoType: z.enum(MEMO_TYPES),
  name: z.string().min(1).max(200),
  departmentId: z.string().optional(),
  active: z.boolean(),
});
type CreateValues = z.infer<typeof createSchema>;

function CreateDialog({ departments }: { departments: OptionEntity[] }) {
  const [open, setOpen] = useState(false);
  const queryClient = useQueryClient();
  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
    setError,
  } = useForm<CreateValues>({ resolver: zodResolver(createSchema), defaultValues: { active: true } });

  const onSubmit = async (values: CreateValues) => {
    try {
      await apiFetch("/workflow-templates", { method: "POST", body: JSON.stringify(values) });
      await queryClient.invalidateQueries({ queryKey: QUERY_KEY });
      setOpen(false);
      reset();
    } catch (error) {
      setError("root", { message: error instanceof ApiError ? error.message : "Something went wrong" });
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <Plus size={16} aria-hidden />
          New template
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>New workflow template</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="name">Name</Label>
            <Input id="name" {...register("name")} />
            {errors.name ? <p className="text-xs text-red-500">{errors.name.message}</p> : null}
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label>Business line</Label>
              <Controller
                control={control}
                name="businessLine"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger>
                      <SelectValue placeholder="Choose…" />
                    </SelectTrigger>
                    <SelectContent>
                      {BUSINESS_LINES.map((b) => (
                        <SelectItem key={b} value={b}>
                          {b}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
              {errors.businessLine ? <p className="text-xs text-red-500">Required</p> : null}
            </div>
            <div className="space-y-1.5">
              <Label>Memo type</Label>
              <Controller
                control={control}
                name="memoType"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger>
                      <SelectValue placeholder="Choose…" />
                    </SelectTrigger>
                    <SelectContent>
                      {MEMO_TYPES.map((m) => (
                        <SelectItem key={m} value={m}>
                          {m.replace(/_/g, " ")}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
              {errors.memoType ? <p className="text-xs text-red-500">Required</p> : null}
            </div>
          </div>
          <div className="space-y-1.5">
            <Label>Department (optional)</Label>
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
          {errors.root ? <p className="text-xs text-red-500">{errors.root.message}</p> : null}
          <DialogFooter>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? "Creating…" : "Create"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function CloneDialog({ template }: { template: WorkflowTemplate }) {
  const [open, setOpen] = useState(false);
  const queryClient = useQueryClient();
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
    setError,
  } = useForm<{ name: string }>({ defaultValues: { name: `${template.name} (copy)` } });

  const onSubmit = async (values: { name: string }) => {
    try {
      await apiFetch(`/workflow-templates/${template.id}/clone`, { method: "POST", body: JSON.stringify(values) });
      await queryClient.invalidateQueries({ queryKey: QUERY_KEY });
      setOpen(false);
      reset();
    } catch (error) {
      setError("root", { message: error instanceof ApiError ? error.message : "Something went wrong" });
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="icon" aria-label="Clone">
          <CopySimple size={16} aria-hidden />
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Clone {template.name}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="clone-name">New name</Label>
            <Input id="clone-name" {...register("name", { required: true })} />
            {errors.name ? <p className="text-xs text-red-500">Required</p> : null}
          </div>
          {errors.root ? <p className="text-xs text-red-500">{errors.root.message}</p> : null}
          <DialogFooter>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? "Cloning…" : "Clone"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export default function WorkflowTemplatesPage() {
  const query = useQuery({ queryKey: QUERY_KEY, queryFn: () => apiFetch<WorkflowTemplate[]>("/workflow-templates") });
  const departmentsQuery = useQuery({ queryKey: ["departments"], queryFn: () => apiFetch<OptionEntity[]>("/departments") });
  const departmentNameById = new Map((departmentsQuery.data ?? []).map((d) => [d.id, d.name]));

  return (
    <div>
      <PageHeader title="Workflow templates" description="Stage configuration for cases in each business line." action={<CreateDialog departments={departmentsQuery.data ?? []} />} />
      <QueryBoundary query={query} empty={(data) => data.length === 0}>
        {(templates) => (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Business line</TableHead>
                <TableHead>Memo type</TableHead>
                <TableHead>Department</TableHead>
                <TableHead>Status</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {templates.map((template) => (
                <TableRow key={template.id}>
                  <TableCell>
                    <Link href={`/admin/workflow-templates/${template.id}`} className="font-medium text-[var(--color-fg)] hover:underline">
                      {template.name}
                    </Link>
                  </TableCell>
                  <TableCell className="text-[var(--color-fg-muted)]">{template.businessLine}</TableCell>
                  <TableCell className="text-[var(--color-fg-muted)]">{template.memoType.replace(/_/g, " ")}</TableCell>
                  <TableCell className="text-[var(--color-fg-muted)]">{template.departmentId ? departmentNameById.get(template.departmentId) ?? "—" : "—"}</TableCell>
                  <TableCell>{template.active ? <Badge tone="success">active</Badge> : <Badge tone="neutral">inactive</Badge>}</TableCell>
                  <TableCell className="text-right">
                    <CloneDialog template={template} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </QueryBoundary>
    </div>
  );
}
