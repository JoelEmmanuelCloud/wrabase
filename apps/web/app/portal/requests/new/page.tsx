"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Plus, Trash, WarningCircle } from "@phosphor-icons/react/dist/ssr";
import { apiFetch, ApiError } from "@/lib/api";
import { usePortalData } from "../../use-portal-data";
import { PageHeader, StateBoundary } from "../../ui";

interface RequestTemplate {
  id: string;
  name: string;
  businessLine: string;
  memoType: string;
}

interface RequestLine {
  description: string;
  qtyRequested: string;
}

export default function NewRequestPage() {
  const router = useRouter();
  const templatesState = usePortalData<RequestTemplate[]>("/portal/request-templates");
  const [templateId, setTemplateId] = useState("");
  const [lines, setLines] = useState<RequestLine[]>([{ description: "", qtyRequested: "1" }]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function updateLine(index: number, patch: Partial<RequestLine>) {
    setLines((prev) => prev.map((line, i) => (i === index ? { ...line, ...patch } : line)));
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!templateId) {
      setError("Choose a request type.");
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      await apiFetch("/portal/requests", {
        method: "POST",
        body: JSON.stringify({
          templateId,
          requestLines: lines
            .filter((line) => line.description.trim().length > 0)
            .map((line) => ({ description: line.description, qtyRequested: Number(line.qtyRequested) || 0 })),
        }),
      });
      router.push("/portal/requests");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to submit request");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div>
      <Link href="/portal/requests" className="mb-6 inline-flex items-center gap-2 text-sm text-[var(--color-fg-muted)] hover:text-[var(--color-fg)]">
        <ArrowLeft size={16} aria-hidden />
        Back to requests
      </Link>
      <PageHeader title="New request" description="Submit a dispatch or service request." />

      <StateBoundary state={templatesState}>
        {(templates) => (
          <form onSubmit={submit} className="max-w-xl space-y-6">
            <label className="flex flex-col gap-1 text-sm">
              <span className="font-medium text-[var(--color-fg)]">Request type</span>
              <select
                value={templateId}
                onChange={(event) => setTemplateId(event.target.value)}
                className="rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-[var(--color-fg)]"
              >
                <option value="">Select a request type…</option>
                {templates.map((template) => (
                  <option key={template.id} value={template.id}>
                    {template.name}
                  </option>
                ))}
              </select>
            </label>

            <div className="space-y-3">
              <span className="text-sm font-medium text-[var(--color-fg)]">Items</span>
              {lines.map((line, index) => (
                <div key={index} className="flex items-center gap-2">
                  <input
                    type="text"
                    placeholder="Description"
                    value={line.description}
                    onChange={(event) => updateLine(index, { description: event.target.value })}
                    className="flex-1 rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-sm text-[var(--color-fg)]"
                  />
                  <input
                    type="number"
                    min="0"
                    placeholder="Qty"
                    value={line.qtyRequested}
                    onChange={(event) => updateLine(index, { qtyRequested: event.target.value })}
                    className="w-24 rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-sm text-[var(--color-fg)]"
                  />
                  <button
                    type="button"
                    onClick={() => setLines((prev) => prev.filter((_, i) => i !== index))}
                    className="p-2 text-[var(--color-fg-muted)] hover:text-red-500"
                    aria-label="Remove line"
                  >
                    <Trash size={16} aria-hidden />
                  </button>
                </div>
              ))}
              <button
                type="button"
                onClick={() => setLines((prev) => [...prev, { description: "", qtyRequested: "1" }])}
                className="inline-flex items-center gap-2 text-sm font-medium text-[var(--color-fg-muted)] hover:text-[var(--color-fg)]"
              >
                <Plus size={14} aria-hidden />
                Add item
              </button>
            </div>

            {error ? (
              <div className="flex items-center gap-2 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] px-4 py-3 text-sm text-red-500">
                <WarningCircle size={18} aria-hidden />
                {error}
              </div>
            ) : null}

            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-[var(--color-fg)] px-5 py-2.5 text-sm font-semibold text-[var(--color-bg)] transition hover:opacity-90 disabled:opacity-50"
            >
              {submitting ? "Submitting…" : "Submit request"}
            </button>
          </form>
        )}
      </StateBoundary>
    </div>
  );
}
