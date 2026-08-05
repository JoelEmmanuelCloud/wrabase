"use client";

import { useState } from "react";
import { useQueryClient, type QueryKey } from "@tanstack/react-query";
import { apiFetch, ApiError } from "@/lib/api";

export function useDocumentAction(queryKey: QueryKey) {
  const queryClient = useQueryClient();
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const run = async (path: string, options?: { method?: string; body?: unknown; rowId?: string }) => {
    setPendingId(options?.rowId ?? path);
    setError(null);
    try {
      await apiFetch(path, {
        method: options?.method ?? "POST",
        body: options?.body !== undefined ? JSON.stringify(options.body) : undefined,
      });
      await queryClient.invalidateQueries({ queryKey });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Something went wrong");
    } finally {
      setPendingId(null);
    }
  };

  return { run, pendingId, error };
}
