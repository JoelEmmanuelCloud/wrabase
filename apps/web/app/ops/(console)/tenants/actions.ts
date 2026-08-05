"use server";

import { revalidatePath } from "next/cache";
import { platformFetch } from "../../platform-api";

export async function provisionTenantAction(formData: FormData) {
  const name = String(formData.get("name") ?? "");
  const slug = String(formData.get("slug") ?? "");
  const baseCurrency = String(formData.get("baseCurrency") ?? "").trim();
  const sessionTimeoutMinutes = String(formData.get("sessionTimeoutMinutes") ?? "").trim();
  const authOrgId = String(formData.get("authOrgId") ?? "").trim();

  await platformFetch("/tenants", {
    method: "POST",
    body: JSON.stringify({
      name,
      slug,
      baseCurrency: baseCurrency || undefined,
      sessionTimeoutMinutes: sessionTimeoutMinutes ? Number(sessionTimeoutMinutes) : undefined,
      authOrgId: authOrgId || undefined,
    }),
  });

  revalidatePath("/ops/tenants");
}

export async function suspendTenantAction(tenantId: string) {
  await platformFetch(`/platform/tenants/${tenantId}/suspend`, { method: "POST" });
  revalidatePath("/ops/tenants");
}

export async function reactivateTenantAction(tenantId: string) {
  await platformFetch(`/platform/tenants/${tenantId}/reactivate`, { method: "POST" });
  revalidatePath("/ops/tenants");
}
