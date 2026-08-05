"use client";

import { useParams } from "next/navigation";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft } from "@phosphor-icons/react/dist/ssr";
import { apiFetch } from "@/lib/api";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { QueryBoundary } from "../../query-boundary";
import { useAdmin } from "../../admin-context";
import { EXPENSE_MEMO_TYPES, STATE_TONE } from "../constants";
import type { CaseDetail } from "./types";
import {
  AddFollowerDialog,
  ApproveDialog,
  BranchDialog,
  ForwardDialog,
  ReferenceInfoDialog,
  RequesterSignButton,
  ReturnDialog,
  UnfreezeApproveButton,
  UnfreezeRequestDialog,
} from "./actions";
import { CaseDocumentsCard, ExportToSharePointButton } from "./documents";

interface UserOption {
  id: string;
  name: string;
}

function formatCurrency(amount: string, currency: string) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency, maximumFractionDigits: 2 }).format(Number(amount));
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4 text-sm">
      <dt className="text-[var(--color-fg-muted)]">{label}</dt>
      <dd className="text-right text-[var(--color-fg)]">{value}</dd>
    </div>
  );
}

export default function CaseDetailPage() {
  const params = useParams<{ id: string }>();
  const admin = useAdmin();
  const query = useQuery({
    queryKey: ["case", params.id],
    queryFn: () => apiFetch<CaseDetail>(`/cases/${params.id}`),
  });
  const usersQuery = useQuery({ queryKey: ["users"], queryFn: () => apiFetch<UserOption[]>("/users") });

  return (
    <div>
      <Link href="/admin/cases" className="mb-6 inline-flex items-center gap-2 text-sm text-[var(--color-fg-muted)] hover:text-[var(--color-fg)]">
        <ArrowLeft size={16} aria-hidden />
        Back to cases
      </Link>

      <QueryBoundary query={query}>
        {(caseFile) => {
          const currentUserId = admin.status === "ready" ? admin.me.user.id : undefined;
          const isAdmin = admin.status === "ready" && admin.me.user.role === "admin";
          const isExpenseType = EXPENSE_MEMO_TYPES.includes(caseFile.memoType);
          const canAct = caseFile.state !== "closed" && caseFile.currentStage;
          const requiresBranch = Boolean(caseFile.currentStage?.branchCondition);
          const canRequesterSign =
            isExpenseType &&
            caseFile.requesterUserId === currentUserId &&
            Boolean(caseFile.managerSignedBy) &&
            !caseFile.requesterSignedBy;

          return (
            <div className="space-y-8">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="flex items-center gap-3">
                    <h1 className="text-2xl font-bold text-[var(--color-fg)]">{caseFile.code}</h1>
                    <Badge tone={STATE_TONE[caseFile.state]}>{caseFile.state.replace(/_/g, " ")}</Badge>
                    {caseFile.currentStage ? (
                      <Badge tone="neutral">Stage {caseFile.currentStage.sequence} · {caseFile.currentStage.stageType.replace(/_/g, " ")}</Badge>
                    ) : null}
                    {caseFile.budgetFrozen ? <Badge tone="danger">Budget frozen</Badge> : null}
                  </div>
                  <p className="mt-1 text-sm text-[var(--color-fg-muted)]">
                    {caseFile.businessLine} · {caseFile.memoType.replace(/_/g, " ")} · {caseFile.template.name}
                  </p>
                </div>
                <div className="flex flex-wrap items-start gap-2">
                  {canAct ? (
                    <>
                      {requiresBranch ? <BranchDialog caseId={caseFile.id} /> : <ApproveDialog caseId={caseFile.id} />}
                      <ReturnDialog caseFile={caseFile} />
                      <ForwardDialog caseId={caseFile.id} users={usersQuery.data ?? []} />
                    </>
                  ) : null}
                  {isAdmin ? <ExportToSharePointButton caseId={caseFile.id} /> : null}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                <div className="space-y-6 lg:col-span-2">
                  {caseFile.requestLines.length > 0 ? (
                    <Card>
                      <CardContent>
                        <p className="mb-3 text-sm font-medium text-[var(--color-fg-muted)]">Request lines</p>
                        <Table>
                          <TableHeader>
                            <TableRow>
                              <TableHead>Description</TableHead>
                              <TableHead>Requested</TableHead>
                              <TableHead>Used</TableHead>
                              <TableHead>Status</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {caseFile.requestLines.map((line) => (
                              <TableRow key={line.id}>
                                <TableCell className="text-[var(--color-fg)]">{line.description}</TableCell>
                                <TableCell className="text-[var(--color-fg-muted)]">{line.qtyRequested}</TableCell>
                                <TableCell className="text-[var(--color-fg-muted)]">{line.qtyUsed}</TableCell>
                                <TableCell>
                                  {line.retired ? <Badge tone="success">retired</Badge> : <Badge tone="neutral">open</Badge>}
                                </TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      </CardContent>
                    </Card>
                  ) : null}

                  {caseFile.consignmentDetails.length > 0 ? (
                    <Card>
                      <CardContent>
                        <p className="mb-3 text-sm font-medium text-[var(--color-fg-muted)]">Consignment detail</p>
                        <pre className="overflow-x-auto rounded-lg bg-[var(--color-surface-raised)] p-4 text-xs text-[var(--color-fg)]">
                          {JSON.stringify(caseFile.consignmentDetails[0].detail, null, 2)}
                        </pre>
                      </CardContent>
                    </Card>
                  ) : null}

                  {caseFile.workInstructions.length > 0 ? (
                    <Card>
                      <CardContent>
                        <p className="mb-3 text-sm font-medium text-[var(--color-fg-muted)]">Work instructions</p>
                        {caseFile.workInstructions.map((wi) => (
                          <div key={wi.id} className="mb-4 last:mb-0">
                            <div className="flex items-center justify-between text-sm">
                              <span className="font-medium text-[var(--color-fg)]">{wi.description}</span>
                              <span className="text-[var(--color-fg-muted)]">{wi.workOrderCode ?? "—"}</span>
                            </div>
                            <ul className="mt-2 divide-y divide-[var(--color-border)]">
                              {wi.lines.map((line) => (
                                <li key={line.id} className="flex justify-between py-1.5 text-sm">
                                  <span className="text-[var(--color-fg-muted)]">{line.item}</span>
                                  <span className="text-[var(--color-fg)]">{line.workPrice}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        ))}
                      </CardContent>
                    </Card>
                  ) : null}

                  {caseFile.purchaseOrders.length + caseFile.saleOrders.length + caseFile.invoices.length > 0 ? (
                    <Card>
                      <CardContent>
                        <p className="mb-3 text-sm font-medium text-[var(--color-fg-muted)]">Linked commercial documents</p>
                        <ul className="divide-y divide-[var(--color-border)] text-sm">
                          {caseFile.purchaseOrders.map((po) => (
                            <li key={po.id} className="flex justify-between py-1.5">
                              <span className="text-[var(--color-fg)]">Purchase order</span>
                              <span className="text-[var(--color-fg-muted)]">
                                {formatCurrency(po.amount, po.currency)} · {po.state}
                              </span>
                            </li>
                          ))}
                          {caseFile.saleOrders.map((so) => (
                            <li key={so.id} className="flex justify-between py-1.5">
                              <span className="text-[var(--color-fg)]">Sale order</span>
                              <span className="text-[var(--color-fg-muted)]">
                                {formatCurrency(so.amount, so.currency)} · {so.state}
                              </span>
                            </li>
                          ))}
                          {caseFile.invoices.map((invoice) => (
                            <li key={invoice.id} className="flex justify-between py-1.5">
                              <span className="text-[var(--color-fg)]">Invoice</span>
                              <span className="text-[var(--color-fg-muted)]">
                                {formatCurrency(invoice.amount, invoice.currency)} · {invoice.state}
                              </span>
                            </li>
                          ))}
                        </ul>
                      </CardContent>
                    </Card>
                  ) : null}

                  {caseFile.attachments.length > 0 ? (
                    <Card>
                      <CardContent>
                        <p className="mb-3 text-sm font-medium text-[var(--color-fg-muted)]">Attachments</p>
                        <ul className="divide-y divide-[var(--color-border)] text-sm">
                          {caseFile.attachments.map((attachment) => (
                            <li key={attachment.id} className="flex justify-between py-1.5">
                              <span className="text-[var(--color-fg)]">{attachment.fileName}</span>
                              <span className="text-[var(--color-fg-muted)]">
                                {attachment.uploadedByUser.name} · {new Date(attachment.uploadedAt).toLocaleDateString()}
                              </span>
                            </li>
                          ))}
                        </ul>
                      </CardContent>
                    </Card>
                  ) : null}

                  <CaseDocumentsCard
                    caseId={caseFile.id}
                    workInstructions={caseFile.workInstructions}
                    purchaseOrders={caseFile.purchaseOrders}
                  />

                  <Card>
                    <CardContent>
                      <p className="mb-3 text-sm font-medium text-[var(--color-fg-muted)]">History</p>
                      <ul className="space-y-3">
                        {[...caseFile.stageInstances.map((instance) => ({
                          id: instance.id,
                          date: instance.enteredAt,
                          text: `Entered stage ${instance.stage.sequence} (${instance.stage.stageType.replace(/_/g, " ")})`,
                          sub: instance.outcome
                            ? `${instance.outcome} by ${instance.actingUser?.name ?? "unknown"}${instance.comment ? ` — "${instance.comment}"` : ""}`
                            : "in progress",
                        })),
                        ...caseFile.routingEvents.map((event) => ({
                          id: event.id,
                          date: event.createdAt,
                          text: `${event.type.replace(/_/g, " ")} by ${event.actorUser.name}`,
                          sub: [event.targetUser?.name, event.targetStage ? `Stage ${event.targetStage.sequence}` : null, event.reason]
                            .filter(Boolean)
                            .join(" — "),
                        }))]
                          .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
                          .map((entry) => (
                            <li key={entry.id} className="text-sm">
                              <div className="flex items-center justify-between">
                                <span className="text-[var(--color-fg)]">{entry.text}</span>
                                <span className="text-xs text-[var(--color-fg-muted)]">{new Date(entry.date).toLocaleString()}</span>
                              </div>
                              {entry.sub ? <p className="text-xs text-[var(--color-fg-muted)]">{entry.sub}</p> : null}
                            </li>
                          ))}
                      </ul>
                    </CardContent>
                  </Card>
                </div>

                <div className="space-y-6">
                  <Card>
                    <CardContent>
                      <p className="mb-3 text-sm font-medium text-[var(--color-fg-muted)]">Details</p>
                      <dl className="space-y-2">
                        <DetailRow label="Requester" value={caseFile.requesterUser?.name ?? (caseFile.originatedByPortal ? "Portal customer" : "—")} />
                        <DetailRow label="Department" value={caseFile.department?.name ?? "—"} />
                        <DetailRow label="Branch" value={caseFile.branch?.name ?? "—"} />
                        <DetailRow label="Customer" value={caseFile.tenantCustomer?.name ?? "—"} />
                        <DetailRow label="Created" value={new Date(caseFile.createdAt).toLocaleDateString()} />
                      </dl>
                      <div className="mt-3">
                        <ReferenceInfoDialog caseFile={caseFile} />
                      </div>
                    </CardContent>
                  </Card>

                  {isExpenseType ? (
                    <Card>
                      <CardContent>
                        <p className="mb-3 text-sm font-medium text-[var(--color-fg-muted)]">Signatures</p>
                        <dl className="space-y-2">
                          <DetailRow label="Manager" value={caseFile.managerSignedBy ? new Date(caseFile.managerSignedOn!).toLocaleDateString() : "Pending"} />
                          <DetailRow label="Requester" value={caseFile.requesterSignedBy ? new Date(caseFile.requesterSignedOn!).toLocaleDateString() : "Pending"} />
                          <DetailRow label="Ready for payment" value={caseFile.readyForPayment ? "Yes" : "No"} />
                        </dl>
                        {canRequesterSign ? (
                          <div className="mt-3">
                            <RequesterSignButton caseId={caseFile.id} />
                          </div>
                        ) : null}
                      </CardContent>
                    </Card>
                  ) : null}

                  {caseFile.budgetFrozen ? (
                    <Card>
                      <CardContent>
                        <p className="mb-3 text-sm font-medium text-[var(--color-fg-muted)]">Budget</p>
                        <p className="text-sm text-[var(--color-fg)]">Frozen</p>
                        {caseFile.budgetUnfreezeReason ? (
                          <>
                            <p className="mt-1 text-xs text-[var(--color-fg-muted)]">Unfreeze requested: {caseFile.budgetUnfreezeReason}</p>
                            <div className="mt-3">
                              <UnfreezeApproveButton caseId={caseFile.id} />
                            </div>
                          </>
                        ) : (
                          <div className="mt-3">
                            <UnfreezeRequestDialog caseId={caseFile.id} />
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  ) : null}

                  <Card>
                    <CardContent>
                      <div className="mb-3 flex items-center justify-between">
                        <p className="text-sm font-medium text-[var(--color-fg-muted)]">Followers</p>
                        <AddFollowerDialog caseId={caseFile.id} users={usersQuery.data ?? []} />
                      </div>
                      {caseFile.followers.length === 0 ? (
                        <p className="text-sm text-[var(--color-fg-muted)]">No followers yet.</p>
                      ) : (
                        <ul className="space-y-1">
                          {caseFile.followers.map((follower) => (
                            <li key={follower.id} className="text-sm text-[var(--color-fg)]">
                              {follower.user.name}
                            </li>
                          ))}
                        </ul>
                      )}
                    </CardContent>
                  </Card>

                  {caseFile.childCases.length > 0 ? (
                    <Card>
                      <CardContent>
                        <p className="mb-3 text-sm font-medium text-[var(--color-fg-muted)]">Child cases</p>
                        <ul className="space-y-1">
                          {caseFile.childCases.map((child) => (
                            <li key={child.id}>
                              <Link href={`/admin/cases/${child.id}`} className="text-sm text-[var(--color-fg)] hover:underline">
                                {child.code}
                              </Link>
                            </li>
                          ))}
                        </ul>
                      </CardContent>
                    </Card>
                  ) : null}
                </div>
              </div>
            </div>
          );
        }}
      </QueryBoundary>
    </div>
  );
}
