"use server";

import { revalidatePath } from "next/cache";
import { platformFetch } from "../../platform-api";

export async function recordShipmentUsageAction(formData: FormData) {
  await platformFetch("/platform/usage-events/shipment", {
    method: "POST",
    body: JSON.stringify({
      tenantId: String(formData.get("tenantId") ?? ""),
      caseFileId: String(formData.get("caseFileId") ?? ""),
    }),
  });
  revalidatePath("/ops/usage-events");
}

export async function recordStorageUsageAction(formData: FormData) {
  await platformFetch("/platform/usage-events/storage", {
    method: "POST",
    body: JSON.stringify({
      tenantId: String(formData.get("tenantId") ?? ""),
      year: Number(formData.get("year") ?? 0),
      month: Number(formData.get("month") ?? 0),
    }),
  });
  revalidatePath("/ops/usage-events");
}
