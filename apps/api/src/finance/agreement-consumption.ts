import { PrismaClient } from "@wrabase/db";

type ConsumptionField = "committed" | "invoiced" | "paid";

export async function adjustAgreementConsumption(
  tx: PrismaClient,
  tenantId: string,
  caseFileId: string | null | undefined,
  field: ConsumptionField,
  currency: string,
  delta: number,
): Promise<void> {
  if (!caseFileId || delta === 0) {
    return;
  }
  const caseFile = await tx.caseFile.findUnique({ where: { id: caseFileId } });
  if (!caseFile?.frameAgreementId) {
    return;
  }
  const existing = await tx.agreementConsumption.findUnique({
    where: { frameAgreementId_currency: { frameAgreementId: caseFile.frameAgreementId, currency } },
  });
  if (existing) {
    const nextValue = Number(existing[field]) + delta;
    await tx.agreementConsumption.update({
      where: { id: existing.id },
      data: { [field]: nextValue },
    });
    return;
  }
  await tx.agreementConsumption.create({
    data: {
      tenantId,
      frameAgreementId: caseFile.frameAgreementId,
      currency,
      committed: field === "committed" ? delta : 0,
      invoiced: field === "invoiced" ? delta : 0,
      paid: field === "paid" ? delta : 0,
    },
  });
}

export function consumptionStatus(committed: number, budgetCeiling: number): "green" | "yellow" | "red" {
  if (budgetCeiling <= 0) {
    return "green";
  }
  const ratio = committed / budgetCeiling;
  if (ratio > 0.88) {
    return "red";
  }
  if (ratio >= 0.7) {
    return "yellow";
  }
  return "green";
}
