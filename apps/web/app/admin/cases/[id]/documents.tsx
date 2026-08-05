"use client";

import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { DownloadSimple, FolderPlus, Plus, UploadSimple } from "@phosphor-icons/react/dist/ssr";
import { apiFetch, ApiError } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

interface DocumentFolder {
  id: string;
  name: string;
  parentFolderId: string | null;
}

interface CaseDocument {
  id: string;
  folderId: string | null;
  category: "packing_list" | "waybill_ack" | "invoice" | "po" | "other";
  fileName: string;
  uploadedAt: string;
}

interface GeneratedDocument {
  id: string;
  type: "waybill" | "work_instruction" | "po_bill" | "gate_pass" | "approval_print";
  generatedAt: string;
  qrPayload: string | null;
}

const GENERATED_DOCUMENT_TYPES = ["waybill", "work_instruction", "po_bill", "gate_pass", "approval_print"] as const;
const DOCUMENT_CATEGORIES = ["packing_list", "waybill_ack", "invoice", "po", "other"] as const;

const folderSchema = z.object({ name: z.string().min(1).max(200), parentFolderId: z.string().optional() });
type FolderValues = z.infer<typeof folderSchema>;

function CreateFolderDialog({ caseId, folders }: { caseId: string; folders: DocumentFolder[] }) {
  const [open, setOpen] = useState(false);
  const queryClient = useQueryClient();
  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
    setError,
  } = useForm<FolderValues>({ resolver: zodResolver(folderSchema) });

  const onSubmit = async (values: FolderValues) => {
    try {
      await apiFetch(`/cases/${caseId}/document-folders`, { method: "POST", body: JSON.stringify(values) });
      await queryClient.invalidateQueries({ queryKey: ["case-document-folders", caseId] });
      setOpen(false);
      reset();
    } catch (error) {
      setError("root", { message: error instanceof ApiError ? error.message : "Something went wrong" });
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" variant="secondary">
          <FolderPlus size={14} aria-hidden />
          New folder
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>New folder</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="name">Name</Label>
            <Input id="name" {...register("name")} />
            {errors.name ? <p className="text-xs text-red-500">{errors.name.message}</p> : null}
          </div>
          {folders.length > 0 ? (
            <div className="space-y-1.5">
              <Label>Parent folder (optional)</Label>
              <Controller
                control={control}
                name="parentFolderId"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger>
                      <SelectValue placeholder="None" />
                    </SelectTrigger>
                    <SelectContent>
                      {folders.map((folder) => (
                        <SelectItem key={folder.id} value={folder.id}>
                          {folder.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
            </div>
          ) : null}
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

function UploadDocumentDialog({ caseId, folders }: { caseId: string; folders: DocumentFolder[] }) {
  const [open, setOpen] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [folderId, setFolderId] = useState<string | undefined>(undefined);
  const [category, setCategory] = useState<CaseDocument["category"]>("other");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const queryClient = useQueryClient();

  const reset = () => {
    setFile(null);
    setFolderId(undefined);
    setCategory("other");
    setError(null);
  };

  const onSubmit = async () => {
    if (!file) {
      setError("Choose a file");
      return;
    }
    setIsSubmitting(true);
    setError(null);
    try {
      const { uploadUrl, r2Key } = await apiFetch<{ uploadUrl: string; r2Key: string }>(
        `/cases/${caseId}/documents/upload-url`,
        { method: "POST", body: JSON.stringify({ fileName: file.name, contentType: file.type || "application/octet-stream", folderId }) },
      );
      const putResponse = await fetch(uploadUrl, { method: "PUT", body: file, headers: { "Content-Type": file.type || "application/octet-stream" } });
      if (!putResponse.ok) {
        throw new Error(`Storage upload failed (${putResponse.status})`);
      }
      await apiFetch(`/cases/${caseId}/documents`, {
        method: "POST",
        body: JSON.stringify({ r2Key, fileName: file.name, category, folderId }),
      });
      await queryClient.invalidateQueries({ queryKey: ["case-documents", caseId] });
      setOpen(false);
      reset();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) reset();
      }}
    >
      <DialogTrigger asChild>
        <Button size="sm" variant="secondary">
          <UploadSimple size={14} aria-hidden />
          Upload
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Upload document</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="file">File</Label>
            <Input id="file" type="file" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label>Category</Label>
              <Select value={category} onValueChange={(v) => setCategory(v as CaseDocument["category"])}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {DOCUMENT_CATEGORIES.map((c) => (
                    <SelectItem key={c} value={c}>
                      {c.replace(/_/g, " ")}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            {folders.length > 0 ? (
              <div className="space-y-1.5">
                <Label>Folder (optional)</Label>
                <Select value={folderId} onValueChange={setFolderId}>
                  <SelectTrigger>
                    <SelectValue placeholder="Auto" />
                  </SelectTrigger>
                  <SelectContent>
                    {folders.map((folder) => (
                      <SelectItem key={folder.id} value={folder.id}>
                        {folder.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            ) : null}
          </div>
          {error ? <p className="text-xs text-red-500">{error}</p> : null}
          <DialogFooter>
            <Button type="button" disabled={isSubmitting} onClick={onSubmit}>
              {isSubmitting ? "Uploading…" : "Upload"}
            </Button>
          </DialogFooter>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function DownloadDocumentButton({ documentId }: { documentId: string }) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onClick = async () => {
    setPending(true);
    setError(null);
    try {
      const { url } = await apiFetch<{ url: string; fileName: string }>(`/documents/${documentId}/download`);
      window.open(url, "_blank", "noopener,noreferrer");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Something went wrong");
    } finally {
      setPending(false);
    }
  };

  return (
    <div className="flex flex-col items-end gap-1">
      <Button size="sm" variant="ghost" disabled={pending} onClick={onClick} aria-label="Download">
        <DownloadSimple size={14} aria-hidden />
      </Button>
      {error ? <p className="text-xs text-red-500">{error}</p> : null}
    </div>
  );
}

const generateSchema = z.object({
  type: z.enum(GENERATED_DOCUMENT_TYPES),
  workInstructionId: z.string().optional(),
  purchaseOrderId: z.string().optional(),
});
type GenerateValues = z.infer<typeof generateSchema>;

function GenerateDocumentDialog({
  caseId,
  workInstructions,
  purchaseOrders,
}: {
  caseId: string;
  workInstructions: { id: string; description: string }[];
  purchaseOrders: { id: string; amount: string; currency: string }[];
}) {
  const [open, setOpen] = useState(false);
  const [queuedJobId, setQueuedJobId] = useState<string | null>(null);
  const queryClient = useQueryClient();
  const {
    control,
    handleSubmit,
    reset,
    watch,
    formState: { errors, isSubmitting },
    setError,
  } = useForm<GenerateValues>({ resolver: zodResolver(generateSchema), defaultValues: { type: "waybill" } });
  const type = watch("type");

  const onSubmit = async (values: GenerateValues) => {
    setQueuedJobId(null);
    try {
      const result = await apiFetch<{ status: string; jobId: string }>(`/cases/${caseId}/generated-documents`, {
        method: "POST",
        body: JSON.stringify(values),
      });
      setQueuedJobId(result.jobId);
      await queryClient.invalidateQueries({ queryKey: ["case-generated-documents", caseId] });
      reset({ type: values.type });
    } catch (error) {
      setError("root", { message: error instanceof ApiError ? error.message : "Something went wrong" });
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" variant="secondary">
          <Plus size={14} aria-hidden />
          Generate
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Generate document</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-1.5">
            <Label>Type</Label>
            <Controller
              control={control}
              name="type"
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {GENERATED_DOCUMENT_TYPES.map((t) => (
                      <SelectItem key={t} value={t}>
                        {t.replace(/_/g, " ")}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
          </div>
          {type === "work_instruction" && workInstructions.length > 0 ? (
            <div className="space-y-1.5">
              <Label>Work instruction</Label>
              <Controller
                control={control}
                name="workInstructionId"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger>
                      <SelectValue placeholder="Choose…" />
                    </SelectTrigger>
                    <SelectContent>
                      {workInstructions.map((wi) => (
                        <SelectItem key={wi.id} value={wi.id}>
                          {wi.description}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
            </div>
          ) : null}
          {type === "po_bill" && purchaseOrders.length > 0 ? (
            <div className="space-y-1.5">
              <Label>Purchase order</Label>
              <Controller
                control={control}
                name="purchaseOrderId"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger>
                      <SelectValue placeholder="Choose…" />
                    </SelectTrigger>
                    <SelectContent>
                      {purchaseOrders.map((po) => (
                        <SelectItem key={po.id} value={po.id}>
                          {po.amount} {po.currency}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
            </div>
          ) : null}
          {errors.root ? <p className="text-xs text-red-500">{errors.root.message}</p> : null}
          {queuedJobId ? <p className="text-xs text-emerald-600 dark:text-emerald-400">Queued (job {queuedJobId}).</p> : null}
          <DialogFooter>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? "Queuing…" : "Generate"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function ExportToSharePointButton({ caseId }: { caseId: string }) {
  const [pending, setPending] = useState(false);
  const [result, setResult] = useState<{ status: string; errorMessage?: string | null } | null>(null);

  const onClick = async () => {
    setPending(true);
    setResult(null);
    try {
      const log = await apiFetch<{ status: string; errorMessage?: string | null }>(`/cases/${caseId}/export-to-sharepoint`, { method: "POST" });
      setResult(log);
    } catch (error) {
      setResult({ status: "failed", errorMessage: error instanceof ApiError ? error.message : "Something went wrong" });
    } finally {
      setPending(false);
    }
  };

  return (
    <div className="flex flex-col items-end gap-1">
      <Button size="sm" variant="secondary" disabled={pending} onClick={onClick}>
        {pending ? "Exporting…" : "Export to SharePoint"}
      </Button>
      {result ? (
        <p className={`text-xs ${result.status === "success" ? "text-emerald-600 dark:text-emerald-400" : "text-red-500"}`}>
          {result.status === "success" ? "Exported." : result.errorMessage ?? "Export failed."}
        </p>
      ) : null}
    </div>
  );
}

export function CaseDocumentsCard({
  caseId,
  workInstructions,
  purchaseOrders,
}: {
  caseId: string;
  workInstructions: { id: string; description: string }[];
  purchaseOrders: { id: string; amount: string; currency: string }[];
}) {
  const foldersQuery = useQuery({
    queryKey: ["case-document-folders", caseId],
    queryFn: () => apiFetch<DocumentFolder[]>(`/cases/${caseId}/document-folders`),
  });
  const documentsQuery = useQuery({
    queryKey: ["case-documents", caseId],
    queryFn: () => apiFetch<CaseDocument[]>(`/cases/${caseId}/documents`),
  });
  const generatedQuery = useQuery({
    queryKey: ["case-generated-documents", caseId],
    queryFn: () => apiFetch<GeneratedDocument[]>(`/cases/${caseId}/generated-documents`),
  });
  const folders = foldersQuery.data ?? [];
  const folderNameById = new Map(folders.map((f) => [f.id, f.name]));

  return (
    <Card>
      <CardContent className="space-y-6">
        <div>
          <div className="mb-3 flex items-center justify-between">
            <p className="text-sm font-medium text-[var(--color-fg-muted)]">Documents</p>
            <div className="flex items-center gap-2">
              <CreateFolderDialog caseId={caseId} folders={folders} />
              <UploadDocumentDialog caseId={caseId} folders={folders} />
            </div>
          </div>
          {(documentsQuery.data ?? []).length === 0 ? (
            <p className="text-sm text-[var(--color-fg-muted)]">No documents uploaded yet.</p>
          ) : (
            <ul className="divide-y divide-[var(--color-border)] text-sm">
              {(documentsQuery.data ?? []).map((doc) => (
                <li key={doc.id} className="flex items-center justify-between py-1.5">
                  <div>
                    <p className="text-[var(--color-fg)]">{doc.fileName}</p>
                    <p className="text-xs text-[var(--color-fg-muted)]">
                      {doc.folderId ? folderNameById.get(doc.folderId) ?? "—" : "—"} · {doc.category.replace(/_/g, " ")} ·{" "}
                      {new Date(doc.uploadedAt).toLocaleDateString()}
                    </p>
                  </div>
                  <DownloadDocumentButton documentId={doc.id} />
                </li>
              ))}
            </ul>
          )}
        </div>

        <div>
          <div className="mb-3 flex items-center justify-between">
            <p className="text-sm font-medium text-[var(--color-fg-muted)]">Generated documents</p>
            <GenerateDocumentDialog caseId={caseId} workInstructions={workInstructions} purchaseOrders={purchaseOrders} />
          </div>
          {(generatedQuery.data ?? []).length === 0 ? (
            <p className="text-sm text-[var(--color-fg-muted)]">None generated yet.</p>
          ) : (
            <ul className="divide-y divide-[var(--color-border)] text-sm">
              {(generatedQuery.data ?? []).map((doc) => (
                <li key={doc.id} className="flex items-center justify-between py-1.5">
                  <Badge tone="neutral">{doc.type.replace(/_/g, " ")}</Badge>
                  <span className="text-xs text-[var(--color-fg-muted)]">{new Date(doc.generatedAt).toLocaleString()}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
