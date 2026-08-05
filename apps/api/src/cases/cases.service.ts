import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { Prisma, PrismaClient } from "@wrabase/db";
import { TenantPrismaService } from "../prisma/tenant-prisma.service";
import { RealtimeGateway } from "../realtime/realtime.gateway";
import { getRequestContext } from "../common/request-context";
import { ApproverResolutionTypeDto, EXPENSE_MEMO_TYPES } from "../common/enums";
import { CreateCaseDto, CreateChildCaseDto } from "./dto/create-case.dto";
import {
  AddFollowerDto,
  ApproveCaseDto,
  BranchCaseDto,
  CreateAttachmentDto,
  ForwardCaseDto,
  ReferenceInfoDto,
  ReturnCaseDto,
  UnfreezeRequestDto,
} from "./dto/case-actions.dto";
import { ListCasesDto } from "./dto/list-cases.dto";
import { generateChildCode, generateRootCode } from "./case-numbering";
import { resolveApproverMatch } from "./approver-resolution";
import { assertStageExitAllowed, computeSlaStatus } from "./gate-check";

const caseDetailInclude = {
  template: true,
  currentStage: true,
  requesterUser: true,
  department: true,
  branch: true,
  tenantCustomer: true,
  frameAgreement: true,
  parentCase: true,
  childCases: true,
  followers: { include: { user: true } },
  requestLines: true,
  consignmentDetails: true,
  attachments: { include: { uploadedByUser: true } },
  workInstructions: { include: { lines: { orderBy: { sequence: "asc" as const } } } },
  stageInstances: { include: { stage: true, actingUser: true }, orderBy: { enteredAt: "asc" as const } },
  routingEvents: {
    include: { actorUser: true, targetUser: true, targetStage: true },
    orderBy: { createdAt: "asc" as const },
  },
  purchaseOrders: true,
  saleOrders: true,
  invoices: true,
};

@Injectable()
export class CasesService {
  constructor(
    private readonly tenantPrisma: TenantPrismaService,
    private readonly realtimeGateway: RealtimeGateway,
  ) {}

  async list(query: ListCasesDto) {
    return this.tenantPrisma.run(async (tx) => {
      const cases = await tx.caseFile.findMany({
        where: {
          businessLine: query.businessLine,
          memoType: query.memoType,
          state: query.state,
          departmentId: query.departmentId,
          tenantCustomerId: query.customer,
          frameAgreementId: query.agreement,
          currentStage: query.stageType ? { stageType: query.stageType } : undefined,
        },
        include: { currentStage: true, stageInstances: { where: { exitedAt: null } } },
        orderBy: { createdAt: "desc" },
      });

      const withSla = cases.map((caseFile) => ({
        ...caseFile,
        slaStatus: computeSlaStatus(caseFile.currentStage, caseFile.stageInstances[0] ?? null),
      }));

      if (query.overdue === undefined) {
        return withSla;
      }
      return withSla.filter((c) => (query.overdue ? c.slaStatus === "red" : c.slaStatus !== "red"));
    });
  }

  async getById(id: string) {
    const caseFile = await this.tenantPrisma.run((tx) => this.findDetail(tx, id));
    if (!caseFile) {
      throw new NotFoundException("Case not found");
    }
    return caseFile;
  }

  async create(dto: CreateCaseDto) {
    const { tenantId, userId } = getRequestContext();
    return this.tenantPrisma.run(async (tx) => {
      const template = await tx.workflowTemplate.findUnique({ where: { id: dto.templateId } });
      if (!template || !template.active) {
        throw new BadRequestException("Workflow template not found or inactive");
      }
      const firstStage = await tx.stage.findFirst({
        where: { templateId: template.id },
        orderBy: { sequence: "asc" },
      });
      if (!firstStage) {
        throw new BadRequestException("Workflow template has no stages configured");
      }

      const departmentId = dto.departmentId ?? template.departmentId ?? undefined;
      const department = departmentId ? await tx.department.findUnique({ where: { id: departmentId } }) : null;

      const code = await generateRootCode(tx, tenantId, template, department);

      const caseFile = await tx.caseFile.create({
        data: {
          tenantId,
          code,
          templateId: template.id,
          currentStageId: firstStage.id,
          requesterUserId: userId,
          departmentId,
          branchId: dto.branchId,
          tenantCustomerId: dto.tenantCustomerId,
          frameAgreementId: dto.frameAgreementId,
          businessLine: template.businessLine,
          memoType: template.memoType,
          state: "in_progress",
          crmLeadRef: dto.crmLeadRef,
          projectRef: dto.projectRef,
        },
      });

      await this.applyEntryGates(tx, caseFile.id, firstStage);
      await tx.stageInstance.create({ data: { tenantId, caseFileId: caseFile.id, stageId: firstStage.id } });

      if (dto.consignmentDetail) {
        await tx.consignmentDetail.create({
          data: {
            tenantId,
            caseFileId: caseFile.id,
            businessLine: template.businessLine,
            detail: dto.consignmentDetail as Prisma.InputJsonValue,
          },
        });
      }

      for (const line of dto.requestLines ?? []) {
        await tx.requestLine.create({
          data: { tenantId, caseFileId: caseFile.id, description: line.description, qtyRequested: line.qtyRequested },
        });
      }

      for (const followerUserId of dto.followerUserIds ?? []) {
        await tx.caseFollower.create({ data: { tenantId, caseFileId: caseFile.id, userId: followerUserId } });
      }

      return this.findDetail(tx, caseFile.id);
    });
  }

