"use client";

import { usePortalData } from "../use-portal-data";
import { Badge, PageHeader, StateBoundary, Table } from "../ui";

interface StoredItem {
  id: string;
  productId: string;
  customerPoRef: string | null;
  qty: string;
  areaSqm: string | null;
  dangerous: boolean;
  temperatureSensitive: boolean;
  critical: boolean;
  osd: boolean;
  receivedAt: string;
  location: { name: string; zoneType: string };
}

function flags(item: StoredItem) {
  const list: string[] = [];
  if (item.dangerous) list.push("Dangerous");
  if (item.temperatureSensitive) list.push("Temp. sensitive");
  if (item.critical) list.push("Critical");
  if (item.osd) list.push("OS&D");
  return list;
}

export default function StockPage() {
  const state = usePortalData<StoredItem[]>("/portal/stock");

  return (
    <div>
      <PageHeader title="Stock" description="Items currently held in the warehouse." />
      <StateBoundary state={state} empty={(data) => data.length === 0}>
        {(items) => (
          <Table>
            <thead className="bg-[var(--color-surface)] text-left text-xs uppercase tracking-wide text-[var(--color-fg-muted)]">
              <tr>
                <th className="px-4 py-3 font-medium">Product</th>
                <th className="px-4 py-3 font-medium">Location</th>
                <th className="px-4 py-3 font-medium">Qty</th>
                <th className="px-4 py-3 font-medium">Area (m²)</th>
                <th className="px-4 py-3 font-medium">PO ref</th>
                <th className="px-4 py-3 font-medium">Flags</th>
                <th className="px-4 py-3 font-medium">Received</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--color-border)]">
              {items.map((item) => (
                <tr key={item.id} className="hover:bg-[var(--color-surface)]">
                  <td className="px-4 py-3 font-medium text-[var(--color-fg)]">{item.productId}</td>
                  <td className="px-4 py-3 text-[var(--color-fg-muted)]">{item.location.name}</td>
                  <td className="px-4 py-3 text-[var(--color-fg-muted)]">{item.qty}</td>
                  <td className="px-4 py-3 text-[var(--color-fg-muted)]">{item.areaSqm ?? "—"}</td>
                  <td className="px-4 py-3 text-[var(--color-fg-muted)]">{item.customerPoRef ?? "—"}</td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-1">
                      {flags(item).map((flag) => (
                        <Badge key={flag} tone="warning">
                          {flag}
                        </Badge>
                      ))}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-[var(--color-fg-muted)]">
                    {new Date(item.receivedAt).toLocaleDateString()}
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
