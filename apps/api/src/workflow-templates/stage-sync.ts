import { ConflictException, BadRequestException } from "@nestjs/common";
import { Prisma, PrismaClient } from "@wrabase/db";
import {
  StageApproverSyncDto,
  StageDocumentRequirementSyncDto,
  StageInvoiceRequirementSyncDto,
  StageSyncDto,
  SubStageSyncDto,
} from "./dto/stage-sync.dto";

type ParentLink = { stageId: string } | { subStageId: string };

async function syncApprovers(
  tx: PrismaClient,
  tenantId: string,
  link: ParentLink,
  approvers: StageApproverSyncDto[] | undefined,
) {
  if (!approvers) {
    return;
  }
  const existing = await tx.stageApprover.findMany({ where: link });
  const keepIds = new Set(approvers.filter((a) => a.id).map((a) => a.id));
  const toDelete = existing.filter((e) => !keepIds.has(e.id));
  if (toDelete.length) {
    await tx.stageApprover.deleteMany({ where: { id: { in: toDelete.map((d) => d.id) } } });
  }
  for (const approver of approvers) {
    if (approver.id) {
      await tx.stageApprover.update({
        where: { id: approver.id },
        data: { resolutionType: approver.resolutionType, userId: approver.userId ?? null },
      });
    } else {
      await tx.stageApprover.create({
        data: {
          tenantId,
          ...link,
          resolutionType: approver.resolutionType,
          userId: approver.userId,
        },
      });
    }
  }
}

async function syncDocumentRequirements(
  tx: PrismaClient,
  tenantId: string,
  link: ParentLink,
  requirements: StageDocumentRequirementSyncDto[] | undefined,
) {
  if (!requirements) {
    return;
  }
  const existing = await tx.stageDocumentRequirement.findMany({ where: link });
  const keepIds = new Set(requirements.filter((r) => r.id).map((r) => r.id));
  const toDelete = existing.filter((e) => !keepIds.has(e.id));
  if (toDelete.length) {
    await tx.stageDocumentRequirement.deleteMany({ where: { id: { in: toDelete.map((d) => d.id) } } });
  }
  for (const requirement of requirements) {
    if (requirement.id) {
      await tx.stageDocumentRequirement.update({
        where: { id: requirement.id },
        data: { name: requirement.name, required: requirement.required ?? true },
      });
    } else {
      await tx.stageDocumentRequirement.create({
        data: {
          tenantId,
          ...link,
          name: requirement.name,
          required: requirement.required ?? true,
        },
      });
    }
  }
}

async function syncInvoiceRequirements(
  tx: PrismaClient,
  tenantId: string,
  link: ParentLink,
  requirements: StageInvoiceRequirementSyncDto[] | undefined,
) {
  if (!requirements) {
    return;
  }
  const existing = await tx.stageInvoiceRequirement.findMany({ where: link });
  const keepIds = new Set(requirements.filter((r) => r.id).map((r) => r.id));
  const toDelete = existing.filter((e) => !keepIds.has(e.id));
  if (toDelete.length) {
    await tx.stageInvoiceRequirement.deleteMany({ where: { id: { in: toDelete.map((d) => d.id) } } });
  }
  for (const requirement of requirements) {
    if (requirement.id) {
      await tx.stageInvoiceRequirement.update({
        where: { id: requirement.id },
        data: { description: requirement.description },
      });
    } else {
      await tx.stageInvoiceRequirement.create({
        data: { tenantId, ...link, description: requirement.description },
      });
    }
  }
}

async function syncSubStages(
  tx: PrismaClient,
  tenantId: string,
  stageId: string,
  subStages: SubStageSyncDto[] | undefined,
) {
  if (!subStages) {
    return;
  }
  const existing = await tx.subStage.findMany({ where: { stageId } });
  const keepIds = new Set(subStages.filter((s) => s.id).map((s) => s.id));
  const toDelete = existing.filter((e) => !keepIds.has(e.id));
  if (toDelete.length) {
    await tx.subStage.deleteMany({ where: { id: { in: toDelete.map((d) => d.id) } } });
  }
  for (const subStage of subStages) {
    let subStageId: string;
    if (subStage.id) {
      await tx.subStage.update({
        where: { id: subStage.id },
        data: { name: subStage.name, sequence: subStage.sequence },
      });
      subStageId = subStage.id;
    } else {
      const created = await tx.subStage.create({
        data: { tenantId, stageId, name: subStage.name, sequence: subStage.sequence },
      });
      subStageId = created.id;
    }
    await syncApprovers(tx, tenantId, { subStageId }, subStage.approvers);
    await syncDocumentRequirements(tx, tenantId, { subStageId }, subStage.documentRequirements);
    await syncInvoiceRequirements(tx, tenantId, { subStageId }, subStage.invoiceRequirements);
  }
}

export async function syncStages(
  tx: PrismaClient,
  tenantId: string,
  templateId: string,
  stages: StageSyncDto[],
) {
  const existing = await tx.stage.findMany({ where: { templateId } });
  const keepIds = new Set(stages.filter((s) => s.id).map((s) => s.id));
  const toDelete = existing.filter((e) => !keepIds.has(e.id));
  if (toDelete.length) {
    try {
      await tx.stage.deleteMany({ where: { id: { in: toDelete.map((d) => d.id) } } });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2003") {
        throw new ConflictException("Cannot remove a stage that is already in use by existing cases");
      }
      throw error;
    }
  }

  for (const stage of stages) {
    const data = {
      sequence: stage.sequence,
      stageType: stage.stageType,
      slaDays: stage.slaDays ?? 20,
      branchCondition: stage.branchCondition ? { ...stage.branchCondition } : Prisma.JsonNull,
      gates: stage.gates ? { ...stage.gates } : Prisma.JsonNull,
    };
    let stageId: string;
    if (stage.id) {
      await tx.stage.update({ where: { id: stage.id }, data });
      stageId = stage.id;
    } else {
      const created = await tx.stage.create({ data: { tenantId, templateId, ...data } });
      stageId = created.id;
    }
    await syncApprovers(tx, tenantId, { stageId }, stage.approvers);
    await syncDocumentRequirements(tx, tenantId, { stageId }, stage.documentRequirements);
    await syncInvoiceRequirements(tx, tenantId, { stageId }, stage.invoiceRequirements);
    await syncSubStages(tx, tenantId, stageId, stage.subStages);
  }

  const finalStage = await tx.stage.findFirst({ where: { templateId }, orderBy: { sequence: "desc" } });
  if (finalStage && finalStage.stageType !== "closed") {
    throw new BadRequestException('The highest-sequence stage must have stageType "closed"');
  }
}
