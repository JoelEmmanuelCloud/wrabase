import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import { getRequestContext } from "../common/request-context";
import { TenantPrismaService } from "../prisma/tenant-prisma.service";
import { CreateCashAdvanceDto, RetireCashAdvanceDto } from "./dto/cash-advance.dto";

@Injectable()
export class CashAdvancesService {
  constructor(private readonly tenantPrisma: TenantPrismaService) {}

  list(caseFileId?: string) {
    return this.tenantPrisma.run((tx) =>
      tx.cashAdvance.findMany({
        where: { caseFileId },
        include: { soeRetirements: true },
        orderBy: { createdAt: "desc" },
      }),
    );
  }

  async getById(id: string) {
    const advance = await this.tenantPrisma.run((tx) =>
      tx.cashAdvance.findUnique({ where: { id }, include: { soeRetirements: true } }),
    );
    if (!advance) {
      throw new NotFoundException("Cash advance not found");
    }
    return advance;
  }

  async create(dto: CreateCashAdvanceDto) {
    const { tenantId } = getRequestContext();
    return this.tenantPrisma.run(async (tx) => {
      const caseFile = await tx.caseFile.findUnique({ where: { id: dto.caseFileId } });
      if (!caseFile) {
        throw new NotFoundException("Case not found");
      }
      if (caseFile.memoType !== "cash_advance") {
        throw new BadRequestException("Case must be a cash_advance memo type");
      }
      if (caseFile.state !== "closed") {
        throw new BadRequestException("The cash advance can only be issued once the case is closed");
      }
      const existing = await tx.cashAdvance.findFirst({ where: { caseFileId: dto.caseFileId } });
      if (existing) {
        throw new BadRequestException("A cash advance already exists for this case");
      }

      const openAdvance = await tx.cashAdvance.findFirst({
        where: { retired: false, caseFile: { requesterUserId: caseFile.requesterUserId } },
      });
      if (openAdvance) {
        throw new BadRequestException(
          "This requester has an open, unretired cash advance; it must be retired before a new one can be issued",
        );
      }

      return tx.cashAdvance.create({
        data: { tenantId, caseFileId: dto.caseFileId, amount: dto.amount },
        include: { soeRetirements: true },
      });
    });
  }

  async retire(id: string, dto: RetireCashAdvanceDto) {
    const { tenantId } = getRequestContext();
    return this.tenantPrisma.run(async (tx) => {
      const advance = await tx.cashAdvance.findUnique({ where: { id } });
      if (!advance) {
        throw new NotFoundException("Cash advance not found");
      }
      if (advance.retired) {
        throw new BadRequestException("Cash advance is already retired");
      }
      const soeCase = await tx.caseFile.findUnique({ where: { id: dto.soeCaseFileId } });
      if (!soeCase) {
        throw new NotFoundException("SOE case not found");
      }
      if (soeCase.memoType !== "soe") {
        throw new BadRequestException("The retirement case must be a soe memo type");
      }
      if (soeCase.state !== "closed") {
        throw new BadRequestException("The SOE retirement can only be posted once its case is closed");
      }

      for (const line of dto.lines) {
        await tx.soeRetirement.create({
          data: {
            tenantId,
            cashAdvanceId: id,
            caseFileId: dto.soeCaseFileId,
            lineDescription: line.lineDescription,
            amountRequested: line.amountRequested,
            amountUsed: line.amountUsed,
            toRetire: true,
            retired: true,
          },
        });
      }

      return tx.cashAdvance.update({
        where: { id },
        data: { retired: true },
        include: { soeRetirements: true },
      });
    });
  }
}
