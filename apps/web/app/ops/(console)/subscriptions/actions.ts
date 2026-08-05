"use server";

import { revalidatePath } from "next/cache";
import { platformFetch } from "../../platform-api";

export async function createSubscriptionAction(formData: FormData) {
  const paymentAuthorizationRef = String(formData.get("paymentAuthorizationRef") ?? "").trim();

  await platformFetch("/platform/subscriptions", {
    method: "POST",
    body: JSON.stringify({
      tenantId: String(formData.get("tenantId") ?? ""),
      planId: String(formData.get("planId") ?? ""),
      cycleAnchor: String(formData.get("cycleAnchor") ?? ""),
      paymentAuthorizationRef: paymentAuthorizationRef || undefined,
    }),
  });

  revalidatePath("/ops/subscriptions");
}
