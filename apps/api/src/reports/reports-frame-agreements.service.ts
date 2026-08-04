import { Injectable } from "@nestjs/common";
import { TenantPrismaService } from "../prisma/tenant-prisma.service";
import { consumptionStatus } from "../finance/agreement-consumption";
import { FrameAgreementsReportQueryDto } from "./dto/reports-query.dto";

@Injectable()
export class ReportsFrameAgreementsService {
  constructor(private readonly tenantPrisma: TenantPrismaService) {}

  async frameAgreements(query: FrameAgreementsReportQueryDto) {
    return this.tenantPrisma.run(async (tx) => {
      const all = await tx.frameAgreement.findMany({
        include: { consumptions: true },
        orderBy: [{ agreementNo: "asc" }, { revisionNo: "desc" }],
      });
      const latestByAgreementNo = new Map<string, (typeof all)[number]>();
      for (const agreement of all) {
        if (!latestByAgreementNo.has(agreement.agreementNo)) {
          latestByAgreementNo.set(agreement.agreementNo, agreement);
        }
      }

      const agreements = Array.from(latestByAgreementNo.values())
        .filter((agreement) => !query.currency || agreement.currency === query.currency)
        .map((agreement) => {
          const consumption = agreement.consumptions.find((c) => c.currency === agreement.currency);
          const committed = Number(consumption?.committed ?? 0);
          return {
            id: agreement.id,
            agreementNo: agreement.agreementNo,
            revisionNo: agreement.revisionNo,
            currency: agreement.currency,
            budgetCeiling: Number(agreement.budgetCeiling),
            committed,
            invoiced: Number(consumption?.invoiced ?? 0),
            paid: Number(consumption?.paid ?? 0),
            utilizationPct: Number(agreement.budgetCeiling) > 0 ? (committed / Number(agreement.budgetCeiling)) * 100 : 0,
            status: consumptionStatus(committed, Number(agreement.budgetCeiling)),
          };
        });

      return { agreements };
    });
  }
}
