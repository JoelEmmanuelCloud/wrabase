"use client";

import { useState } from "react";
import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { apiFetch, ApiError } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PageHeader } from "../../ui";
import { QueryBoundary } from "../../query-boundary";
import { useAdmin } from "../../admin-context";
import { formatCurrency } from "../constants";

interface ExpenseQueueItem {
  id: string;
  code: string;
  requesterUser: { name: string } | null;
  department: { name: string } | null;
  requesterSignedOn: string | null;
}

interface PoQueueItem {
  id: string;
  amount: string;
  currency: string;
  vendor: { name: string };
  caseFile: { id: string; code: string } | null;
  requesterSignedOn: string | null;
}

function MarkPaidButton({ id, queryKey }: { id: string; queryKey: string[] }) {
  const queryClient = useQueryClient();
  const [pending, setPending] = useState(false);
  const [error, setErrorMsg] = useState<string | null>(null);

  const onClick = async () => {
    setPending(true);
    setErrorMsg(null);
    try {
      await apiFetch(`/payment-queue/${id}/mark-paid`, { method: "POST" });
      await queryClient.invalidateQueries({ queryKey });
    } catch (err) {
      setErrorMsg(err instanceof ApiError ? err.message : "Something went wrong");
    } finally {
      setPending(false);
    }
  };

  return (
    <div className="flex flex-col items-end gap-1">
      <Button size="sm" disabled={pending} onClick={onClick}>
        {pending ? "Marking…" : "Mark paid"}
      </Button>
      {error ? <p className="text-xs text-red-500">{error}</p> : null}
    </div>
  );
}

function ExpenseQueue({ canMarkPaid }: { canMarkPaid: boolean }) {
  const queryKey = ["payment-queue", "expense"];
  const query = useQuery({ queryKey, queryFn: () => apiFetch<ExpenseQueueItem[]>("/payment-queue?type=expense") });

  return (
    <QueryBoundary query={query} empty={(data) => data.length === 0}>
      {(items) => (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Case</TableHead>
              <TableHead>Requester</TableHead>
              <TableHead>Department</TableHead>
              <TableHead>Signed</TableHead>
              <TableHead />
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.map((item) => (
              <TableRow key={item.id}>
                <TableCell className="font-medium text-[var(--color-fg)]">
                  <Link href={`/admin/cases/${item.id}`} className="hover:underline">
                    {item.code}
                  </Link>
                </TableCell>
                <TableCell className="text-[var(--color-fg-muted)]">{item.requesterUser?.name ?? "—"}</TableCell>
                <TableCell className="text-[var(--color-fg-muted)]">{item.department?.name ?? "—"}</TableCell>
                <TableCell className="text-[var(--color-fg-muted)]">
                  {item.requesterSignedOn ? new Date(item.requesterSignedOn).toLocaleDateString() : "—"}
                </TableCell>
                <TableCell className="text-right">
                  {canMarkPaid ? <MarkPaidButton id={item.id} queryKey={queryKey} /> : null}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </QueryBoundary>
  );
}

function PoQueue({ canMarkPaid }: { canMarkPaid: boolean }) {
  const queryKey = ["payment-queue", "po"];
  const query = useQuery({ queryKey, queryFn: () => apiFetch<PoQueueItem[]>("/payment-queue?type=po") });

  return (
    <QueryBoundary query={query} empty={(data) => data.length === 0}>
      {(items) => (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Vendor</TableHead>
              <TableHead>Amount</TableHead>
              <TableHead>Case</TableHead>
              <TableHead>Signed</TableHead>
              <TableHead />
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.map((item) => (
              <TableRow key={item.id}>
                <TableCell className="font-medium text-[var(--color-fg)]">{item.vendor.name}</TableCell>
                <TableCell className="text-[var(--color-fg-muted)]">{formatCurrency(item.amount, item.currency)}</TableCell>
                <TableCell className="text-[var(--color-fg-muted)]">
                  {item.caseFile ? (
                    <Link href={`/admin/cases/${item.caseFile.id}`} className="hover:underline">
                      {item.caseFile.code}
                    </Link>
                  ) : (
                    "—"
                  )}
                </TableCell>
                <TableCell className="text-[var(--color-fg-muted)]">
                  {item.requesterSignedOn ? new Date(item.requesterSignedOn).toLocaleDateString() : "—"}
                </TableCell>
                <TableCell className="text-right">
                  {canMarkPaid ? <MarkPaidButton id={item.id} queryKey={queryKey} /> : null}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </QueryBoundary>
  );
}

export default function PaymentQueuePage() {
  const admin = useAdmin();
  const canMarkPaid = admin.status === "ready" && (admin.me.user.role === "admin" || admin.me.user.role === "manager");

  return (
    <div>
      <PageHeader
        title="Payment queue"
        description={canMarkPaid ? "Cases and purchase orders signed and ready for payment." : "Cases and purchase orders signed and ready for payment. Only a manager or admin can mark items paid."}
      />
      <Tabs defaultValue="expense">
        <TabsList>
          <TabsTrigger value="expense">Expenses</TabsTrigger>
          <TabsTrigger value="po">Purchase orders</TabsTrigger>
        </TabsList>
        <TabsContent value="expense">
          <ExpenseQueue canMarkPaid={canMarkPaid} />
        </TabsContent>
        <TabsContent value="po">
          <PoQueue canMarkPaid={canMarkPaid} />
        </TabsContent>
      </Tabs>
    </div>
  );
}
