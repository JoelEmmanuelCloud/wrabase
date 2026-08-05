"use client";

import { useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { Plus } from "@phosphor-icons/react/dist/ssr";
import { apiFetch } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PageHeader } from "../ui";
import { QueryBoundary } from "../query-boundary";
import { useAdmin } from "../admin-context";
import { ASSET_STATUS_TONE, ASSET_STATUSES, ASSET_TYPES } from "./constants";

interface FleetAsset {
  id: string;
  assetCode: string;
  assetType: string;
  make: string | null;
  model: string | null;
  status: string;
  ownershipStatus: string;
  currentDriverId: string | null;
}

export default function FleetPage() {
  const admin = useAdmin();
  const canWrite = admin.status === "ready" && admin.me.user.role !== "driver";
  const [assetType, setAssetType] = useState<string>();
  const [status, setStatus] = useState<string>();

  const params = new URLSearchParams();
  if (assetType) params.set("assetType", assetType);
  if (status) params.set("status", status);
  const queryString = params.toString();

  const query = useQuery({
    queryKey: ["fleet-assets", assetType, status],
    queryFn: () => apiFetch<FleetAsset[]>(`/fleet-assets${queryString ? `?${queryString}` : ""}`),
  });

  return (
    <div>
      <PageHeader
        title="Fleet & Assets"
        description="Vehicles and equipment your operations depend on."
        action={
          canWrite ? (
            <Link href="/admin/fleet/new">
              <Button>
                <Plus size={16} aria-hidden />
                New asset
              </Button>
            </Link>
          ) : undefined
        }
      />

      <div className="mb-6 flex flex-wrap gap-3">
        <Select value={assetType ?? "__all"} onValueChange={(v) => setAssetType(v === "__all" ? undefined : v)}>
          <SelectTrigger className="w-44">
            <SelectValue placeholder="Type" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="__all">All types</SelectItem>
            {ASSET_TYPES.map((t) => (
              <SelectItem key={t} value={t}>
                {t}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={status ?? "__all"} onValueChange={(v) => setStatus(v === "__all" ? undefined : v)}>
          <SelectTrigger className="w-44">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="__all">All statuses</SelectItem>
            {ASSET_STATUSES.map((s) => (
              <SelectItem key={s} value={s}>
                {s.replace(/_/g, " ")}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <QueryBoundary query={query} empty={(data) => data.length === 0}>
        {(assets) => (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Code</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Make/Model</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Ownership</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {assets.map((asset) => (
                <TableRow key={asset.id}>
                  <TableCell>
                    <Link href={`/admin/fleet/${asset.id}`} className="font-medium text-[var(--color-fg)] hover:underline">
                      {asset.assetCode}
                    </Link>
                  </TableCell>
                  <TableCell className="text-[var(--color-fg-muted)] capitalize">{asset.assetType}</TableCell>
                  <TableCell className="text-[var(--color-fg-muted)]">
                    {[asset.make, asset.model].filter(Boolean).join(" ") || "—"}
                  </TableCell>
                  <TableCell>
                    <Badge tone={ASSET_STATUS_TONE[asset.status] ?? "neutral"}>{asset.status.replace(/_/g, " ")}</Badge>
                  </TableCell>
                  <TableCell className="text-[var(--color-fg-muted)] capitalize">{asset.ownershipStatus}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </QueryBoundary>
    </div>
  );
}
