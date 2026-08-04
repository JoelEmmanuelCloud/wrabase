import { BadRequestException } from "@nestjs/common";
import { PrismaClient } from "@wrabase/db";

interface StageGates {
  requirePoConfirmation?: boolean;
  requireSoConfirmation?: boolean;
  requireBillPayment?: boolean;
  requireWaybillDetail?: boolean;
  budgetFreezeOnEntry?: boolean;
}

export async function assertStageExitAllowed(
  tx: PrismaClient,
  caseFileId: string,
  stage: { id: string; stageType: string; gates: unknown },
): Promise<void> {
  const missing: string[] = [];

  const documentRequirements = await tx.stageDocumentRequirement.findMany({
    where: { stageId: stage.id, required: true },
  });
  for (const requirement of documentRequirements) {
    const satisfied = await tx.caseAttachment.findFirst({
      where: { caseFileId, requirementId: requirement.id },
    });
    if (!satisfied) {
      missing.push(`Document requirement not satisfied: ${requirement.name}`);
    }
  }

  const invoiceRequirements = await tx.stageInvoiceRequirement.findMany({ where: { stageId: stage.id } });
  for (const requirement of invoiceRequirements) {
    const satisfied = await tx.invoice.findFirst({
      where: { caseFileId, requirementId: requirement.id, state: { not: "cancelled" } },
    });
    if (!satisfied) {
      missing.push(`Invoice requirement not satisfied: ${requirement.description}`);
    }
  }

  const subStages = await tx.subStage.findMany({
    where: { stageId: stage.id },
    include: { approvers: true, documentRequirements: true, invoiceRequirements: true },
  });
  for (const subStage of subStages) {
    for (const requirement of subStage.documentRequirements.filter((r) => r.required)) {
      const satisfied = await tx.caseAttachment.findFirst({
        where: { caseFileId, requirementId: requirement.id },
      });
      if (!satisfied) {
        missing.push(`Sub-stage "${subStage.name}" document requirement not satisfied: ${requirement.name}`);
      }
    }
    for (const requirement of subStage.invoiceRequirements) {
      const satisfied = await tx.invoice.findFirst({
        where: { caseFileId, requirementId: requirement.id, state: { not: "cancelled" } },
      });
      if (!satisfied) {
        missing.push(
          `Sub-stage "${subStage.name}" invoice requirement not satisfied: ${requirement.description}`,
        );
      }
    }
    if (subStage.approvers.length > 0) {
      const approval = await tx.subStageApproval.findUnique({
        where: { caseFileId_subStageId: { caseFileId, subStageId: subStage.id } },
      });
      if (!approval) {
        missing.push(`Sub-stage "${subStage.name}" has not been signed off`);
      }
    }
  }

  const gates = (stage.gates ?? {}) as StageGates;
  if (gates.requirePoConfirmation) {
    const po = await tx.purchaseOrder.findFirst({ where: { caseFileId, state: "confirmed" } });
    if (!po) {
      missing.push("Purchase order confirmation required");
    }
  }
  if (gates.requireSoConfirmation) {
    const so = await tx.saleOrder.findFirst({ where: { caseFileId, state: "confirmed" } });
    if (!so) {
      missing.push("Sale order confirmation required");
    }
  }
  if (gates.requireBillPayment) {
    const bill = await tx.bill.findFirst({ where: { purchaseOrder: { caseFileId }, state: "paid" } });
    if (!bill) {
      missing.push("Bill payment required");
    }
  }
  if (gates.requireWaybillDetail) {
    const waybill = await tx.generatedDocument.findFirst({ where: { caseFileId, type: "waybill" } });
    if (!waybill) {
      missing.push("Waybill detail required");
    }
  }

  if (stage.stageType === "invoice_check" || stage.stageType === "validate_invoice") {
    const invoice = await tx.invoice.findFirst({ where: { caseFileId, state: { not: "cancelled" } } });
    if (!invoice) {
      missing.push("An invoice is required at this stage");
    }
  }

  if (missing.length > 0) {
    throw new BadRequestException({ message: "Stage exit conditions not satisfied", missing });
  }
}

export function computeSlaStatus(
  stage: { slaDays: number } | null,
  currentInstance: { enteredAt: Date } | null,
): "green" | "yellow" | "red" | null {
  if (!stage || !currentInstance) {
    return null;
  }
  const windowMs = stage.slaDays * 24 * 60 * 60 * 1000;
  const elapsedMs = Date.now() - currentInstance.enteredAt.getTime();
  if (elapsedMs > windowMs) {
    return "red";
  }
  if (elapsedMs > windowMs * 0.8) {
    return "yellow";
  }
  return "green";
}
