import "server-only";
import { API_URL, ApiError } from "@/lib/api";

export async function platformFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const key = process.env.PLATFORM_PROVISION_KEY;
  if (!key) {
    throw new Error("PLATFORM_PROVISION_KEY is not configured");
  }
  const response = await fetch(`${API_URL}${path}`, {
    ...init,
    cache: "no-store",
    headers: {
      "Content-Type": "application/json",
      "x-platform-key": key,
      ...init?.headers,
    },
  });

  if (!response.ok) {
    const body = await response.json().catch(() => ({ message: response.statusText }));
    throw new ApiError(response.status, body.message ?? "Request failed");
  }

  const text = await response.text();
  return (text ? JSON.parse(text) : null) as T;
}
