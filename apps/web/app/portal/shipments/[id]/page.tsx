"use client";

import { useParams } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "@phosphor-icons/react/dist/ssr";
import { usePortalData } from "../../use-portal-data";
import { Badge, Card, StateBoundary } from "../../ui";

interface DispatchAudit {
  id: string;
  productId: string;
  qtyDispatched: string;
  createdAt: string;
}

interface ShipmentDetail {
  id: string;
  direction: "in" | "out";
  state: string;
  dispatchType: string | null;
  createdAt: string;
  carrier: { name: string; phone: string | null } | null;
  shipmentGroup: { name: string; type: string; etd: string | null; eta: string | null } | null;
  dispatchAudits: DispatchAudit[];
}

export default function ShipmentDetailPage() {
  const params = useParams<{ id: string }>();
  const state = usePortalData<ShipmentDetail>(`/portal/shipments/${params.id}`);

  return (
    <div>
      <Link href="/portal/shipments" className="mb-6 inline-flex items-center gap-2 text-sm text-[var(--color-fg-muted)] hover:text-[var(--color-fg)]">
        <ArrowLeft size={16} aria-hidden />
        Back to shipments
      </Link>

      <StateBoundary state={state}>
        {(shipment) => (
          <div className="space-y-6">
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-bold text-[var(--color-fg)]">
                {shipment.direction === "in" ? "Receipt" : "Dispatch"}
              </h1>
              <Badge tone="neutral">{shipment.state.replace(/_/g, " ")}</Badge>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Card>
                <p className="text-sm font-medium text-[var(--color-fg-muted)]">Carrier</p>
                <p className="mt-1 text-[var(--color-fg)]">{shipment.carrier?.name ?? "Not assigned"}</p>
                {shipment.carrier?.phone ? (
                  <p className="mt-1 text-sm text-[var(--color-fg-muted)]">{shipment.carrier.phone}</p>
                ) : null}
              </Card>
              <Card>
                <p className="text-sm font-medium text-[var(--color-fg-muted)]">Shipment group</p>
                <p className="mt-1 text-[var(--color-fg)]">{shipment.shipmentGroup?.name ?? "None"}</p>
                {shipment.shipmentGroup ? (
                  <p className="mt-1 text-sm capitalize text-[var(--color-fg-muted)]">{shipment.shipmentGroup.type}</p>
                ) : null}
              </Card>
            </div>

            <Card>
              <p className="mb-4 text-sm font-medium text-[var(--color-fg-muted)]">Movement history</p>
              {shipment.dispatchAudits.length === 0 ? (
                <p className="text-sm text-[var(--color-fg-muted)]">No movement recorded yet.</p>
              ) : (
                <ul className="divide-y divide-[var(--color-border)]">
                  {shipment.dispatchAudits.map((audit) => (
                    <li key={audit.id} className="flex items-center justify-between py-2 text-sm">
                      <span className="text-[var(--color-fg)]">{audit.productId}</span>
                      <span className="text-[var(--color-fg-muted)]">
                        {audit.qtyDispatched} · {new Date(audit.createdAt).toLocaleString()}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </div>
        )}
      </StateBoundary>
    </div>
  );
}
