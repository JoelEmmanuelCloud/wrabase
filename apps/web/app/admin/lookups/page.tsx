"use client";

import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Plus } from "@phosphor-icons/react/dist/ssr";
import { apiFetch, ApiError } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PageHeader } from "../ui";
import { QueryBoundary } from "../query-boundary";

const LOOKUP_TYPES = [
  { type: "consignment-types", label: "Consignment types" },
  { type: "transport-modes", label: "Transport modes" },
  { type: "hazmat-classes", label: "Hazmat classes" },
  { type: "oog-types", label: "OOG types" },
  { type: "cargo-types", label: "Cargo types" },
  { type: "travel-types", label: "Travel types" },
  { type: "license-types", label: "License types" },
] as const;

interface LookupEntry {
  id: string;
  name: string;
  active: boolean;
}

const createSchema = z.object({ name: z.string().min(1).max(200) });
type CreateValues = z.infer<typeof createSchema>;

function CreateEntryDialog({ type }: { type: string }) {
  const [open, setOpen] = useState(false);
  const queryClient = useQueryClient();
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
    setError,
  } = useForm<CreateValues>({ resolver: zodResolver(createSchema) });

  const onSubmit = async (values: CreateValues) => {
    try {
      await apiFetch(`/lookups/${type}`, { method: "POST", body: JSON.stringify(values) });
      await queryClient.invalidateQueries({ queryKey: ["lookups", type] });
      setOpen(false);
      reset();
    } catch (error) {
      setError("root", { message: error instanceof ApiError ? error.message : "Something went wrong" });
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm">
          <Plus size={14} aria-hidden />
          New entry
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>New entry</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="name">Name</Label>
            <Input id="name" {...register("name")} />
            {errors.name ? <p className="text-xs text-red-500">{errors.name.message}</p> : null}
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

function ActiveToggle({ type, entry }: { type: string; entry: LookupEntry }) {
  const queryClient = useQueryClient();
  const [pending, setPending] = useState(false);

  const onChange = async (checked: boolean) => {
    setPending(true);
    try {
      await apiFetch(`/lookups/${type}/${entry.id}`, { method: "PATCH", body: JSON.stringify({ active: checked }) });
      await queryClient.invalidateQueries({ queryKey: ["lookups", type] });
    } finally {
      setPending(false);
    }
  };

  return <Switch checked={entry.active} onCheckedChange={onChange} disabled={pending} />;
}

function LookupTypeTable({ type }: { type: string }) {
  const query = useQuery({ queryKey: ["lookups", type], queryFn: () => apiFetch<LookupEntry[]>(`/lookups/${type}`) });

  return (
    <div>
      <div className="mb-3 flex justify-end">
        <CreateEntryDialog type={type} />
      </div>
      <QueryBoundary query={query} empty={(data) => data.length === 0}>
        {(entries) => (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Active</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {entries.map((entry) => (
                <TableRow key={entry.id}>
                  <TableCell className="font-medium text-[var(--color-fg)]">{entry.name}</TableCell>
                  <TableCell>
                    <ActiveToggle type={type} entry={entry} />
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

export default function LookupsPage() {
  return (
    <div>
      <PageHeader title="Lookups" description="Tenant-editable reference lists used across cases and consignments." />
      <Tabs defaultValue={LOOKUP_TYPES[0].type}>
        <TabsList>
          {LOOKUP_TYPES.map((lt) => (
            <TabsTrigger key={lt.type} value={lt.type}>
              {lt.label}
            </TabsTrigger>
          ))}
        </TabsList>
        {LOOKUP_TYPES.map((lt) => (
          <TabsContent key={lt.type} value={lt.type}>
            <LookupTypeTable type={lt.type} />
          </TabsContent>
        ))}
      </Tabs>
    </div>
  );
}