  async createChild(parentId: string, dto: CreateChildCaseDto) {
    const { tenantId, userId } = getRequestContext();
    return this.tenantPrisma.run(async (tx) => {
      const parent = await tx.caseFile.findUnique({ where: { id: parentId } });
      if (!parent) {
        throw new NotFoundException("Parent case not found");
      }
      const firstStage = await tx.stage.findFirst({
        where: { templateId: parent.templateId },
        orderBy: { sequence: "asc" },
      });
      if (!firstStage) {
        throw new BadRequestException("Workflow template has no stages configured");
      }

      const code = await generateChildCode(tx, tenantId, parent);

      const child = await tx.caseFile.create({
        data: {
          tenantId,
          code,
          parentCaseId: parent.id,
          templateId: parent.templateId,
          currentStageId: firstStage.id,
          requesterUserId: userId,
          departmentId: parent.departmentId,
          branchId: parent.branchId,
          tenantCustomerId: dto.tenantCustomerId ?? parent.tenantCustomerId,
          frameAgreementId: parent.frameAgreementId,
          businessLine: parent.businessLine,
          memoType: parent.memoType,
          state: "in_progress",
        },
      });

      await this.applyEntryGates(tx, child.id, firstStage);
      await tx.stageInstance.create({ data: { tenantId, caseFileId: child.id, stageId: firstStage.id } });

      if (dto.consignmentDetail) {
        await tx.consignmentDetail.create({
          data: {
            tenantId,
            caseFileId: child.id,
            businessLine: parent.businessLine,
            detail: dto.consignmentDetail as Prisma.InputJsonValue,
          },
        });
      }
      for (const line of dto.requestLines ?? []) {
        await tx.requestLine.create({
          data: { tenantId, caseFileId: child.id, description: line.description, qtyRequested: line.qtyRequested },
        });
      }

      return this.findDetail(tx, child.id);
    });
  }

