import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { platformFetch } from "../../platform-api";

interface Tenant {
  id: string;
  name: string;
}

interface PlatformInvoice {
  id: string;
  tenantId: string;
  periodStart: string;
  periodEnd: string;
  amount: string;
  currency: string;
  status: "draft" | "issued" | "paid" | "failed";
}

const STATUS_TONE: Record<PlatformInvoice["status"], "neutral" | "warning" | "success" | "danger"> = {
  draft: "neutral",
  issued: "warning",
  paid: "success",
  failed: "danger",
};

export default async function OpsInvoicesPage() {
  const [invoices, tenants] = await Promise.all([
    platformFetch<PlatformInvoice[]>("/platform/invoices"),
    platformFetch<Tenant[]>("/tenants"),
  ]);
  const tenantNameById = new Map(tenants.map((t) => [t.id, t.name]));

  return (
    <div>
      <h1 className="mb-1 text-2xl font-bold text-[var(--color-fg)]">Invoices</h1>
      <p className="mb-6 text-sm text-[var(--color-fg-muted)]">Platform invoices issued from billing runs.</p>

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Tenant</TableHead>
            <TableHead>Period</TableHead>
            <TableHead>Amount</TableHead>
            <TableHead>Status</TableHead>
            <TableHead />
          </TableRow>
        </TableHeader>
        <TableBody>
          {invoices.map((invoice) => (
            <TableRow key={invoice.id}>
              <TableCell className="font-medium text-[var(--color-fg)]">
                {tenantNameById.get(invoice.tenantId) ?? invoice.tenantId.slice(0, 8)}
              </TableCell>
              <TableCell className="text-[var(--color-fg-muted)]">
                {new Date(invoice.periodStart).toLocaleDateString()} – {new Date(invoice.periodEnd).toLocaleDateString()}
              </TableCell>
              <TableCell className="text-[var(--color-fg-muted)]">
                {invoice.amount} {invoice.currency}
              </TableCell>
              <TableCell>
                <Badge tone={STATUS_TONE[invoice.status]}>{invoice.status}</Badge>
              </TableCell>
              <TableCell className="text-right">
                <Link href={`/ops/invoices/${invoice.id}`} className="text-sm font-medium text-[var(--color-fg)] hover:underline">
                  View
                </Link>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
