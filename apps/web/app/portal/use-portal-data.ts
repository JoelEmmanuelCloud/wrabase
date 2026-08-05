"use client";

import { useCallback, useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";

type DataState<T> =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "ready"; data: T };

export function usePortalData<T>(path: string | null): DataState<T> & { reload: () => void } {
  const [state, setState] = useState<DataState<T>>({ status: "loading" });
  const [nonce, setNonce] = useState(0);

  const reload = useCallback(() => setNonce((n) => n + 1), []);

  useEffect(() => {
    if (!path) {
      return;
    }
    let cancelled = false;
    setState({ status: "loading" });

    apiFetch<T>(path)
      .then((data) => {
        if (!cancelled) {
          setState({ status: "ready", data });
        }
      })
      .catch((error: Error) => {
        if (!cancelled) {
          setState({ status: "error", message: error.message });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [path, nonce]);

  return { ...state, reload } as DataState<T> & { reload: () => void };
}
