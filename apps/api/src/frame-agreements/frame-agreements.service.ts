import { Injectable, NotFoundException } from "@nestjs/common";
import { PrismaClient } from "@wrabase/db";
import { TenantPrismaService } from "../prisma/tenant-prisma.service";
import { getRequestContext } from "../common/request-context";
import { consumptionStatus } from "../finance/agreement-consumption";
import { CreateFrameAgreementDto, CreateRevisionDto } from "./dto/frame-agreement.dto";

const detailInclude = {
  customers: { include: { tenantCustomer: true } },
  consumptions: true,
};

@Injectable()
export class FrameAgreementsService {
  constructor(private readonly tenantPrisma: TenantPrismaService) {}

  async list(agreementNo?: string) {
    return this.tenantPrisma.run(async (tx) => {
      const all = await tx.frameAgreement.findMany({
        where: { agreementNo },
        orderBy: [{ agreementNo: "asc" }, { revisionNo: "desc" }],
      });
      const latestByAgreementNo = new Map<string, (typeof all)[number]>();
      for (const agreement of all) {
        if (!latestByAgreementNo.has(agreement.agreementNo)) {
          latestByAgreementNo.set(agreement.agreementNo, agreement);
        }
      }
      return Array.from(latestByAgreementNo.values());
    });
  }

  async getById(id: string) {
    const agreement = await this.tenantPrisma.run((tx) => this.findDetail(tx, id));
    if (!agreement) {
      throw new NotFoundException("Frame agreement not found");
    }
    const consumptionWithStatus = agreement.consumptions.map((c) => ({
      ...c,
      status: consumptionStatus(Number(c.committed), Number(agreement.budgetCeiling)),
    }));
    return { ...agreement, consumptions: consumptionWithStatus };
  }

  create(dto: CreateFrameAgreementDto) {
    const { tenantId } = getRequestContext();
    return this.tenantPrisma.run((tx) =>
      tx.frameAgreement.create({
        data: {
          tenantId,
          agreementNo: dto.agreementNo,
          revisionNo: 0,
          currency: dto.currency,
          budgetCeiling: dto.budgetCeiling,
          status: "draft",
          customers: { create: dto.tenantCustomerIds.map((tenantCustomerId) => ({ tenantCustomerId })) },
        },
        include: detailInclude,
      }),
    );
  }

  async createRevision(id: string, dto: CreateRevisionDto) {
    const { tenantId } = getRequestContext();
    return this.tenantPrisma.run(async (tx) => {
      const current = await tx.frameAgreement.findUnique({ where: { id }, include: { customers: true } });
      if (!current) {
        throw new NotFoundException("Frame agreement not found");
      }
      const tenantCustomerIds = dto.tenantCustomerIds ?? current.customers.map((c) => c.tenantCustomerId);
      return tx.frameAgreement.create({
        data: {
          tenantId,
          agreementNo: current.agreementNo,
          revisionNo: current.revisionNo + 1,
          currency: current.currency,
          budgetCeiling: dto.budgetCeiling ?? current.budgetCeiling,
          status: current.status,
          customers: { create: tenantCustomerIds.map((tenantCustomerId) => ({ tenantCustomerId })) },
        },
        include: detailInclude,
      });
    });
  }

  private findDetail(tx: PrismaClient, id: string) {
    return tx.frameAgreement.findUnique({ where: { id }, include: detailInclude });
  }
}
