"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { Plus } from "@phosphor-icons/react/dist/ssr";
import { apiFetch } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PageHeader } from "../../ui";
import { QueryBoundary } from "../../query-boundary";
import { PICKING_STATE_TONE } from "../constants";

interface Dispatch {
  id: string;
  state: string;
  dispatchType: string | null;
  tenantCustomerId: string;
  createdAt: string;
}

interface OptionEntity {
  id: string;
  name: string;
}

export default function DispatchesPage() {
  const query = useQuery({ queryKey: ["dispatches"], queryFn: () => apiFetch<Dispatch[]>("/dispatches") });
  const customersQuery = useQuery({ queryKey: ["tenant-customers"], queryFn: () => apiFetch<OptionEntity[]>("/tenant-customers") });
  const customerNameById = new Map((customersQuery.data ?? []).map((c) => [c.id, c.name]));

  return (
    <div>
      <PageHeader
        title="Dispatches"
        description="Outbound goods leaving your warehouse."
        action={
          <Link href="/admin/warehousing/dispatches/new">
            <Button>
              <Plus size={16} aria-hidden />
              New dispatch
            </Button>
          </Link>
        }
      />
      <QueryBoundary query={query} empty={(data) => data.length === 0}>
        {(dispatches) => (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Customer</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Created</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {dispatches.map((dispatch) => (
                <TableRow key={dispatch.id}>
                  <TableCell>
                    <Link href={`/admin/warehousing/dispatches/${dispatch.id}`} className="font-medium text-[var(--color-fg)] hover:underline">
                      {customerNameById.get(dispatch.tenantCustomerId) ?? dispatch.tenantCustomerId.slice(0, 8)}
                    </Link>
                  </TableCell>
                  <TableCell className="text-[var(--color-fg-muted)]">{dispatch.dispatchType ?? "—"}</TableCell>
                  <TableCell>
                    <Badge tone={PICKING_STATE_TONE[dispatch.state] ?? "neutral"}>{dispatch.state.replace(/_/g, " ")}</Badge>
                  </TableCell>
                  <TableCell className="text-[var(--color-fg-muted)]">{new Date(dispatch.createdAt).toLocaleDateString()}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </QueryBoundary>
    </div>
  );
}