  async approve(id: string, dto: ApproveCaseDto) {
    const { tenantId, userId, role } = getRequestContext();
    return this.tenantPrisma.run(async (tx) => {
      const caseFile = await this.loadForTransition(tx, id);
      const stage = caseFile.currentStage;
      if (!stage) {
        throw new BadRequestException("Case has no current stage");
      }
      if (stage.branchCondition) {
        throw new BadRequestException("This stage requires a branch decision; use POST /cases/:id/branch");
      }

      if (dto.subStageId) {
        const subStage = await tx.subStage.findUnique({
          where: { id: dto.subStageId },
          include: { approvers: true },
        });
        if (!subStage || subStage.stageId !== stage.id) {
          throw new NotFoundException("Sub-stage not found on the current stage");
        }
        const match = await resolveApproverMatch(tx, subStage.approvers, {
          departmentId: caseFile.departmentId,
          requesterUserId: caseFile.requesterUserId,
          callerUserId: userId,
          callerRole: role,
        });
        if (!match.authorized) {
          throw new ForbiddenException("Not an authorized approver for this sub-stage");
        }
        await tx.subStageApproval.upsert({
          where: { caseFileId_subStageId: { caseFileId: caseFile.id, subStageId: subStage.id } },
          create: { tenantId, caseFileId: caseFile.id, subStageId: subStage.id, approvedBy: userId, comment: dto.comment },
          update: { approvedBy: userId, approvedAt: new Date(), comment: dto.comment },
        });
        return this.findDetail(tx, id);
      }

      const approvers = await tx.stageApprover.findMany({ where: { stageId: stage.id } });
      const match = await resolveApproverMatch(tx, approvers, {
        departmentId: caseFile.departmentId,
        requesterUserId: caseFile.requesterUserId,
        callerUserId: userId,
        callerRole: role,
      });
      if (!match.authorized) {
        throw new ForbiddenException("Not an authorized approver for this stage");
      }

      await assertStageExitAllowed(tx, caseFile.id, stage);

      if (
        !caseFile.managerSignedBy &&
        EXPENSE_MEMO_TYPES.includes(caseFile.memoType) &&
        (match.matchedTypes.has(ApproverResolutionTypeDto.department_manager) ||
          match.matchedTypes.has(ApproverResolutionTypeDto.administrative_supervisor))
      ) {
        await tx.caseFile.update({
          where: { id: caseFile.id },
          data: { managerSignedBy: userId, managerSignedOn: new Date() },
        });
      }

      await this.closeCurrentInstance(tx, caseFile.id, stage.id, "approved", userId, dto.comment);

      const nextStage = await tx.stage.findFirst({
        where: { templateId: caseFile.templateId, sequence: { gt: stage.sequence } },
        orderBy: { sequence: "asc" },
      });
      if (!nextStage) {
        throw new BadRequestException("Workflow template is missing a terminal stage");
      }
      await this.enterStage(tx, tenantId, caseFile.id, nextStage, caseFile.tenantCustomerId);

      return this.findDetail(tx, id);
    });
  }

  async branch(id: string, dto: BranchCaseDto) {
    const { tenantId, userId, role } = getRequestContext();
    return this.tenantPrisma.run(async (tx) => {
      const caseFile = await this.loadForTransition(tx, id);
      const stage = caseFile.currentStage;
      if (!stage || !stage.branchCondition) {
        throw new BadRequestException("Current stage has no conditional branch configured");
      }

      const approvers = await tx.stageApprover.findMany({ where: { stageId: stage.id } });
      const match = await resolveApproverMatch(tx, approvers, {
        departmentId: caseFile.departmentId,
        requesterUserId: caseFile.requesterUserId,
        callerUserId: userId,
        callerRole: role,
      });
      if (!match.authorized) {
        throw new ForbiddenException("Not an authorized approver for this stage");
      }

      await assertStageExitAllowed(tx, caseFile.id, stage);

      const branchCondition = stage.branchCondition as { yesSkipsStageId?: string; noSkipsStageId?: string };
      const skipStageId = dto.answer === "yes" ? branchCondition.yesSkipsStageId : branchCondition.noSkipsStageId;

      if (skipStageId) {
        await tx.routingEvent.create({
          data: {
            tenantId,
            caseFileId: caseFile.id,
            type: "branch_chosen",
            targetStageId: skipStageId,
            reason: dto.comment,
            actorUserId: userId,
          },
        });
      }

      await this.closeCurrentInstance(tx, caseFile.id, stage.id, "approved", userId, dto.comment);

      const candidates = await tx.stage.findMany({
        where: { templateId: caseFile.templateId, sequence: { gt: stage.sequence } },
        orderBy: { sequence: "asc" },
      });
      const nextStage = candidates.find((s) => s.id !== skipStageId);
      if (!nextStage) {
        throw new BadRequestException("Workflow template is missing a terminal stage");
      }
      await this.enterStage(tx, tenantId, caseFile.id, nextStage, caseFile.tenantCustomerId);

      return this.findDetail(tx, id);
    });
  }

