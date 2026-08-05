"use client";

import { useState } from "react";
import { DownloadSimple, Spinner } from "@phosphor-icons/react/dist/ssr";
import { apiFetch, ApiError } from "@/lib/api";
import { usePortalData } from "../use-portal-data";
import { Badge, PageHeader, StateBoundary, Table } from "../ui";

interface PortalDocument {
  id: string;
  kind: "uploaded" | "generated";
  fileName: string;
  category: string;
  caseFile: { id: string; code: string } | null;
  date: string;
}

export default function DocumentsPage() {
  const state = usePortalData<PortalDocument[]>("/portal/documents");
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function download(doc: PortalDocument) {
    setDownloadingId(doc.id);
    setError(null);
    try {
      const result = await apiFetch<{ url: string }>(`/portal/documents/${encodeURIComponent(doc.id)}/download`);
      window.open(result.url, "_blank", "noopener,noreferrer");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to get download link");
    } finally {
      setDownloadingId(null);
    }
  }

  return (
    <div>
      <PageHeader title="Documents" description="Waybills, gate passes, and files shared with you." />
      {error ? <p className="mb-4 text-sm text-red-500">{error}</p> : null}
      <StateBoundary state={state} empty={(data) => data.length === 0}>
        {(documents) => (
          <Table>
            <thead className="bg-[var(--color-surface)] text-left text-xs uppercase tracking-wide text-[var(--color-fg-muted)]">
              <tr>
                <th className="px-4 py-3 font-medium">File</th>
                <th className="px-4 py-3 font-medium">Type</th>
                <th className="px-4 py-3 font-medium">Case</th>
                <th className="px-4 py-3 font-medium">Date</th>
                <th className="px-4 py-3 font-medium" />
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--color-border)]">
              {documents.map((doc) => (
                <tr key={doc.id} className="hover:bg-[var(--color-surface)]">
                  <td className="px-4 py-3 font-medium text-[var(--color-fg)]">{doc.fileName}</td>
                  <td className="px-4 py-3">
                    <Badge tone="neutral">{doc.category.replace(/_/g, " ")}</Badge>
                  </td>
                  <td className="px-4 py-3 text-[var(--color-fg-muted)]">{doc.caseFile?.code ?? "—"}</td>
                  <td className="px-4 py-3 text-[var(--color-fg-muted)]">{new Date(doc.date).toLocaleDateString()}</td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => download(doc)}
                      disabled={downloadingId === doc.id}
                      className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--color-fg-muted)] hover:text-[var(--color-fg)] disabled:opacity-50"
                    >
                      {downloadingId === doc.id ? (
                        <Spinner size={14} className="animate-spin" aria-hidden />
                      ) : (
                        <DownloadSimple size={14} aria-hidden />
                      )}
                      Download
                    </button>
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
