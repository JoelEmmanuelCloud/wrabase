"use server";

import { revalidatePath } from "next/cache";
import { platformFetch } from "../../platform-api";

export async function createSupportGrantAction(formData: FormData) {
  await platformFetch("/support-grants", {
    method: "POST",
    body: JSON.stringify({
      tenantId: String(formData.get("tenantId") ?? ""),
      platformUser: String(formData.get("platformUser") ?? ""),
      reason: String(formData.get("reason") ?? ""),
      expiresAt: String(formData.get("expiresAt") ?? ""),
    }),
  });
  revalidatePath("/ops/support-grants");
}

export async function revokeSupportGrantAction(grantId: string) {
  await platformFetch(`/support-grants/${grantId}`, { method: "DELETE" });
  revalidatePath("/ops/support-grants");
}
