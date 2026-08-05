"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { apiFetch, ApiError } from "@/lib/api";
import { PageHeader } from "../../ui";

interface ExportFile {
  fileName: string;
  content: string;
}

function toDateInputValue(date: Date) {
  return date.toISOString().slice(0, 10);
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

function ExportButton({ label, path, from, to }: { label: string; path: string; from: string; to: string }) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onClick = async () => {
    setPending(true);
    setError(null);
    try {
      const file = await apiFetch<ExportFile>(`/accounting-export/${path}?from=${from}&to=${to}`);
      downloadCsv(file.fileName, file.content);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Something went wrong");
    } finally {
      setPending(false);
    }
  };

  return (
    <Card className="p-4">
      <p className="mb-3 font-medium text-[var(--color-fg)]">{label}</p>
      <Button size="sm" disabled={pending} onClick={onClick}>
        {pending ? "Exporting…" : "Download CSV"}
      </Button>
      {error ? <p className="mt-2 text-xs text-red-500">{error}</p> : null}
    </Card>
  );
}

export default function AccountingExportPage() {
  const now = new Date();
  const monthAgo = new Date(now);
  monthAgo.setUTCMonth(monthAgo.getUTCMonth() - 1);

  const [from, setFrom] = useState(toDateInputValue(monthAgo));
  const [to, setTo] = useState(toDateInputValue(now));

  return (
    <div>
      <PageHeader
        title="Accounting export"
        description="Raw transaction CSVs for posted invoices, bills, and payments, for import into your accounting system."
      />

      <div className="mb-6 flex flex-wrap items-end gap-3">
        <div className="space-y-1.5">
          <Label>From</Label>
          <Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
        </div>
        <div className="space-y-1.5">
          <Label>To</Label>
          <Input type="date" value={to} onChange={(e) => setTo(e.target.value)} />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <ExportButton label="Invoices (revenue)" path="invoices" from={from} to={to} />
        <ExportButton label="Bills (cost)" path="bills" from={from} to={to} />
        <ExportButton label="Payments" path="payments" from={from} to={to} />
      </div>
    </div>
  );
}