  async return_(id: string, dto: ReturnCaseDto) {
    const { tenantId, userId, role } = getRequestContext();
    return this.tenantPrisma.run(async (tx) => {
      const caseFile = await this.loadForTransition(tx, id);
      const stage = caseFile.currentStage;
      if (!stage) {
        throw new BadRequestException("Case has no current stage");
      }

      const targetStage = await tx.stage.findUnique({ where: { id: dto.targetStageId } });
      if (!targetStage || targetStage.templateId !== caseFile.templateId) {
        throw new NotFoundException("Target stage not found on this case's template");
      }
      if (targetStage.sequence >= stage.sequence) {
        throw new BadRequestException("Target stage must be earlier than the current stage");
      }

      const approvers = await tx.stageApprover.findMany({ where: { stageId: stage.id } });
      const match = await resolveApproverMatch(tx, approvers, {
        departmentId: caseFile.departmentId,
        requesterUserId: caseFile.requesterUserId,
        callerUserId: userId,
        callerRole: role,
      });
      if (!match.authorized) {
        throw new ForbiddenException("Not an authorized approver for this stage");
      }

      await tx.routingEvent.create({
        data: {
          tenantId,
          caseFileId: caseFile.id,
          type: "return",
          targetStageId: targetStage.id,
          reason: dto.reason,
          actorUserId: userId,
        },
      });

      await this.closeCurrentInstance(tx, caseFile.id, stage.id, "returned", userId, dto.reason);
      await this.enterStage(tx, tenantId, caseFile.id, targetStage, caseFile.tenantCustomerId);

      return this.findDetail(tx, id);
    });
  }

  async forward(id: string, dto: ForwardCaseDto) {
    const { tenantId, userId, role } = getRequestContext();
    return this.tenantPrisma.run(async (tx) => {
      const caseFile = await this.loadForTransition(tx, id);
      const stage = caseFile.currentStage;

      if (caseFile.requesterUserId !== userId && role !== "admin") {
        const approvers = stage ? await tx.stageApprover.findMany({ where: { stageId: stage.id } }) : [];
        const match = await resolveApproverMatch(tx, approvers, {
          departmentId: caseFile.departmentId,
          requesterUserId: caseFile.requesterUserId,
          callerUserId: userId,
          callerRole: role,
        });
        if (!match.authorized) {
          throw new ForbiddenException("Not authorized to forward this case");
        }
      }

      await tx.routingEvent.create({
        data: {
          tenantId,
          caseFileId: caseFile.id,
          type: "forward",
          targetUserId: dto.targetUserId,
          reason: dto.comment,
          actorUserId: userId,
        },
      });

      return this.findDetail(tx, id);
    });
  }

  async addFollower(id: string, dto: AddFollowerDto) {
    const { tenantId, userId } = getRequestContext();
    return this.tenantPrisma.run(async (tx) => {
      const caseFile = await tx.caseFile.findUnique({ where: { id } });
      if (!caseFile) {
        throw new NotFoundException("Case not found");
      }
      const existing = await tx.caseFollower.findFirst({ where: { caseFileId: id, userId: dto.userId } });
      if (!existing) {
        await tx.caseFollower.create({ data: { tenantId, caseFileId: id, userId: dto.userId } });
      }
      await tx.routingEvent.create({
        data: {
          tenantId,
          caseFileId: id,
          type: "follower_added",
          targetUserId: dto.userId,
          actorUserId: userId,
        },
      });
      return this.findDetail(tx, id);
    });
  }

  async unfreezeRequest(id: string, dto: UnfreezeRequestDto) {
    return this.tenantPrisma.run(async (tx) => {
      const caseFile = await tx.caseFile.findUnique({ where: { id } });
      if (!caseFile) {
        throw new NotFoundException("Case not found");
      }
      if (!caseFile.budgetFrozen) {
        throw new BadRequestException("Case budget is not frozen");
      }
      await tx.caseFile.update({ where: { id }, data: { budgetUnfreezeReason: dto.reason } });
      return this.findDetail(tx, id);
    });
  }

  async unfreezeApprove(id: string) {
    const { role } = getRequestContext();
    if (role !== "admin" && role !== "manager") {
      throw new ForbiddenException("Only a manager or admin can approve a budget unfreeze");
    }
    return this.tenantPrisma.run(async (tx) => {
      const caseFile = await tx.caseFile.findUnique({ where: { id } });
      if (!caseFile) {
        throw new NotFoundException("Case not found");
      }
      if (!caseFile.budgetUnfreezeReason) {
        throw new BadRequestException("No pending unfreeze request on this case");
      }
      await tx.caseFile.update({ where: { id }, data: { budgetFrozen: false } });
      return this.findDetail(tx, id);
    });
  }

