"use client";

import { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { ArrowLeft, Plus } from "@phosphor-icons/react/dist/ssr";
import { apiFetch, ApiError } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PageHeader } from "../../../ui";
import { QueryBoundary } from "../../../query-boundary";
import { DOCUMENT_STATE_TONE, formatCurrency } from "../../constants";
import { SLA_TONE } from "../../../cases/constants";

interface AgreementCustomer {
  id: string;
  tenantCustomerId: string;
  tenantCustomer: { id: string; name: string };
}

interface AgreementConsumption {
  id: string;
  currency: string;
  committed: string;
  invoiced: string;
  paid: string;
  status: "green" | "yellow" | "red";
}

interface FrameAgreement {
  id: string;
  agreementNo: string;
  revisionNo: number;
  currency: string;
  budgetCeiling: string;
  status: "draft" | "active" | "closed";
  customers: AgreementCustomer[];
  consumptions: AgreementConsumption[];
}

interface OptionEntity {
  id: string;
  name: string;
}

function CreateRevisionDialog({ agreement, customers }: { agreement: FrameAgreement; customers: OptionEntity[] }) {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const queryClient = useQueryClient();
  const [selectedIds, setSelectedIds] = useState<string[]>(agreement.customers.map((c) => c.tenantCustomerId));
  const {
    register,
    handleSubmit,
    reset,
    formState: { isSubmitting, errors },
    setError,
  } = useForm<{ budgetCeiling?: number }>({ defaultValues: { budgetCeiling: Number(agreement.budgetCeiling) } });

  const toggleCustomer = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((cid) => cid !== id) : [...prev, id]));
  };

  const onSubmit = async (values: { budgetCeiling?: number }) => {
    try {
      const revision = await apiFetch<FrameAgreement>(`/frame-agreements/${agreement.id}/revisions`, {
        method: "POST",
        body: JSON.stringify({ budgetCeiling: values.budgetCeiling, tenantCustomerIds: selectedIds }),
      });
      await queryClient.invalidateQueries({ queryKey: ["frame-agreements"] });
      setOpen(false);
      reset();
      router.push(`/admin/finance/frame-agreements/${revision.id}`);
    } catch (error) {
      setError("root", { message: error instanceof ApiError ? error.message : "Something went wrong" });
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="secondary" size="sm">
          <Plus size={14} aria-hidden />
          New revision
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>New revision</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="budgetCeiling">Budget ceiling</Label>
            <Input id="budgetCeiling" type="number" step="0.01" {...register("budgetCeiling", { valueAsNumber: true })} />
          </div>
          <div className="space-y-1.5">
            <Label>Customers</Label>
            <div className="max-h-40 space-y-1.5 overflow-y-auto rounded-lg border border-[var(--color-border)] p-2">
              {customers.map((customer) => (
                <label key={customer.id} className="flex items-center gap-2 text-sm text-[var(--color-fg)]">
                  <input
                    type="checkbox"
                    checked={selectedIds.includes(customer.id)}
                    onChange={() => toggleCustomer(customer.id)}
                    className="h-4 w-4 rounded border-[var(--color-border)]"
                  />
                  {customer.name}
                </label>
              ))}
            </div>
          </div>
          {errors.root ? <p className="text-xs text-red-500">{errors.root.message}</p> : null}
          <DialogFooter>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? "Creating…" : "Create revision"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export default function FrameAgreementDetailPage() {
  const params = useParams<{ id: string }>();
  const query = useQuery({
    queryKey: ["frame-agreement", params.id],
    queryFn: () => apiFetch<FrameAgreement>(`/frame-agreements/${params.id}`),
  });
  const customersQuery = useQuery({ queryKey: ["tenant-customers"], queryFn: () => apiFetch<OptionEntity[]>("/tenant-customers") });

  return (
    <div>
      <Link href="/admin/finance/frame-agreements" className="mb-6 inline-flex items-center gap-2 text-sm text-[var(--color-fg-muted)] hover:text-[var(--color-fg)]">
        <ArrowLeft size={16} aria-hidden />
        Back to agreements
      </Link>

      <QueryBoundary query={query}>
        {(agreement) => (
          <>
            <PageHeader
              title={`${agreement.agreementNo} · rev ${agreement.revisionNo}`}
              description={formatCurrency(agreement.budgetCeiling, agreement.currency)}
              action={<CreateRevisionDialog agreement={agreement} customers={customersQuery.data ?? []} />}
            />

            <div className="mb-6 flex items-center gap-3">
              <Badge tone={DOCUMENT_STATE_TONE[agreement.status]}>{agreement.status}</Badge>
            </div>

            <Card className="mb-6 p-4">
              <h2 className="mb-3 text-sm font-semibold text-[var(--color-fg)]">Customers</h2>
              <div className="flex flex-wrap gap-2">
                {agreement.customers.map((c) => (
                  <Badge key={c.id} tone="neutral">
                    {c.tenantCustomer.name}
                  </Badge>
                ))}
              </div>
            </Card>

            <h2 className="mb-3 text-sm font-semibold text-[var(--color-fg)]">Consumption</h2>
            {agreement.consumptions.length === 0 ? (
              <p className="text-sm text-[var(--color-fg-muted)]">No consumption recorded yet.</p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Currency</TableHead>
                    <TableHead>Committed</TableHead>
                    <TableHead>Invoiced</TableHead>
                    <TableHead>Paid</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {agreement.consumptions.map((c) => (
                    <TableRow key={c.id}>
                      <TableCell className="font-medium text-[var(--color-fg)]">{c.currency}</TableCell>
                      <TableCell className="text-[var(--color-fg-muted)]">{formatCurrency(c.committed, c.currency)}</TableCell>
                      <TableCell className="text-[var(--color-fg-muted)]">{formatCurrency(c.invoiced, c.currency)}</TableCell>
                      <TableCell className="text-[var(--color-fg-muted)]">{formatCurrency(c.paid, c.currency)}</TableCell>
                      <TableCell>
                        <Badge tone={SLA_TONE[c.status]}>{c.status}</Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </>
        )}
      </QueryBoundary>
    </div>
  );
}
