"use client";

import { useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { ArrowLeft, Plus } from "@phosphor-icons/react/dist/ssr";
import { apiFetch, ApiError } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { QueryBoundary } from "../../../query-boundary";
import { useAdmin } from "../../../admin-context";
import { CLEARANCE_STAGES, CLEARANCE_STAGE_LABEL, CLEARANCE_STAGE_TONE } from "../constants";

interface UserRef {
  id: string;
  name: string;
}

interface StageHistoryEntry {
  id: string;
  fromStage: string | null;
  toStage: string;
  changedAt: string;
  overrideReason: string | null;
  changedByUser: UserRef;
}

interface DebitNote {
  id: string;
  dnReference: string;
  amount: string;
  currency: string;
  draftDnIssuedDate: string | null;
  incorporationLetterReceivedDate: string | null;
  dnAssessmentReceivedDate: string | null;
  dnAdviceSentDate: string | null;
  dnPaidDate: string | null;
  notes: string | null;
}

interface StatusRemark {
  id: string;
  remark: string;
  remarkAt: string;
  user: UserRef;
}

interface ClearanceDetail {
  id: string;
  afsNumber: string;
  shippingFileNumber: string | null;
  poNumber: string | null;
  awbBlNumber: string;
  pieceCount: number | null;
  containerCount20: number;
  containerCount40: number;
  weightKg: string | null;
  modeOfTransport: string;
  deliveryLocation: string | null;
  stage: (typeof CLEARANCE_STAGES)[number];
  dateAfsReceived: string | null;
  datePreRelease: string | null;
  dateIdecIssued: string | null;
  dateExamination: string | null;
  dateDelivered: string | null;
  caseFile: { id: string; code: string };
  coordinator: UserRef | null;
  stageHistory: StageHistoryEntry[];
  debitNotes: DebitNote[];
  statusRemarks: StatusRemark[];
}

const STAGE_DATE_FIELD: Record<(typeof CLEARANCE_STAGES)[number], keyof ClearanceDetail> = {
  afs_received: "dateAfsReceived",
  pre_release: "datePreRelease",
  idec_issued: "dateIdecIssued",
  examination: "dateExamination",
  delivered: "dateDelivered",
};

function useInvalidateClearance(id: string) {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: ["shipment-clearance", id] });
}

function AdvanceStageButton({ clearanceId }: { clearanceId: string }) {
  const invalidate = useInvalidateClearance(clearanceId);
  const [loading, setLoading] = useState(false);
  const [error, setErrorMsg] = useState<string | null>(null);

  const onClick = async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      await apiFetch(`/shipment-clearances/${clearanceId}/advance-stage`, { method: "POST" });
      await invalidate();
    } catch (error) {
      setErrorMsg(error instanceof ApiError ? error.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col items-end gap-1">
      <Button onClick={onClick} disabled={loading}>
        {loading ? "Advancing…" : "Advance stage"}
      </Button>
      {error ? <span className="text-xs text-red-500">{error}</span> : null}
    </div>
  );
}

const overrideSchema = z.object({ reason: z.string().min(1).max(2000) });
type OverrideValues = z.infer<typeof overrideSchema>;