  async requesterSign(id: string) {
    const { userId } = getRequestContext();
    return this.tenantPrisma.run(async (tx) => {
      const caseFile = await tx.caseFile.findUnique({ where: { id } });
      if (!caseFile) {
        throw new NotFoundException("Case not found");
      }
      if (caseFile.requesterUserId !== userId) {
        throw new ForbiddenException("Only the original requester can sign this case");
      }
      if (!caseFile.managerSignedBy) {
        throw new BadRequestException("Manager signature is required before requester sign-off");
      }
      if (caseFile.requesterSignedBy) {
        throw new BadRequestException("Case has already been requester-signed");
      }
      await tx.caseFile.update({
        where: { id },
        data: { requesterSignedBy: userId, requesterSignedOn: new Date(), readyForPayment: true },
      });
      return this.findDetail(tx, id);
    });
  }

  async referenceInfo(id: string, dto: ReferenceInfoDto) {
    return this.tenantPrisma.run(async (tx) => {
      const caseFile = await tx.caseFile.findUnique({ where: { id } });
      if (!caseFile) {
        throw new NotFoundException("Case not found");
      }
      await tx.caseFile.update({ where: { id }, data: dto });
      await tx.saleOrder.updateMany({ where: { caseFileId: id }, data: dto });
      await tx.invoice.updateMany({ where: { caseFileId: id }, data: dto });
      return this.findDetail(tx, id);
    });
  }

  async addAttachment(id: string, dto: CreateAttachmentDto) {
    const { tenantId, userId } = getRequestContext();
    return this.tenantPrisma.run(async (tx) => {
      const caseFile = await tx.caseFile.findUnique({ where: { id } });
      if (!caseFile) {
        throw new NotFoundException("Case not found");
      }
      if (dto.requirementId) {
        const requirement = await tx.stageDocumentRequirement.findUnique({
          where: { id: dto.requirementId },
          include: { stage: true, subStage: { include: { stage: true } } },
        });
        const requirementTemplateId = requirement?.stage?.templateId ?? requirement?.subStage?.stage.templateId;
        if (!requirement || requirementTemplateId !== caseFile.templateId) {
          throw new BadRequestException("Document requirement does not belong to this case's template");
        }
      }
      return tx.caseAttachment.create({
        data: {
          tenantId,
          caseFileId: id,
          r2Key: dto.r2Key,
          fileName: dto.fileName,
          requirementId: dto.requirementId,
          uploadedBy: userId,
        },
      });
    });
  }

  private async loadForTransition(tx: PrismaClient, id: string) {
    const caseFile = await tx.caseFile.findUnique({ where: { id }, include: { currentStage: true } });
    if (!caseFile) {
      throw new NotFoundException("Case not found");
    }
    if (caseFile.state === "closed") {
      throw new BadRequestException("Case is already closed");
    }
    return caseFile;
  }

  private async closeCurrentInstance(
    tx: PrismaClient,
    caseFileId: string,
    stageId: string,
    outcome: "approved" | "returned" | "forwarded" | "skipped",
    actingUserId: string,
    comment: string | undefined,
  ) {
    const instance = await tx.stageInstance.findFirst({
      where: { caseFileId, stageId, exitedAt: null },
      orderBy: { enteredAt: "desc" },
    });
    if (instance) {
      await tx.stageInstance.update({
        where: { id: instance.id },
        data: { exitedAt: new Date(), outcome, actingUserId, comment },
      });
    }
  }

  private async enterStage(
    tx: PrismaClient,
    tenantId: string,
    caseFileId: string,
    stage: { id: string; stageType: string; gates: unknown },
    tenantCustomerId?: string | null,
  ) {
    await this.applyEntryGates(tx, caseFileId, stage);
    const state = stage.stageType === "closed" ? "closed" : undefined;
    await tx.caseFile.update({
      where: { id: caseFileId },
      data: {
        currentStageId: stage.id,
        state,
      },
    });
    await tx.stageInstance.create({ data: { tenantId, caseFileId, stageId: stage.id } });

    if (tenantCustomerId) {
      this.realtimeGateway.emitToCustomer(tenantId, tenantCustomerId, "case.stage_changed", {
        caseFileId,
        stageType: stage.stageType,
        state: state ?? "in_progress",
      });
    }
  }

  private async applyEntryGates(
    tx: PrismaClient,
    caseFileId: string,
    stage: { gates: unknown },
  ) {
    const gates = (stage.gates ?? {}) as { budgetFreezeOnEntry?: boolean };
    if (gates.budgetFreezeOnEntry) {
      await tx.caseFile.update({ where: { id: caseFileId }, data: { budgetFrozen: true } });
    }
  }

  private findDetail(tx: PrismaClient, id: string) {
    return tx.caseFile.findUnique({ where: { id }, include: caseDetailInclude });
  }
}
