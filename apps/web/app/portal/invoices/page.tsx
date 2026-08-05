"use client";

import { usePortalData } from "../use-portal-data";
import { Badge, PageHeader, StateBoundary, Table } from "../ui";

interface Invoice {
  id: string;
  currency: string;
  amount: string;
  state: "draft" | "posted" | "paid" | "cancelled";
  postedAt: string | null;
  createdAt: string;
  payments: { id: string; amount: string }[];
}

const STATE_TONE: Record<Invoice["state"], "neutral" | "success" | "warning" | "danger"> = {
  draft: "neutral",
  posted: "warning",
  paid: "success",
  cancelled: "danger",
};

function formatCurrency(amount: string, currency: string) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency, maximumFractionDigits: 2 }).format(Number(amount));
}

export default function InvoicesPage() {
  const state = usePortalData<Invoice[]>("/portal/invoices");

  return (
    <div>
      <PageHeader title="Invoices" description="Your invoices and payment status." />
      <StateBoundary state={state} empty={(data) => data.length === 0}>
        {(invoices) => (
          <Table>
            <thead className="bg-[var(--color-surface)] text-left text-xs uppercase tracking-wide text-[var(--color-fg-muted)]">
              <tr>
                <th className="px-4 py-3 font-medium">Amount</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium">Posted</th>
                <th className="px-4 py-3 font-medium">Payments</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--color-border)]">
              {invoices.map((invoice) => (
                <tr key={invoice.id} className="hover:bg-[var(--color-surface)]">
                  <td className="px-4 py-3 font-medium text-[var(--color-fg)]">
                    {formatCurrency(invoice.amount, invoice.currency)}
                  </td>
                  <td className="px-4 py-3">
                    <Badge tone={STATE_TONE[invoice.state]}>{invoice.state}</Badge>
                  </td>
                  <td className="px-4 py-3 text-[var(--color-fg-muted)]">
                    {invoice.postedAt ? new Date(invoice.postedAt).toLocaleDateString() : "—"}
                  </td>
                  <td className="px-4 py-3 text-[var(--color-fg-muted)]">
                    {invoice.payments.length === 0
                      ? "None"
                      : formatCurrency(
                          invoice.payments.reduce((sum, p) => sum + Number(p.amount), 0).toString(),
                          invoice.currency,
                        )}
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
