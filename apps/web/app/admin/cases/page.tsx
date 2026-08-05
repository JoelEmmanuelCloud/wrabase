"use client";

import { useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { Plus } from "@phosphor-icons/react/dist/ssr";
import { apiFetch } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PageHeader } from "../ui";
import { QueryBoundary } from "../query-boundary";
import { BUSINESS_LINES, CASE_STATES, MEMO_TYPES, SLA_TONE, STATE_TONE } from "./constants";

interface CaseListItem {
  id: string;
  code: string;
  businessLine: string;
  memoType: string;
  state: "draft" | "in_progress" | "closed";
  createdAt: string;
  currentStage: { sequence: number; stageType: string } | null;
  slaStatus: "green" | "yellow" | "red" | null;
}

interface Filters {
  businessLine?: string;
  memoType?: string;
  state?: string;
}

function FilterSelect({
  value,
  onChange,
  placeholder,
  options,
}: {
  value?: string;
  onChange: (value: string | undefined) => void;
  placeholder: string;
  options: readonly string[];
}) {
  return (
    <Select value={value ?? "__all"} onValueChange={(v) => onChange(v === "__all" ? undefined : v)}>
      <SelectTrigger className="w-44">
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="__all">{placeholder}</SelectItem>
        {options.map((option) => (
          <SelectItem key={option} value={option}>
            {option.replace(/_/g, " ")}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

export default function CasesPage() {
  const [filters, setFilters] = useState<Filters>({});

  const params = new URLSearchParams();
  if (filters.businessLine) params.set("businessLine", filters.businessLine);
  if (filters.memoType) params.set("memoType", filters.memoType);
  if (filters.state) params.set("state", filters.state);
  const queryString = params.toString();

  const query = useQuery({
    queryKey: ["cases", filters],
    queryFn: () => apiFetch<CaseListItem[]>(`/cases${queryString ? `?${queryString}` : ""}`),
  });

  return (
    <div>
      <PageHeader
        title="Cases"
        description="Requests moving through your workflow templates."
        action={
          <Link href="/admin/cases/new">
            <Button>
              <Plus size={16} aria-hidden />
              New case
            </Button>
          </Link>
        }
      />

      <div className="mb-6 flex flex-wrap gap-3">
        <FilterSelect
          value={filters.businessLine}
          onChange={(v) => setFilters((f) => ({ ...f, businessLine: v }))}
          placeholder="Business line"
          options={BUSINESS_LINES}
        />
        <FilterSelect
          value={filters.memoType}
          onChange={(v) => setFilters((f) => ({ ...f, memoType: v }))}
          placeholder="Type"
          options={MEMO_TYPES}
        />
        <FilterSelect
          value={filters.state}
          onChange={(v) => setFilters((f) => ({ ...f, state: v }))}
          placeholder="State"
          options={CASE_STATES}
        />
      </div>

      <QueryBoundary query={query} empty={(data) => data.length === 0}>
        {(cases) => (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Code</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>State</TableHead>
                <TableHead>Stage</TableHead>
                <TableHead>SLA</TableHead>
                <TableHead>Created</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {cases.map((caseFile) => (
                <TableRow key={caseFile.id}>
                  <TableCell>
                    <Link href={`/admin/cases/${caseFile.id}`} className="font-medium text-[var(--color-fg)] hover:underline">
                      {caseFile.code}
                    </Link>
                  </TableCell>
                  <TableCell className="text-[var(--color-fg-muted)]">
                    {caseFile.businessLine} · {caseFile.memoType.replace(/_/g, " ")}
                  </TableCell>
                  <TableCell>
                    <Badge tone={STATE_TONE[caseFile.state]}>{caseFile.state.replace(/_/g, " ")}</Badge>
                  </TableCell>
                  <TableCell className="text-[var(--color-fg-muted)] capitalize">
                    {caseFile.currentStage?.stageType.replace(/_/g, " ") ?? "—"}
                  </TableCell>
                  <TableCell>
                    {caseFile.slaStatus ? <Badge tone={SLA_TONE[caseFile.slaStatus]}>{caseFile.slaStatus}</Badge> : "—"}
                  </TableCell>
                  <TableCell className="text-[var(--color-fg-muted)]">
                    {new Date(caseFile.createdAt).toLocaleDateString()}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </QueryBoundary>
    </div>
  );
}
