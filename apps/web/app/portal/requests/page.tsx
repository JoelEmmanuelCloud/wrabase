"use client";

import Link from "next/link";
import { Plus } from "@phosphor-icons/react/dist/ssr";
import { usePortalData } from "../use-portal-data";
import { Badge, PageHeader, StateBoundary, Table } from "../ui";

interface CaseFile {
  id: string;
  code: string;
  businessLine: string;
  memoType: string;
  state: "draft" | "in_progress" | "closed";
  createdAt: string;
  currentStage: { sequence: number; stageType: string } | null;
}

const STATE_TONE: Record<CaseFile["state"], "neutral" | "success" | "warning" | "danger"> = {
  draft: "neutral",
  in_progress: "warning",
  closed: "success",
};

export default function RequestsPage() {
  const state = usePortalData<CaseFile[]>("/portal/cases");

  return (
    <div>
      <PageHeader
        title="Requests"
        description="Requests you've submitted and their current status."
        action={
          <Link
            href="/portal/requests/new"
            className="inline-flex items-center gap-2 rounded-lg bg-[var(--color-fg)] px-4 py-2 text-sm font-semibold text-[var(--color-bg)] transition hover:opacity-90"
          >
            <Plus size={16} aria-hidden />
            New request
          </Link>
        }
      />
      <StateBoundary state={state} empty={(data) => data.length === 0}>
        {(cases) => (
          <Table>
            <thead className="bg-[var(--color-surface)] text-left text-xs uppercase tracking-wide text-[var(--color-fg-muted)]">
              <tr>
                <th className="px-4 py-3 font-medium">Reference</th>
                <th className="px-4 py-3 font-medium">Type</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium">Stage</th>
                <th className="px-4 py-3 font-medium">Submitted</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--color-border)]">
              {cases.map((caseFile) => (
                <tr key={caseFile.id} className="hover:bg-[var(--color-surface)]">
                  <td className="px-4 py-3 font-medium text-[var(--color-fg)]">{caseFile.code}</td>
                  <td className="px-4 py-3 text-[var(--color-fg-muted)]">
                    {caseFile.businessLine} · {caseFile.memoType.replace(/_/g, " ")}
                  </td>
                  <td className="px-4 py-3">
                    <Badge tone={STATE_TONE[caseFile.state]}>{caseFile.state.replace(/_/g, " ")}</Badge>
                  </td>
                  <td className="px-4 py-3 text-[var(--color-fg-muted)] capitalize">
                    {caseFile.currentStage?.stageType.replace(/_/g, " ") ?? "—"}
                  </td>
                  <td className="px-4 py-3 text-[var(--color-fg-muted)]">
                    {new Date(caseFile.createdAt).toLocaleDateString()}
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