function MarkDeliveredOverrideDialog({ clearanceId }: { clearanceId: string }) {
  const [open, setOpen] = useState(false);
  const invalidate = useInvalidateClearance(clearanceId);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
    setError,
  } = useForm<OverrideValues>({ resolver: zodResolver(overrideSchema) });

  const onSubmit = async (values: OverrideValues) => {
    try {
      await apiFetch(`/shipment-clearances/${clearanceId}/mark-delivered-override`, { method: "POST", body: JSON.stringify(values) });
      await invalidate();
      setOpen(false);
      reset();
    } catch (error) {
      setError("root", { message: error instanceof ApiError ? error.message : "Something went wrong" });
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="secondary">Mark delivered (override)</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Mark delivered (override)</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="reason">Reason</Label>
            <Input id="reason" {...register("reason")} />
            {errors.reason ? <p className="text-xs text-red-500">{errors.reason.message}</p> : null}
          </div>
          {errors.root ? <p className="text-xs text-red-500">{errors.root.message}</p> : null}
          <DialogFooter>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? "Marking…" : "Mark delivered"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

const correctSchema = z.object({
  stage: z.enum(CLEARANCE_STAGES),
  newDate: z.string().min(1),
  reason: z.string().min(1).max(2000),
});
type CorrectValues = z.infer<typeof correctSchema>;

function CorrectStageDateDialog({ clearanceId }: { clearanceId: string }) {
  const [open, setOpen] = useState(false);
  const invalidate = useInvalidateClearance(clearanceId);
  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
    setError,
  } = useForm<CorrectValues>({ resolver: zodResolver(correctSchema), defaultValues: { stage: "afs_received" } });

  const onSubmit = async (values: CorrectValues) => {
    try {
      await apiFetch(`/shipment-clearances/${clearanceId}/correct-stage-date`, { method: "POST", body: JSON.stringify(values) });
      await invalidate();
      setOpen(false);
      reset();
    } catch (error) {
      setError("root", { message: error instanceof ApiError ? error.message : "Something went wrong" });
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="secondary">Correct stage date</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Correct stage date</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-1.5">
            <Label>Stage</Label>
            <Controller
              control={control}
              name="stage"
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {CLEARANCE_STAGES.map((s) => (
                      <SelectItem key={s} value={s}>
                        {CLEARANCE_STAGE_LABEL[s]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="newDate">New date</Label>
            <Input id="newDate" type="date" {...register("newDate")} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="reason">Reason</Label>
            <Input id="reason" {...register("reason")} />
            {errors.reason ? <p className="text-xs text-red-500">{errors.reason.message}</p> : null}
          </div>
          {errors.root ? <p className="text-xs text-red-500">{errors.root.message}</p> : null}
          <DialogFooter>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? "Saving…" : "Save correction"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

const remarkSchema = z.object({ remark: z.string().min(1).max(2000) });
type RemarkValues = z.infer<typeof remarkSchema>;

function AddRemarkDialog({ clearanceId }: { clearanceId: string }) {
  const [open, setOpen] = useState(false);
  const invalidate = useInvalidateClearance(clearanceId);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
    setError,
  } = useForm<RemarkValues>({ resolver: zodResolver(remarkSchema) });

  const onSubmit = async (values: RemarkValues) => {
    try {
      await apiFetch(`/shipment-clearances/${clearanceId}/remarks`, { method: "POST", body: JSON.stringify(values) });
      await invalidate();
      setOpen(false);
      reset();
    } catch (error) {
      setError("root", { message: error instanceof ApiError ? error.message : "Something went wrong" });
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" variant="secondary">
          <Plus size={14} aria-hidden />
          Add remark
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add remark</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="remark">Remark</Label>
            <Input id="remark" {...register("remark")} />
            {errors.remark ? <p className="text-xs text-red-500">{errors.remark.message}</p> : null}
          </div>
          {errors.root ? <p className="text-xs text-red-500">{errors.root.message}</p> : null}
          <DialogFooter>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? "Adding…" : "Add"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

const debitNoteSchema = z.object({
  dnReference: z.string().min(1).max(100),
  amount: z.number().min(0),
  currency: z.string().length(3),
  draftDnIssuedDate: z.string().optional(),
  incorporationLetterReceivedDate: z.string().optional(),
  dnAssessmentReceivedDate: z.string().optional(),
  dnAdviceSentDate: z.string().optional(),
  dnPaidDate: z.string().optional(),
  notes: z.string().optional(),
});
type DebitNoteValues = z.infer<typeof debitNoteSchema>;

function CreateDebitNoteDialog({ clearanceId }: { clearanceId: string }) {
  const [open, setOpen] = useState(false);
  const invalidate = useInvalidateClearance(clearanceId);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
    setError,
  } = useForm<DebitNoteValues>({ resolver: zodResolver(debitNoteSchema), defaultValues: { currency: "NGN" } });

  const onSubmit = async (values: DebitNoteValues) => {
    try {
      await apiFetch(`/shipment-clearances/${clearanceId}/debit-notes`, { method: "POST", body: JSON.stringify(values) });
      await invalidate();
      setOpen(false);
      reset();
    } catch (error) {
      setError("root", { message: error instanceof ApiError ? error.message : "Something went wrong" });
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) reset();
      }}
    >
      <DialogTrigger asChild>
        <Button size="sm" variant="secondary">
          <Plus size={14} aria-hidden />
          New debit note
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>New debit note</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="max-h-[60vh] space-y-4 overflow-y-auto pr-1">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="dnReference">DN reference</Label>
              <Input id="dnReference" {...register("dnReference")} />
              {errors.dnReference ? <p className="text-xs text-red-500">{errors.dnReference.message}</p> : null}
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1.5">
                <Label htmlFor="currency">Currency</Label>
                <Input id="currency" {...register("currency")} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="amount">Amount</Label>
                <Input id="amount" type="number" step="0.01" {...register("amount", { valueAsNumber: true })} />
              </div>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="draftDnIssuedDate">Draft DN issued</Label>
              <Input id="draftDnIssuedDate" type="date" {...register("draftDnIssuedDate")} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="incorporationLetterReceivedDate">Incorporation letter received</Label>
              <Input id="incorporationLetterReceivedDate" type="date" {...register("incorporationLetterReceivedDate")} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="dnAssessmentReceivedDate">Assessment received</Label>
              <Input id="dnAssessmentReceivedDate" type="date" {...register("dnAssessmentReceivedDate")} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="dnAdviceSentDate">Advice sent</Label>
              <Input id="dnAdviceSentDate" type="date" {...register("dnAdviceSentDate")} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="dnPaidDate">Paid</Label>
              <Input id="dnPaidDate" type="date" {...register("dnPaidDate")} />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="notes">Notes (optional)</Label>
            <Input id="notes" {...register("notes")} />
          </div>
          {errors.root ? <p className="text-xs text-red-500">{errors.root.message}</p> : null}
          <DialogFooter>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? "Creating…" : "Create"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export default function ShipmentClearanceDetailPage() {
  const params = useParams<{ id: string }>();
  const admin = useAdmin();
  const query = useQuery({
    queryKey: ["shipment-clearance", params.id],
    queryFn: () => apiFetch<ClearanceDetail>(`/shipment-clearances/${params.id}`),
  });

  return (
    <div>
      <Link
        href="/admin/warehousing/shipment-clearances"
        className="mb-6 inline-flex items-center gap-2 text-sm text-[var(--color-fg-muted)] hover:text-[var(--color-fg)]"
      >
        <ArrowLeft size={16} aria-hidden />
        Back to shipment clearances
      </Link>

      <QueryBoundary query={query}>
        {(clearance) => {
          const isManagerOrAdmin = admin.status === "ready" && (admin.me.user.role === "manager" || admin.me.user.role === "admin");
          const examinationIndex = CLEARANCE_STAGES.indexOf("examination");
          const currentIndex = CLEARANCE_STAGES.indexOf(clearance.stage);

          return (
            <div className="space-y-6">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="flex items-center gap-3">
                    <h1 className="text-2xl font-bold text-[var(--color-fg)]">{clearance.afsNumber}</h1>
                    <Badge tone={CLEARANCE_STAGE_TONE[clearance.stage]}>{CLEARANCE_STAGE_LABEL[clearance.stage]}</Badge>
                  </div>
                  <p className="mt-1 text-sm text-[var(--color-fg-muted)]">
                    {clearance.modeOfTransport} · {clearance.awbBlNumber}
                    {clearance.deliveryLocation ? ` · ${clearance.deliveryLocation}` : ""}
                  </p>
                  <p className="mt-1 text-sm text-[var(--color-fg-muted)]">
                    Linked case:{" "}
                    <Link href={`/admin/cases/${clearance.caseFile.id}`} className="text-[var(--color-fg)] hover:underline">
                      {clearance.caseFile.code}
                    </Link>
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {clearance.stage !== "delivered" ? <AdvanceStageButton clearanceId={clearance.id} /> : null}
                  {currentIndex < examinationIndex ? <MarkDeliveredOverrideDialog clearanceId={clearance.id} /> : null}
                  {isManagerOrAdmin ? <CorrectStageDateDialog clearanceId={clearance.id} /> : null}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                <div className="space-y-6 lg:col-span-2">
                  <Card>
                    <CardContent>
                      <p className="mb-3 text-sm font-medium text-[var(--color-fg-muted)]">Stage timeline</p>
                      <ul className="space-y-2">
                        {CLEARANCE_STAGES.map((stage) => {
                          const date = clearance[STAGE_DATE_FIELD[stage]] as string | null;
                          return (
                            <li key={stage} className="flex items-center justify-between text-sm">
                              <span className={date ? "text-[var(--color-fg)]" : "text-[var(--color-fg-muted)]"}>
                                {CLEARANCE_STAGE_LABEL[stage]}
                              </span>
                              <span className="text-[var(--color-fg-muted)]">{date ? new Date(date).toLocaleDateString() : "Pending"}</span>
                            </li>
                          );
                        })}
                      </ul>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardContent>
                      <p className="mb-3 text-sm font-medium text-[var(--color-fg-muted)]">Stage history</p>
                      {clearance.stageHistory.length === 0 ? (
                        <p className="text-sm text-[var(--color-fg-muted)]">No history yet.</p>
                      ) : (
                        <ul className="space-y-3">
                          {clearance.stageHistory.map((entry) => (
                            <li key={entry.id} className="text-sm">
                              <div className="flex items-center justify-between">
                                <span className="text-[var(--color-fg)]">
                                  {entry.fromStage ? `${CLEARANCE_STAGE_LABEL[entry.fromStage as (typeof CLEARANCE_STAGES)[number]]} → ` : ""}
                                  {CLEARANCE_STAGE_LABEL[entry.toStage as (typeof CLEARANCE_STAGES)[number]]}
                                </span>
                                <span className="text-xs text-[var(--color-fg-muted)]">{new Date(entry.changedAt).toLocaleString()}</span>
                              </div>
                              <p className="text-xs text-[var(--color-fg-muted)]">
                                {entry.changedByUser.name}
                                {entry.overrideReason ? ` — "${entry.overrideReason}"` : ""}
                              </p>
                            </li>
                          ))}
                        </ul>
                      )}
                    </CardContent>
                  </Card>

                  <Card>
                    <CardContent>
                      <div className="mb-3 flex items-center justify-between">
                        <p className="text-sm font-medium text-[var(--color-fg-muted)]">Debit notes</p>
                        <CreateDebitNoteDialog clearanceId={clearance.id} />
                      </div>
                      {clearance.debitNotes.length === 0 ? (
                        <p className="text-sm text-[var(--color-fg-muted)]">No debit notes yet.</p>
                      ) : (
                        <Table>
                          <TableHeader>
                            <TableRow>
                              <TableHead>Reference</TableHead>
                              <TableHead>Amount</TableHead>
                              <TableHead>Paid</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {clearance.debitNotes.map((dn) => (
                              <TableRow key={dn.id}>
                                <TableCell className="text-[var(--color-fg)]">{dn.dnReference}</TableCell>
                                <TableCell className="text-[var(--color-fg-muted)]">
                                  {dn.amount} {dn.currency}
                                </TableCell>
                                <TableCell className="text-[var(--color-fg-muted)]">
                                  {dn.dnPaidDate ? new Date(dn.dnPaidDate).toLocaleDateString() : "—"}
                                </TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      )}
                    </CardContent>
                  </Card>
                </div>

                <div className="space-y-6">
                  <Card>
                    <CardContent>
                      <p className="mb-3 text-sm font-medium text-[var(--color-fg-muted)]">Details</p>
                      <dl className="space-y-2 text-sm">
                        <div className="flex justify-between gap-4">
                          <dt className="text-[var(--color-fg-muted)]">Shipping file no.</dt>
                          <dd className="text-right text-[var(--color-fg)]">{clearance.shippingFileNumber ?? "—"}</dd>
                        </div>
                        <div className="flex justify-between gap-4">
                          <dt className="text-[var(--color-fg-muted)]">PO number</dt>
                          <dd className="text-right text-[var(--color-fg)]">{clearance.poNumber ?? "—"}</dd>
                        </div>
                        <div className="flex justify-between gap-4">
                          <dt className="text-[var(--color-fg-muted)]">Coordinator</dt>
                          <dd className="text-right text-[var(--color-fg)]">{clearance.coordinator?.name ?? "—"}</dd>
                        </div>
                        <div className="flex justify-between gap-4">
                          <dt className="text-[var(--color-fg-muted)]">Pieces</dt>
                          <dd className="text-right text-[var(--color-fg)]">{clearance.pieceCount ?? "—"}</dd>
                        </div>
                        <div className="flex justify-between gap-4">
                          <dt className="text-[var(--color-fg-muted)]">Containers (20/40)</dt>
                          <dd className="text-right text-[var(--color-fg)]">
                            {clearance.containerCount20} / {clearance.containerCount40}
                          </dd>
                        </div>
                        <div className="flex justify-between gap-4">
                          <dt className="text-[var(--color-fg-muted)]">Weight</dt>
                          <dd className="text-right text-[var(--color-fg)]">{clearance.weightKg ? `${clearance.weightKg} kg` : "—"}</dd>
                        </div>
                      </dl>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardContent>
                      <div className="mb-3 flex items-center justify-between">
                        <p className="text-sm font-medium text-[var(--color-fg-muted)]">Remarks</p>
                        <AddRemarkDialog clearanceId={clearance.id} />
                      </div>
                      {clearance.statusRemarks.length === 0 ? (
                        <p className="text-sm text-[var(--color-fg-muted)]">No remarks yet.</p>
                      ) : (
                        <ul className="space-y-2">
                          {clearance.statusRemarks.map((remark) => (
                            <li key={remark.id} className="text-sm">
                              <p className="text-[var(--color-fg)]">{remark.remark}</p>
                              <p className="text-xs text-[var(--color-fg-muted)]">
                                {remark.user.name} · {new Date(remark.remarkAt).toLocaleString()}
                              </p>
                            </li>
                          ))}
                        </ul>
                      )}
                    </CardContent>
                  </Card>
                </div>
              </div>
            </div>
          );
        }}
      </QueryBoundary>
    </div>
  );
}
