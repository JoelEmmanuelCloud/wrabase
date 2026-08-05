import Link from "next/link";
import { ArrowLeft } from "@phosphor-icons/react/dist/ssr";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { platformFetch } from "../../../platform-api";
import { collectInvoiceAction, initiateChargeAction } from "./actions";

interface CollectionAttempt {
  id: string;
  attemptedAt: string;
  status: "pending" | "succeeded" | "failed";
  providerRef: string | null;
  errorMessage: string | null;
}

interface PlatformInvoiceDetail {
  id: string;
  tenantId: string;
  periodStart: string;
  periodEnd: string;
  amount: string;
  currency: string;
  status: "draft" | "issued" | "paid" | "failed";
  collectionAttempts: CollectionAttempt[];
}

const STATUS_TONE: Record<PlatformInvoiceDetail["status"], "neutral" | "warning" | "success" | "danger"> = {
  draft: "neutral",
  issued: "warning",
  paid: "success",
  failed: "danger",
};

const ATTEMPT_TONE: Record<CollectionAttempt["status"], "neutral" | "success" | "danger"> = {
  pending: "neutral",
  succeeded: "success",
  failed: "danger",
};

export default async function OpsInvoiceDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const invoice = await platformFetch<PlatformInvoiceDetail>(`/platform/invoices/${id}`);
  const boundCollect = collectInvoiceAction.bind(null, invoice.id);
  const boundInitiate = initiateChargeAction.bind(null, invoice.id);

  return (
    <div>
      <Link href="/ops/invoices" className="mb-6 inline-flex items-center gap-2 text-sm text-[var(--color-fg-muted)] hover:text-[var(--color-fg)]">
        <ArrowLeft size={16} aria-hidden />
        Back to invoices
      </Link>

      <div className="mb-6 flex items-center gap-3">
        <h1 className="text-2xl font-bold text-[var(--color-fg)]">
          {invoice.amount} {invoice.currency}
        </h1>
        <Badge tone={STATUS_TONE[invoice.status]}>{invoice.status}</Badge>
      </div>
      <p className="mb-6 text-sm text-[var(--color-fg-muted)]">
        {new Date(invoice.periodStart).toLocaleDateString()} – {new Date(invoice.periodEnd).toLocaleDateString()}
      </p>

      <div className="mb-8 grid grid-cols-1 gap-6 sm:grid-cols-2">
        <Card>
          <CardContent>
            <p className="mb-3 text-sm font-medium text-[var(--color-fg-muted)]">Collect (saved payment authorization)</p>
            <form action={boundCollect} className="space-y-3">
              <div className="space-y-1.5">
                <Label htmlFor="collect-email">Email</Label>
                <Input id="collect-email" name="email" type="email" required />
              </div>
              <Button type="submit" size="sm">
                Collect
              </Button>
            </form>
          </CardContent>
        </Card>
        <Card>
          <CardContent>
            <p className="mb-3 text-sm font-medium text-[var(--color-fg-muted)]">Initiate charge (first-time or retry)</p>
            <form action={boundInitiate} className="space-y-3">
              <div className="space-y-1.5">
                <Label htmlFor="initiate-email">Email</Label>
                <Input id="initiate-email" name="email" type="email" required />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="callbackUrl">Callback URL (optional)</Label>
                <Input id="callbackUrl" name="callbackUrl" type="url" />
              </div>
              <Button type="submit" size="sm">
                Initiate charge
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>

      <h2 className="mb-3 text-sm font-semibold text-[var(--color-fg)]">Collection attempts</h2>
      {invoice.collectionAttempts.length === 0 ? (
        <p className="text-sm text-[var(--color-fg-muted)]">No collection attempts yet.</p>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Attempted</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Provider ref</TableHead>
              <TableHead>Error</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {invoice.collectionAttempts.map((attempt) => (
              <TableRow key={attempt.id}>
                <TableCell className="text-[var(--color-fg-muted)]">{new Date(attempt.attemptedAt).toLocaleString()}</TableCell>
                <TableCell>
                  <Badge tone={ATTEMPT_TONE[attempt.status]}>{attempt.status}</Badge>
                </TableCell>
                <TableCell className="text-[var(--color-fg-muted)]">{attempt.providerRef ?? "—"}</TableCell>
                <TableCell className="text-red-500">{attempt.errorMessage ?? "—"}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </div>
  );
}
