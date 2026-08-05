"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { platformFetch } from "../../platform-api";

interface BillingRunResult {
  invoice: { id: string };
}

export async function runBillingAction(formData: FormData) {
  const result = await platformFetch<BillingRunResult>("/platform/billing-runs", {
    method: "POST",
    body: JSON.stringify({
      tenantId: String(formData.get("tenantId") ?? ""),
      periodStart: String(formData.get("periodStart") ?? ""),
      periodEnd: String(formData.get("periodEnd") ?? ""),
    }),
  });

  revalidatePath("/ops/invoices");
  redirect(`/ops/invoices/${result.invoice.id}`);
}
