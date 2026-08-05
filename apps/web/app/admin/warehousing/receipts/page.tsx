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

interface Receipt {
  id: string;
  state: string;
  tenantCustomerId: string;
  createdAt: string;
}

interface OptionEntity {
  id: string;
  name: string;
}

export default function ReceiptsPage() {
  const query = useQuery({ queryKey: ["receipts"], queryFn: () => apiFetch<Receipt[]>("/receipts") });
  const customersQuery = useQuery({ queryKey: ["tenant-customers"], queryFn: () => apiFetch<OptionEntity[]>("/tenant-customers") });
  const customerNameById = new Map((customersQuery.data ?? []).map((c) => [c.id, c.name]));

  return (
    <div>
      <PageHeader
        title="Receipts"
        description="Inbound goods received into your warehouse."
        action={
          <Link href="/admin/warehousing/receipts/new">
            <Button>
              <Plus size={16} aria-hidden />
              New receipt
            </Button>
          </Link>
        }
      />
      <QueryBoundary query={query} empty={(data) => data.length === 0}>
        {(receipts) => (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Customer</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Created</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {receipts.map((receipt) => (
                <TableRow key={receipt.id}>
                  <TableCell>
                    <Link href={`/admin/warehousing/receipts/${receipt.id}`} className="font-medium text-[var(--color-fg)] hover:underline">
                      {customerNameById.get(receipt.tenantCustomerId) ?? receipt.tenantCustomerId.slice(0, 8)}
                    </Link>
                  </TableCell>
                  <TableCell>
                    <Badge tone={PICKING_STATE_TONE[receipt.state] ?? "neutral"}>{receipt.state.replace(/_/g, " ")}</Badge>
                  </TableCell>
                  <TableCell className="text-[var(--color-fg-muted)]">{new Date(receipt.createdAt).toLocaleDateString()}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </QueryBoundary>
    </div>
  );
}
