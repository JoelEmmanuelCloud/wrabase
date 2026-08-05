"use client";

import { useParams } from "next/navigation";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft } from "@phosphor-icons/react/dist/ssr";
import { apiFetch } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PageHeader } from "../../../ui";
import { QueryBoundary } from "../../../query-boundary";
import { useDocumentAction } from "../../use-document-action";

interface AmortizationLine {
  id: string;
  periodNumber: number;
  dueDate: string;
  amount: string;
  paid: boolean;
}

interface StaffLoan {
  id: string;
  caseFileId: string;
  loanType: string;
  amount: string;
  numPeriods: number;
  periodLength: string;
  startDate: string;
  amortizationLines: AmortizationLine[];
}

export default function StaffLoanDetailPage() {
  const params = useParams<{ id: string }>();
  const query = useQuery({
    queryKey: ["staff-loan", params.id],
    queryFn: () => apiFetch<StaffLoan>(`/staff-loans/${params.id}`),
  });
  const { run, pendingId, error } = useDocumentAction(["staff-loan", params.id]);

  return (
    <div>
      <Link href="/admin/finance/staff-loans" className="mb-6 inline-flex items-center gap-2 text-sm text-[var(--color-fg-muted)] hover:text-[var(--color-fg)]">
        <ArrowLeft size={16} aria-hidden />
        Back to staff loans
      </Link>

      <QueryBoundary query={query}>
        {(loan) => (
          <>
            <PageHeader title={loan.loanType} description={`${loan.amount} over ${loan.numPeriods} × ${loan.periodLength}`} />
            {error ? <p className="mb-4 text-sm text-red-500">{error}</p> : null}
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Period</TableHead>
                  <TableHead>Due date</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead />
                </TableRow>
              </TableHeader>
              <TableBody>
                {loan.amortizationLines.map((line) => (
                  <TableRow key={line.id}>
                    <TableCell className="font-medium text-[var(--color-fg)]">{line.periodNumber}</TableCell>
                    <TableCell className="text-[var(--color-fg-muted)]">{new Date(line.dueDate).toLocaleDateString()}</TableCell>
                    <TableCell className="text-[var(--color-fg-muted)]">{line.amount}</TableCell>
                    <TableCell>
                      <Badge tone={line.paid ? "success" : "neutral"}>{line.paid ? "paid" : "pending"}</Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      {!line.paid ? (
                        <Button
                          size="sm"
                          variant="secondary"
                          disabled={pendingId === line.id}
                          onClick={() => run(`/staff-loans/${loan.id}/lines/${line.id}/mark-paid`, { rowId: line.id })}
                        >
                          Mark paid
                        </Button>
                      ) : null}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </>
        )}
      </QueryBoundary>
    </div>
  );
}
