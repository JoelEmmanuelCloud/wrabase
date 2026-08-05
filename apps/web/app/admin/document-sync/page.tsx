"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { apiFetch, ApiError } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PageHeader } from "../ui";
import { QueryBoundary } from "../query-boundary";

interface SharePointConfig {
  id: string;
  azureTenantId: string;
  clientId: string;
  clientSecret: string;
  siteHostname: string;
  sitePath: string;
  driveName: string;
}

interface ExportLogEntry {
  id: string;
  exportDate: string;
  caseFileId: string | null;
  destination: string;
  documentCount: number;
  status: "success" | "failed";
  errorMessage: string | null;
}

const QUERY_KEY = ["document-sync-config"];

const formSchema = z.object({
  azureTenantId: z.string().min(1).max(200),
  clientId: z.string().min(1).max(200),
  clientSecret: z.string().min(1).max(500),
  siteHostname: z.string().min(1).max(200),
  sitePath: z.string().min(1).max(500),
  driveName: z.string().min(1).max(200),
});
type FormValues = z.infer<typeof formSchema>;

function ConfigForm({ config }: { config: SharePointConfig | null }) {
  const queryClient = useQueryClient();
  const [savedAt, setSavedAt] = useState<number | null>(null);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
    setError,
  } = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      azureTenantId: config?.azureTenantId ?? "",
      clientId: config?.clientId ?? "",
      clientSecret: "",
      siteHostname: config?.siteHostname ?? "",
      sitePath: config?.sitePath ?? "",
      driveName: config?.driveName ?? "",
    },
  });

  useEffect(() => {
    reset({
      azureTenantId: config?.azureTenantId ?? "",
      clientId: config?.clientId ?? "",
      clientSecret: "",
      siteHostname: config?.siteHostname ?? "",
      sitePath: config?.sitePath ?? "",
      driveName: config?.driveName ?? "",
    });
  }, [config, reset]);

  const onSubmit = async (values: FormValues) => {
    setSavedAt(null);
    try {
      await apiFetch("/document-sync/config", { method: "PUT", body: JSON.stringify(values) });
      await queryClient.invalidateQueries({ queryKey: QUERY_KEY });
      setSavedAt(Date.now());
    } catch (error) {
      setError("root", { message: error instanceof ApiError ? error.message : "Something went wrong" });
    }
  };

  return (
    <Card className="max-w-2xl p-4">
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <Label htmlFor="azureTenantId">Azure tenant ID</Label>
            <Input id="azureTenantId" {...register("azureTenantId")} />
            {errors.azureTenantId ? <p className="text-xs text-red-500">{errors.azureTenantId.message}</p> : null}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="clientId">Client ID</Label>
            <Input id="clientId" {...register("clientId")} />
            {errors.clientId ? <p className="text-xs text-red-500">{errors.clientId.message}</p> : null}
          </div>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="clientSecret">Client secret {config ? `(current: ${config.clientSecret})` : ""}</Label>
          <Input id="clientSecret" type="password" {...register("clientSecret")} placeholder={config ? "Enter a new secret to replace it" : ""} />
          {errors.clientSecret ? <p className="text-xs text-red-500">{errors.clientSecret.message}</p> : null}
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <Label htmlFor="siteHostname">Site hostname</Label>
            <Input id="siteHostname" {...register("siteHostname")} placeholder="contoso.sharepoint.com" />
            {errors.siteHostname ? <p className="text-xs text-red-500">{errors.siteHostname.message}</p> : null}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="driveName">Drive name</Label>
            <Input id="driveName" {...register("driveName")} placeholder="Documents" />
            {errors.driveName ? <p className="text-xs text-red-500">{errors.driveName.message}</p> : null}
          </div>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="sitePath">Site path</Label>
          <Input id="sitePath" {...register("sitePath")} placeholder="/sites/wrabase" />
          {errors.sitePath ? <p className="text-xs text-red-500">{errors.sitePath.message}</p> : null}
        </div>
        {errors.root ? <p className="text-sm text-red-500">{errors.root.message}</p> : null}
        {savedAt ? <p className="text-sm text-emerald-600 dark:text-emerald-400">Saved.</p> : null}
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? "Saving…" : "Save configuration"}
        </Button>
      </form>
    </Card>
  );
}

export default function DocumentSyncPage() {
  const configQuery = useQuery({ queryKey: QUERY_KEY, queryFn: () => apiFetch<SharePointConfig | null>("/document-sync/config") });
  const logQuery = useQuery({ queryKey: ["document-sync-log"], queryFn: () => apiFetch<ExportLogEntry[]>("/document-sync/log") });

  return (
    <div>
      <PageHeader title="Document sync" description="SharePoint export configuration and log for this tenant." />
      <QueryBoundary query={configQuery}>{(config) => <ConfigForm config={config} />}</QueryBoundary>

      <h2 className="mb-3 mt-8 text-sm font-semibold text-[var(--color-fg)]">Export log</h2>
      <QueryBoundary query={logQuery} empty={(data) => data.length === 0}>
        {(entries) => (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Destination</TableHead>
                <TableHead>Documents</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Date</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {entries.map((entry) => (
                <TableRow key={entry.id}>
                  <TableCell className="text-[var(--color-fg)]">{entry.destination}</TableCell>
                  <TableCell className="text-[var(--color-fg-muted)]">{entry.documentCount}</TableCell>
                  <TableCell>
                    <div className="flex flex-col gap-0.5">
                      <Badge tone={entry.status === "success" ? "success" : "danger"}>{entry.status}</Badge>
                      {entry.errorMessage ? <span className="text-xs text-red-500">{entry.errorMessage}</span> : null}
                    </div>
                  </TableCell>
                  <TableCell className="text-[var(--color-fg-muted)]">{new Date(entry.exportDate).toLocaleString()}</TableCell>
                  <TableCell className="text-right">
                    {entry.caseFileId ? (
                      <Link href={`/admin/cases/${entry.caseFileId}`} className="text-sm font-medium text-[var(--color-fg)] hover:underline">
                        View case
                      </Link>
                    ) : null}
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
