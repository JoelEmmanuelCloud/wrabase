import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import { getRequestContext } from "../common/request-context";
import { TenantPrismaService } from "../prisma/tenant-prisma.service";
import { CreateStaffLoanDto } from "./dto/staff-loan.dto";

@Injectable()
export class StaffLoansService {
  constructor(private readonly tenantPrisma: TenantPrismaService) {}

  list(caseFileId?: string) {
    return this.tenantPrisma.run((tx) =>
      tx.staffLoan.findMany({
        where: { caseFileId },
        include: { amortizationLines: { orderBy: { periodNumber: "asc" } } },
        orderBy: { createdAt: "desc" },
      }),
    );
  }

  async getById(id: string) {
    const loan = await this.tenantPrisma.run((tx) =>
      tx.staffLoan.findUnique({
        where: { id },
        include: { amortizationLines: { orderBy: { periodNumber: "asc" } } },
      }),
    );
    if (!loan) {
      throw new NotFoundException("Staff loan not found");
    }
    return loan;
  }

  async create(dto: CreateStaffLoanDto) {
    const { tenantId } = getRequestContext();
    return this.tenantPrisma.run(async (tx) => {
      const caseFile = await tx.caseFile.findUnique({ where: { id: dto.caseFileId } });
      if (!caseFile) {
        throw new NotFoundException("Case not found");
      }
      if (caseFile.memoType !== "staff_loan") {
        throw new BadRequestException("Case must be a staff_loan memo type");
      }
      if (caseFile.state !== "closed") {
        throw new BadRequestException("Staff loan entries can only be posted once the case is closed");
      }
      const existing = await tx.staffLoan.findFirst({ where: { caseFileId: dto.caseFileId } });
      if (existing) {
        throw new BadRequestException("A staff loan already exists for this case");
      }

      const loan = await tx.staffLoan.create({
        data: {
          tenantId,
          caseFileId: dto.caseFileId,
          loanType: dto.loanType,
          amount: dto.amount,
          numPeriods: dto.numPeriods,
          periodLength: dto.periodLength,
          startDate: new Date(dto.startDate),
        },
      });

      const periodMonths = dto.periodLengthMonths ?? 1;
      const perPeriodAmount = Math.round((dto.amount / dto.numPeriods) * 100) / 100;
      const startDate = new Date(dto.startDate);
      for (let period = 1; period <= dto.numPeriods; period++) {
        const dueDate = new Date(startDate);
        dueDate.setUTCMonth(dueDate.getUTCMonth() + period * periodMonths);
        const isLastPeriod = period === dto.numPeriods;
        const amount = isLastPeriod
          ? dto.amount - perPeriodAmount * (dto.numPeriods - 1)
          : perPeriodAmount;
        await tx.staffLoanAmortizationLine.create({
          data: { tenantId, staffLoanId: loan.id, periodNumber: period, dueDate, amount },
        });
      }

      return tx.staffLoan.findUnique({
        where: { id: loan.id },
        include: { amortizationLines: { orderBy: { periodNumber: "asc" } } },
      });
    });
  }

  async markLinePaid(loanId: string, lineId: string) {
    return this.tenantPrisma.run(async (tx) => {
      const line = await tx.staffLoanAmortizationLine.findUnique({ where: { id: lineId } });
      if (!line || line.staffLoanId !== loanId) {
        throw new NotFoundException("Amortization line not found");
      }
      if (line.paid) {
        throw new BadRequestException("Amortization line is already marked paid");
      }
      return tx.staffLoanAmortizationLine.update({ where: { id: lineId }, data: { paid: true } });
    });
  }
}
