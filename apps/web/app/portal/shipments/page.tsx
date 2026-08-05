"use client";

import Link from "next/link";
import { usePortalData } from "../use-portal-data";
import { Badge, PageHeader, StateBoundary, Table } from "../ui";

interface Shipment {
  id: string;
  direction: "in" | "out";
  state: string;
  dispatchType: string | null;
  createdAt: string;
  carrier: { name: string } | null;
  shipmentGroup: { name: string; type: string } | null;
}

const STATE_TONE: Record<string, "neutral" | "success" | "warning" | "danger"> = {
  draft: "neutral",
  arrived: "warning",
  allocated: "warning",
  done: "success",
  awaiting_dispatch: "warning",
  dispatch: "success",
  cancelled: "danger",
};

export default function ShipmentsPage() {
  const state = usePortalData<Shipment[]>("/portal/shipments");

  return (
    <div>
      <PageHeader title="Shipments" description="Your receipts and dispatches." />
      <StateBoundary state={state} empty={(data) => data.length === 0}>
        {(shipments) => (
          <Table>
            <thead className="bg-[var(--color-surface)] text-left text-xs uppercase tracking-wide text-[var(--color-fg-muted)]">
              <tr>
                <th className="px-4 py-3 font-medium">Direction</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium">Carrier</th>
                <th className="px-4 py-3 font-medium">Group</th>
                <th className="px-4 py-3 font-medium">Created</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--color-border)]">
              {shipments.map((shipment) => (
                <tr key={shipment.id} className="hover:bg-[var(--color-surface)]">
                  <td className="px-4 py-3">
                    <Link href={`/portal/shipments/${shipment.id}`} className="font-medium text-[var(--color-fg)] hover:underline">
                      {shipment.direction === "in" ? "Receipt" : "Dispatch"}
                    </Link>
                  </td>
                  <td className="px-4 py-3">
                    <Badge tone={STATE_TONE[shipment.state] ?? "neutral"}>{shipment.state.replace(/_/g, " ")}</Badge>
                  </td>
                  <td className="px-4 py-3 text-[var(--color-fg-muted)]">{shipment.carrier?.name ?? "—"}</td>
                  <td className="px-4 py-3 text-[var(--color-fg-muted)]">{shipment.shipmentGroup?.name ?? "—"}</td>
                  <td className="px-4 py-3 text-[var(--color-fg-muted)]">
                    {new Date(shipment.createdAt).toLocaleDateString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
      </StateBoundary>
    </div>
  );
}
