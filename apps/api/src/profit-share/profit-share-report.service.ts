import { Injectable } from "@nestjs/common";
import { TenantPrismaService } from "../prisma/tenant-prisma.service";
import { ProfitShareReportQueryDto } from "./dto/profit-share.dto";

@Injectable()
export class ProfitShareReportService {
  constructor(private readonly tenantPrisma: TenantPrismaService) {}

  async generate(query: ProfitShareReportQueryDto) {
    const from = query.month
      ? new Date(Date.UTC(query.year, query.month - 1, 1))
      : new Date(Date.UTC(query.year, 0, 1));
    const to = query.month
      ? new Date(Date.UTC(query.year, query.month, 1))
      : new Date(Date.UTC(query.year + 1, 0, 1));

    return this.tenantPrisma.run(async (tx) => {
      const activeConfig = await tx.vendorProfitShareConfig.findFirst({ where: { active: true } });
      const excludedVendors = await tx.vendorProfitShareConfig.findMany({ select: { vendorId: true } });
      const excludedVendorIds = excludedVendors.map((v) => v.vendorId);

      const closedCases = await tx.caseFile.findMany({
        where: { state: "closed", updatedAt: { gte: from, lt: to } },
      });

      const lines = [];
      let totalRevenue = 0;
      let totalCost = 0;

      for (const caseFile of closedCases) {
        const [revenueAgg, costAgg] = await Promise.all([
          tx.invoice.aggregate({
            where: { caseFileId: caseFile.id, state: { not: "cancelled" }, currency: query.currency },
            _sum: { amount: true },
          }),
          tx.purchaseOrder.aggregate({
            where: {
              caseFileId: caseFile.id,
              state: { not: "cancelled" },
              currency: query.currency,
              vendorId: { notIn: excludedVendorIds.length > 0 ? excludedVendorIds : undefined },
            },
            _sum: { amount: true },
          }),
        ]);
        const revenue = Number(revenueAgg._sum.amount ?? 0);
        const cost = Number(costAgg._sum.amount ?? 0);
        if (revenue === 0 && cost === 0) {
          continue;
        }
        const margin = revenue - cost;
        const profitShareAmount = activeConfig ? margin * (Number(activeConfig.profitSharePct) / 100) : 0;
        const withholdingTaxAmount = activeConfig
          ? profitShareAmount * (Number(activeConfig.withholdingTaxPct) / 100)
          : 0;
        totalRevenue += revenue;
        totalCost += cost;
        lines.push({
          caseFileId: caseFile.id,
          code: caseFile.code,
          revenue,
          cost,
          margin,
          profitShareAmount,
          withholdingTaxAmount,
          netProfitShare: profitShareAmount - withholdingTaxAmount,
        });
      }

      const totals = lines.reduce(
        (sum, line) => ({
          margin: sum.margin + line.margin,
          profitShareAmount: sum.profitShareAmount + line.profitShareAmount,
          withholdingTaxAmount: sum.withholdingTaxAmount + line.withholdingTaxAmount,
          netProfitShare: sum.netProfitShare + line.netProfitShare,
        }),
        { margin: 0, profitShareAmount: 0, withholdingTaxAmount: 0, netProfitShare: 0 },
      );

      return {
        year: query.year,
        month: query.month,
        currency: query.currency,
        activeVendorId: activeConfig?.vendorId ?? null,
        totalRevenue,
        totalCost,
        totals,
        lines,
      };
    });
  }
}
