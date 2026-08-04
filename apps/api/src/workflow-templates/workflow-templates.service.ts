import { Injectable, NotFoundException } from "@nestjs/common";
import { PrismaClient } from "@wrabase/db";
import { TenantPrismaService } from "../prisma/tenant-prisma.service";
import { getRequestContext } from "../common/request-context";
import { ApproverResolutionTypeDto, MemoTypeDto } from "../common/enums";
import { CreateWorkflowTemplateDto } from "./dto/create-workflow-template.dto";
import { UpdateWorkflowTemplateDto } from "./dto/update-workflow-template.dto";
import { CloneWorkflowTemplateDto } from "./dto/clone-workflow-template.dto";
import { ListWorkflowTemplatesDto } from "./dto/list-workflow-templates.dto";
import { syncStages } from "./stage-sync";

const templateDetailInclude = {
  department: true,
  Stage: {
    orderBy: { sequence: "asc" as const },
    include: {
      StageApprover: true,
      StageDocumentRequirement: true,
      StageInvoiceRequirement: true,
      SubStage: {
        orderBy: { sequence: "asc" as const },
        include: {
          approvers: true,
          documentRequirements: true,
          invoiceRequirements: true,
        },
      },
    },
  },
};

@Injectable()
export class WorkflowTemplatesService {
  constructor(private readonly tenantPrisma: TenantPrismaService) {}

  list(query: ListWorkflowTemplatesDto) {
    return this.tenantPrisma.run((tx) =>
      tx.workflowTemplate.findMany({
        where: {
          businessLine: query.businessLine,
          memoType: query.memoType,
          departmentId: query.departmentId,
          active: query.active,
        },
        orderBy: { name: "asc" },
      }),
    );
  }

  async getById(id: string) {
    const template = await this.tenantPrisma.run((tx) => this.findDetail(tx, id));
    if (!template) {
      throw new NotFoundException("Workflow template not found");
    }
    return template;
  }

  create(dto: CreateWorkflowTemplateDto) {
    const { tenantId } = getRequestContext();
    return this.tenantPrisma.run((tx) =>
      tx.workflowTemplate.create({
        data: {
          tenantId,
          businessLine: dto.businessLine,
          memoType: dto.memoType,
          departmentId: dto.departmentId,
          name: dto.name,
          active: dto.active ?? true,
        },
      }),
    );
  }

  async update(id: string, dto: UpdateWorkflowTemplateDto) {
    const { tenantId } = getRequestContext();
    return this.tenantPrisma.run(async (tx) => {
      const existing = await tx.workflowTemplate.findUnique({ where: { id } });
      if (!existing) {
        throw new NotFoundException("Workflow template not found");
      }
      await tx.workflowTemplate.update({
        where: { id },
        data: {
          name: dto.name,
          active: dto.active,
          departmentId: dto.departmentId,
        },
      });
      if (dto.stages) {
        await syncStages(tx, tenantId, id, dto.stages);
      }
      return this.findDetail(tx, id);
    });
  }

