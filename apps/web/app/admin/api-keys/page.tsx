"use client";

import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Check, Copy, Plus, Trash } from "@phosphor-icons/react/dist/ssr";
import { apiFetch, ApiError } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PageHeader } from "../ui";
import { QueryBoundary } from "../query-boundary";
import { useAdmin } from "../admin-context";

interface ApiKey {
  id: string;
  userId: string;
  scopes: string[];
  lastUsedAt: string | null;
  revokedAt: string | null;
  createdAt: string;
}

interface StaffUser {
  id: string;
  name: string;
}

const scopesSchema = z.object({ scopes: z.string().optional() });
type ScopesFormValues = z.infer<typeof scopesSchema>;

function CreateApiKeyDialog() {
  const [open, setOpen] = useState(false);
  const [createdKey, setCreatedKey] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const queryClient = useQueryClient();
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
    setError,
  } = useForm<ScopesFormValues>({ resolver: zodResolver(scopesSchema) });

  const onSubmit = async (values: ScopesFormValues) => {
    const scopes = values.scopes
      ? values.scopes
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean)
      : [];
    try {
      const result = await apiFetch<{ id: string; key: string }>("/api-keys", {
        method: "POST",
        body: JSON.stringify({ scopes }),
      });
      setCreatedKey(result.key);
      await queryClient.invalidateQueries({ queryKey: ["api-keys"] });
    } catch (error) {
      setError("root", { message: error instanceof ApiError ? error.message : "Something went wrong" });
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) {
          reset();
          setCreatedKey(null);
          setCopied(false);
        }
      }}
    >
      <DialogTrigger asChild>
        <Button>
          <Plus size={16} aria-hidden />
          New API key
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{createdKey ? "Key created" : "New API key"}</DialogTitle>
        </DialogHeader>
        {createdKey ? (
          <div className="space-y-4">
            <p className="text-sm text-[var(--color-fg-muted)]">
              Copy this key now — it won&apos;t be shown again.
            </p>
            <div className="flex items-center gap-2">
              <code className="flex-1 overflow-x-auto rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-xs text-[var(--color-fg)]">
                {createdKey}
              </code>
              <Button
                type="button"
                variant="secondary"
                size="icon"
                onClick={() => {
                  navigator.clipboard.writeText(createdKey);
                  setCopied(true);
                }}
                aria-label="Copy key"
              >
                {copied ? <Check size={16} aria-hidden /> : <Copy size={16} aria-hidden />}
              </Button>
            </div>
            <DialogFooter>
              <Button onClick={() => setOpen(false)}>Done</Button>
            </DialogFooter>
          </div>
        ) : (
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="scopes">Scopes (comma-separated, optional)</Label>
              <Input id="scopes" {...register("scopes")} placeholder="cases:read, documents:write" />
            </div>
            {errors.root ? <p className="text-xs text-red-500">{errors.root.message}</p> : null}
            <DialogFooter>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? "Creating…" : "Create"}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}

export default function ApiKeysPage() {
  const admin = useAdmin();
  const query = useQuery({ queryKey: ["api-keys"], queryFn: () => apiFetch<ApiKey[]>("/api-keys") });
  const usersQuery = useQuery({ queryKey: ["users"], queryFn: () => apiFetch<StaffUser[]>("/users") });
  const queryClient = useQueryClient();
  const userNameById = new Map((usersQuery.data ?? []).map((u) => [u.id, u.name]));
  const currentUserId = admin.status === "ready" ? admin.me.user.id : undefined;

  const revoke = async (id: string) => {
    await apiFetch(`/api-keys/${id}`, { method: "DELETE" });
    await queryClient.invalidateQueries({ queryKey: ["api-keys"] });
  };

  return (
    <div>
      <PageHeader title="API Keys" description="Machine credentials for integrations. Owners can revoke their own keys; admins can revoke any." action={<CreateApiKeyDialog />} />
      <QueryBoundary query={query} empty={(data) => data.length === 0}>
        {(keys) => (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Owner</TableHead>
                <TableHead>Scopes</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Last used</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {keys.map((key) => (
                <TableRow key={key.id}>
                  <TableCell className="text-[var(--color-fg)]">
                    {userNameById.get(key.userId) ?? key.userId.slice(0, 8)}
                    {key.userId === currentUserId ? <span className="text-[var(--color-fg-muted)]"> (you)</span> : null}
                  </TableCell>
                  <TableCell className="text-[var(--color-fg-muted)]">
                    {key.scopes.length > 0 ? key.scopes.join(", ") : "Full access"}
                  </TableCell>
                  <TableCell>
                    {key.revokedAt ? <Badge tone="danger">revoked</Badge> : <Badge tone="success">active</Badge>}
                  </TableCell>
                  <TableCell className="text-[var(--color-fg-muted)]">
                    {key.lastUsedAt ? new Date(key.lastUsedAt).toLocaleDateString() : "Never"}
                  </TableCell>
                  <TableCell className="text-right">
                    {!key.revokedAt ? (
                      <Button variant="ghost" size="icon" aria-label="Revoke key" onClick={() => revoke(key.id)}>
                        <Trash size={16} aria-hidden />
                      </Button>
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
