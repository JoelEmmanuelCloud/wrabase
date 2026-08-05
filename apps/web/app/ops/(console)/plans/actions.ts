"use server";

import { revalidatePath } from "next/cache";
import { platformFetch } from "../../platform-api";

export async function createPlanAction(formData: FormData) {
  await platformFetch("/platform/plans", {
    method: "POST",
    body: JSON.stringify({
      name: String(formData.get("name") ?? ""),
      baseFee: Number(formData.get("baseFee") ?? 0),
      perShipmentRate: Number(formData.get("perShipmentRate") ?? 0),
      perStorageUnitRate: Number(formData.get("perStorageUnitRate") ?? 0),
      currency: String(formData.get("currency") ?? ""),
    }),
  });

  revalidatePath("/ops/plans");
}
