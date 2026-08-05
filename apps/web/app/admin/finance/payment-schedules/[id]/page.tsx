"use client";

import { useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft } from "@phosphor-icons/react/dist/ssr";
import { apiFetch, ApiError } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PageHeader } from "../../../ui";
import { QueryBoundary } from "../../../query-boundary";
import { DOCUMENT_STATE_TONE, formatCurrency } from "../../constants";

interface PaymentScheduleInvoiceLine {
  id: string;
  invoiceId: string;
}

interface PaymentSchedule {
  id: string;
  bankContact: string | null;
  status: "draft" | "exported" | "completed";
  exportFileKey: string | null;
  invoices: PaymentScheduleInvoiceLine[];
}

interface Invoice {
  id: string;
  tenantCustomerId: string;
  currency: string;
  amount: string;
}

interface OptionEntity {
  id: string;
  name: string;
}

interface ExportResponse {
  schedule: PaymentSchedule;
  export: { fileName: string; content: string };
}

function downloadCsv(fileName: string, content: string) {
  const blob = new Blob([content], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = fileName;
  anchor.click();
  URL.revokeObjectURL(url);
}

export default function PaymentScheduleDetailPage() {
  const params = useParams<{ id: string }>();
  const queryClient = useQueryClient();
  const [actionError, setActionError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const query = useQuery({
    queryKey: ["payment-schedule", params.id],
    queryFn: () => apiFetch<PaymentSchedule>(`/payment-schedules/${params.id}`),
  });
  const invoicesQuery = useQuery({ queryKey: ["invoices"], queryFn: () => apiFetch<Invoice[]>("/invoices") });
  const customersQuery = useQuery({ queryKey: ["tenant-customers"], queryFn: () => apiFetch<OptionEntity[]>("/tenant-customers") });
  const invoiceById = new Map((invoicesQuery.data ?? []).map((i) => [i.id, i]));
  const customerNameById = new Map((customersQuery.data ?? []).map((c) => [c.id, c.name]));

  const invalidate = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: ["payment-schedule", params.id] }),
      queryClient.invalidateQueries({ queryKey: ["payment-schedules"] }),
    ]);

  const handleExport = async () => {
    setPending(true);
    setActionError(null);
    try {
      const result = await apiFetch<ExportResponse>(`/payment-schedules/${params.id}/export`, { method: "POST" });
      downloadCsv(result.export.fileName, result.export.content);
      await invalidate();
    } catch (error) {
      setActionError(error instanceof ApiError ? error.message : "Something went wrong");
    } finally {
      setPending(false);
    }
  };

  const handleNotify = async () => {
    setPending(true);
    setActionError(null);
    try {
      await apiFetch(`/payment-schedules/${params.id}/notify`, { method: "POST" });
      await invalidate();
    } catch (error) {
      setActionError(error instanceof ApiError ? error.message : "Something went wrong");
    } finally {
      setPending(false);
    }
  };

  return (
    <div>
      <Link href="/admin/finance/payment-schedules" className="mb-6 inline-flex items-center gap-2 text-sm text-[var(--color-fg-muted)] hover:text-[var(--color-fg)]">
        <ArrowLeft size={16} aria-hidden />
        Back to payment schedules
      </Link>

      <QueryBoundary query={query}>
        {(schedule) => (
          <>
            <PageHeader
              title={schedule.bankContact ?? "Payment schedule"}
              description={`${schedule.invoices.length} invoice${schedule.invoices.length === 1 ? "" : "s"}`}
              action={
                <div className="flex items-center gap-2">
                  {schedule.status === "draft" ? (
                    <Button size="sm" disabled={pending} onClick={handleExport}>
                      {pending ? "Exporting…" : "Export CSV"}
                    </Button>
                  ) : null}
                  {schedule.status === "exported" ? (
                    <Button size="sm" disabled={pending || !schedule.bankContact} onClick={handleNotify}>
                      {pending ? "Notifying…" : "Notify bank"}
                    </Button>
                  ) : null}
                </div>
              }
            />

            {actionError ? <p className="mb-4 text-sm text-red-500">{actionError}</p> : null}

            <div className="mb-6 flex items-center gap-3">
              <Badge tone={DOCUMENT_STATE_TONE[schedule.status]}>{schedule.status}</Badge>
            </div>

            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Customer</TableHead>
                  <TableHead>Amount</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {schedule.invoices.map((line) => {
                  const invoice = invoiceById.get(line.invoiceId);
                  return (
                    <TableRow key={line.id}>
                      <TableCell className="font-medium text-[var(--color-fg)]">
                        {invoice ? customerNameById.get(invoice.tenantCustomerId) ?? invoice.tenantCustomerId.slice(0, 8) : line.invoiceId.slice(0, 8)}
                      </TableCell>
                      <TableCell className="text-[var(--color-fg-muted)]">{invoice ? formatCurrency(invoice.amount, invoice.currency) : "—"}</TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </>
        )}
      </QueryBoundary>
    </div>
  );
}
