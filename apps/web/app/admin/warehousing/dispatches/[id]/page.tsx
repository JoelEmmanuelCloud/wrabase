"use client";

import { useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft } from "@phosphor-icons/react/dist/ssr";
import { apiFetch, ApiError } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { QueryBoundary } from "../../../query-boundary";
import { PICKING_STATE_TONE } from "../../constants";

interface DispatchDetail {
  id: string;
  state: string;
  dispatchType: string | null;
  tenantCustomer: { name: string };
  carrier: { name: string } | null;
  shipmentGroup: { name: string } | null;
  caseFile: { id: string; code: string } | null;
  dispatchLinesAsDispatch: { id: string; productId: string; qtyRequested: string; receiptPickingId: string }[];
  dispatchAudits: { id: string; productId: string; qtyBefore: string; qtyDispatched: string; qtyAfter: string; createdAt: string }[];
  createdAt: string;
}

function DispatchButton({ dispatchId }: { dispatchId: string }) {
  const queryClient = useQueryClient();
  const [idempotencyKey] = useState(() => crypto.randomUUID());
  const [loading, setLoading] = useState(false);
  const [error, setErrorMsg] = useState<string | null>(null);

  const onClick = async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      await apiFetch(`/dispatches/${dispatchId}/dispatch`, {
        method: "POST",
        headers: { "Idempotency-Key": idempotencyKey },
      });
      await queryClient.invalidateQueries({ queryKey: ["dispatch", dispatchId] });
    } catch (error) {
      setErrorMsg(error instanceof ApiError ? error.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex items-center gap-2">
      <Button onClick={onClick} disabled={loading}>
        {loading ? "Dispatching…" : "Dispatch"}
      </Button>
      {error ? <span className="text-xs text-red-500">{error}</span> : null}
    </div>
  );
}

export default function DispatchDetailPage() {
  const params = useParams<{ id: string }>();
  const query = useQuery({
    queryKey: ["dispatch", params.id],
    queryFn: () => apiFetch<DispatchDetail>(`/dispatches/${params.id}`),
  });

  return (
    <div>
      <Link href="/admin/warehousing/dispatches" className="mb-6 inline-flex items-center gap-2 text-sm text-[var(--color-fg-muted)] hover:text-[var(--color-fg)]">
        <ArrowLeft size={16} aria-hidden />
        Back to dispatches
      </Link>

      <QueryBoundary query={query}>
        {(dispatch) => (
          <div className="space-y-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-3">
                  <h1 className="text-2xl font-bold text-[var(--color-fg)]">{dispatch.tenantCustomer.name}</h1>
                  <Badge tone={PICKING_STATE_TONE[dispatch.state] ?? "neutral"}>{dispatch.state.replace(/_/g, " ")}</Badge>
                </div>
                <p className="mt-1 text-sm text-[var(--color-fg-muted)]">
                  {dispatch.dispatchType ? `${dispatch.dispatchType} · ` : ""}
                  {dispatch.carrier ? `Carrier: ${dispatch.carrier.name} · ` : ""}
                  {dispatch.shipmentGroup ? `Group: ${dispatch.shipmentGroup.name} · ` : ""}
                  Created {new Date(dispatch.createdAt).toLocaleDateString()}
                </p>
              </div>
              {dispatch.state === "awaiting_dispatch" ? <DispatchButton dispatchId={dispatch.id} /> : null}
            </div>

            {dispatch.caseFile ? (
              <p className="text-sm text-[var(--color-fg-muted)]">
                Linked case:{" "}
                <Link href={`/admin/cases/${dispatch.caseFile.id}`} className="text-[var(--color-fg)] hover:underline">
                  {dispatch.caseFile.code}
                </Link>
              </p>
            ) : null}

            <Card>
              <CardContent>
                <p className="mb-3 text-sm font-medium text-[var(--color-fg-muted)]">Requested source lines</p>
                {dispatch.dispatchLinesAsDispatch.length === 0 ? (
                  <p className="text-sm text-[var(--color-fg-muted)]">No source lines.</p>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Product</TableHead>
                        <TableHead>Requested qty</TableHead>
                        <TableHead>Source receipt</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {dispatch.dispatchLinesAsDispatch.map((line) => (
                        <TableRow key={line.id}>
                          <TableCell className="text-[var(--color-fg)]">{line.productId}</TableCell>
                          <TableCell className="text-[var(--color-fg-muted)]">{line.qtyRequested}</TableCell>
                          <TableCell className="text-[var(--color-fg-muted)]">
                            <Link href={`/admin/warehousing/receipts/${line.receiptPickingId}`} className="hover:underline">
                              {line.receiptPickingId.slice(0, 8)}
                            </Link>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>

            {dispatch.dispatchAudits.length > 0 ? (
              <Card>
                <CardContent>
                  <p className="mb-3 text-sm font-medium text-[var(--color-fg-muted)]">Execution history</p>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Product</TableHead>
                        <TableHead>Before</TableHead>
                        <TableHead>Change</TableHead>
                        <TableHead>After</TableHead>
                        <TableHead>When</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {dispatch.dispatchAudits.map((audit) => (
                        <TableRow key={audit.id}>
                          <TableCell className="text-[var(--color-fg)]">{audit.productId}</TableCell>
                          <TableCell className="text-[var(--color-fg-muted)]">{audit.qtyBefore}</TableCell>
                          <TableCell className="text-[var(--color-fg-muted)]">{audit.qtyDispatched}</TableCell>
                          <TableCell className="text-[var(--color-fg-muted)]">{audit.qtyAfter}</TableCell>
                          <TableCell className="text-[var(--color-fg-muted)]">{new Date(audit.createdAt).toLocaleString()}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            ) : null}
          </div>
        )}
      </QueryBoundary>
    </div>
  );
}
