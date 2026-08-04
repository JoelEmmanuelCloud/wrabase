import { Injectable, NotFoundException } from "@nestjs/common";
import { PrismaClient } from "@wrabase/db";
import { TenantPrismaService } from "../prisma/tenant-prisma.service";
import { getRequestContext } from "../common/request-context";
import {
  CreateWorkInstructionDto,
  CreateWorkInstructionLineDto,
  UpdateWorkInstructionDto,
  UpdateWorkInstructionLineDto,
} from "./dto/work-instruction.dto";

@Injectable()
export class WorkInstructionsService {
  constructor(private readonly tenantPrisma: TenantPrismaService) {}

  list(caseFileId: string) {
    return this.tenantPrisma.run((tx) =>
      tx.workInstruction.findMany({
        where: { caseFileId },
        include: { lines: { orderBy: { sequence: "asc" } } },
        orderBy: { createdAt: "asc" },
      }),
    );
  }

  async create(caseFileId: string, dto: CreateWorkInstructionDto) {
    const { tenantId } = getRequestContext();
    return this.tenantPrisma.run(async (tx) => {
      const caseFile = await tx.caseFile.findUnique({ where: { id: caseFileId } });
      if (!caseFile) {
        throw new NotFoundException("Case not found");
      }
      return tx.workInstruction.create({
        data: { tenantId, caseFileId, description: dto.description, workOrderCode: dto.workOrderCode },
        include: { lines: true },
      });
    });
  }

  async getById(id: string) {
    const workInstruction = await this.tenantPrisma.run((tx) => this.findDetail(tx, id));
    if (!workInstruction) {
      throw new NotFoundException("Work instruction not found");
    }
    return workInstruction;
  }

  async update(id: string, dto: UpdateWorkInstructionDto) {
    return this.tenantPrisma.run(async (tx) => {
      await this.requireExisting(tx, id);
      await tx.workInstruction.update({
        where: { id },
        data: { description: dto.description, workOrderCode: dto.workOrderCode },
      });
      return this.findDetail(tx, id);
    });
  }

  async addLine(workInstructionId: string, dto: CreateWorkInstructionLineDto) {
    const { tenantId } = getRequestContext();
    return this.tenantPrisma.run(async (tx) => {
      await this.requireExisting(tx, workInstructionId);
      const lastLine = await tx.workInstructionLine.findFirst({
        where: { workInstructionId },
        orderBy: { sequence: "desc" },
      });
      await tx.workInstructionLine.create({
        data: {
          tenantId,
          workInstructionId,
          sequence: (lastLine?.sequence ?? 0) + 1,
          item: dto.item,
          workPrice: dto.workPrice,
          referenceAgreement: dto.referenceAgreement,
          poOrQuoteNumber: dto.poOrQuoteNumber,
        },
      });
      await this.recomputeTotal(tx, workInstructionId);
      return this.findDetail(tx, workInstructionId);
    });
  }

  async updateLine(workInstructionId: string, lineId: string, dto: UpdateWorkInstructionLineDto) {
    return this.tenantPrisma.run(async (tx) => {
      const line = await tx.workInstructionLine.findUnique({ where: { id: lineId } });
      if (!line || line.workInstructionId !== workInstructionId) {
        throw new NotFoundException("Work instruction line not found");
      }
      await tx.workInstructionLine.update({
        where: { id: lineId },
        data: {
          item: dto.item,
          workPrice: dto.workPrice,
          referenceAgreement: dto.referenceAgreement,
          poOrQuoteNumber: dto.poOrQuoteNumber,
        },
      });
      await this.recomputeTotal(tx, workInstructionId);
      return this.findDetail(tx, workInstructionId);
    });
  }

  async deleteLine(workInstructionId: string, lineId: string) {
    return this.tenantPrisma.run(async (tx) => {
      const line = await tx.workInstructionLine.findUnique({ where: { id: lineId } });
      if (!line || line.workInstructionId !== workInstructionId) {
        throw new NotFoundException("Work instruction line not found");
      }
      await tx.workInstructionLine.delete({ where: { id: lineId } });
      await this.recomputeTotal(tx, workInstructionId);
      return this.findDetail(tx, workInstructionId);
    });
  }

  private async requireExisting(tx: PrismaClient, id: string) {
    const workInstruction = await tx.workInstruction.findUnique({ where: { id } });
    if (!workInstruction) {
      throw new NotFoundException("Work instruction not found");
    }
    return workInstruction;
  }

  private async recomputeTotal(tx: PrismaClient, workInstructionId: string) {
    const lines = await tx.workInstructionLine.findMany({ where: { workInstructionId } });
    const total = lines.reduce((sum, line) => sum + Number(line.workPrice), 0);
    await tx.workInstruction.update({ where: { id: workInstructionId }, data: { totalWorkPrice: total } });
  }

  private findDetail(tx: PrismaClient, id: string) {
    return tx.workInstruction.findUnique({
      where: { id },
      include: { lines: { orderBy: { sequence: "asc" } } },
    });
  }
}
