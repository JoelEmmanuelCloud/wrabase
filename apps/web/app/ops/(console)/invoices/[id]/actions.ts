"use server";

import { revalidatePath } from "next/cache";
import { platformFetch } from "../../../platform-api";

export async function collectInvoiceAction(invoiceId: string, formData: FormData) {
  await platformFetch(`/platform/invoices/${invoiceId}/collect`, {
    method: "POST",
    body: JSON.stringify({ email: String(formData.get("email") ?? "") }),
  });
  revalidatePath(`/ops/invoices/${invoiceId}`);
}

export async function initiateChargeAction(invoiceId: string, formData: FormData) {
  const callbackUrl = String(formData.get("callbackUrl") ?? "").trim();
  await platformFetch(`/platform/invoices/${invoiceId}/initiate-charge`, {
    method: "POST",
    body: JSON.stringify({ email: String(formData.get("email") ?? ""), callbackUrl: callbackUrl || undefined }),
  });
  revalidatePath(`/ops/invoices/${invoiceId}`);
}