  async clone(id: string, dto: CloneWorkflowTemplateDto) {
    const { tenantId } = getRequestContext();
    return this.tenantPrisma.run(async (tx) => {
      const original = await this.findDetail(tx, id);
      if (!original) {
        throw new NotFoundException("Workflow template not found");
      }

      const clone = await tx.workflowTemplate.create({
        data: {
          tenantId,
          businessLine: original.businessLine,
          memoType: original.memoType,
          departmentId: dto.departmentId ?? original.departmentId,
          name: dto.name,
          active: true,
        },
      });

      const sortedStages = [...original.Stage].sort((a, b) => a.sequence - b.sequence);
      const stageIdMap = new Map<string, string>();

      for (const stage of sortedStages) {
        const newStage = await tx.stage.create({
          data: {
            tenantId,
            templateId: clone.id,
            sequence: stage.sequence,
            stageType: stage.stageType,
            slaDays: stage.slaDays,
            gates: stage.gates ?? undefined,
          },
        });
        stageIdMap.set(stage.id, newStage.id);
      }

      for (const stage of sortedStages) {
        const newStageId = stageIdMap.get(stage.id) as string;

        if (stage.branchCondition) {
          const branchCondition = stage.branchCondition as {
            yesSkipsStageId?: string;
            noSkipsStageId?: string;
          };
          await tx.stage.update({
            where: { id: newStageId },
            data: {
              branchCondition: {
                yesSkipsStageId: branchCondition.yesSkipsStageId
                  ? (stageIdMap.get(branchCondition.yesSkipsStageId) ?? branchCondition.yesSkipsStageId)
                  : undefined,
                noSkipsStageId: branchCondition.noSkipsStageId
                  ? (stageIdMap.get(branchCondition.noSkipsStageId) ?? branchCondition.noSkipsStageId)
                  : undefined,
              },
            },
          });
        }

        for (const approver of stage.StageApprover) {
          await tx.stageApprover.create({
            data: {
              tenantId,
              stageId: newStageId,
              resolutionType: approver.resolutionType,
              userId: approver.userId,
            },
          });
        }
        for (const requirement of stage.StageDocumentRequirement) {
          await tx.stageDocumentRequirement.create({
            data: {
              tenantId,
              stageId: newStageId,
              name: requirement.name,
              required: requirement.required,
            },
          });
        }
        for (const requirement of stage.StageInvoiceRequirement) {
          await tx.stageInvoiceRequirement.create({
            data: { tenantId, stageId: newStageId, description: requirement.description },
          });
        }
        for (const subStage of [...stage.SubStage].sort((a, b) => a.sequence - b.sequence)) {
          const newSubStage = await tx.subStage.create({
            data: { tenantId, stageId: newStageId, name: subStage.name, sequence: subStage.sequence },
          });
          for (const approver of subStage.approvers) {
            await tx.stageApprover.create({
              data: {
                tenantId,
                subStageId: newSubStage.id,
                resolutionType: approver.resolutionType,
                userId: approver.userId,
              },
            });
          }
          for (const requirement of subStage.documentRequirements) {
            await tx.stageDocumentRequirement.create({
              data: {
                tenantId,
                subStageId: newSubStage.id,
                name: requirement.name,
                required: requirement.required,
              },
            });
          }
          for (const requirement of subStage.invoiceRequirements) {
            await tx.stageInvoiceRequirement.create({
              data: { tenantId, subStageId: newSubStage.id, description: requirement.description },
            });
          }
        }
      }

      return this.findDetail(tx, clone.id);
    });
  }

  async autoConfigure() {
    const { tenantId } = getRequestContext();
    return this.tenantPrisma.run(async (tx) => {
      const created: string[] = [];
      for (const memoType of Object.values(MemoTypeDto)) {
        const hasActiveTemplate = await tx.workflowTemplate.findFirst({
          where: { businessLine: "internal_request", memoType, active: true },
        });
        if (hasActiveTemplate) {
          continue;
        }
        const template = await tx.workflowTemplate.create({
          data: {
            tenantId,
            businessLine: "internal_request",
            memoType,
            name: `${memoType.replace(/_/g, " ")} (default)`,
            active: true,
          },
        });
        const reviewStage = await tx.stage.create({
          data: { tenantId, templateId: template.id, sequence: 1, stageType: "normal", slaDays: 20 },
        });
        await tx.stageApprover.create({
          data: {
            tenantId,
            stageId: reviewStage.id,
            resolutionType: ApproverResolutionTypeDto.department_manager,
          },
        });
        await tx.stage.create({
          data: { tenantId, templateId: template.id, sequence: 2, stageType: "closed", slaDays: 1 },
        });
        created.push(template.id);
      }
      return { createdTemplateIds: created };
    });
  }

  private findDetail(tx: PrismaClient, id: string) {
    return tx.workflowTemplate.findUnique({ where: { id }, include: templateDetailInclude });
  }
}
