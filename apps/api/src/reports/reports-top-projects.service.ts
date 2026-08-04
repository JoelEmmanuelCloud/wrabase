import { Injectable } from "@nestjs/common";
import { TenantPrismaService } from "../prisma/tenant-prisma.service";
import { TopProjectsQueryDto } from "./dto/reports-query.dto";
import { periodRange } from "./period";

@Injectable()
export class ReportsTopProjectsService {
  constructor(private readonly tenantPrisma: TenantPrismaService) {}

  async topProjects(query: TopProjectsQueryDto) {
    const { from, to } = periodRange(query.year, query.month);
    const limit = query.limit ?? 10;

    return this.tenantPrisma.run(async (tx) => {
      const invoices = await tx.invoice.findMany({
        where: { state: { not: "cancelled" }, currency: query.currency, postedAt: { gte: from, lt: to }, caseFileId: { not: null } },
        include: { caseFile: { include: { tenantCustomer: true } } },
      });
      const purchaseOrders = await tx.purchaseOrder.findMany({
        where: { state: "confirmed", currency: query.currency, createdAt: { gte: from, lt: to }, caseFileId: { not: null } },
      });

      const byCase = new Map<
        string,
        { code: string; customerName: string | null; revenue: number; cost: number }
      >();
      for (const invoice of invoices) {
        if (!invoice.caseFileId || !invoice.caseFile) {
          continue;
        }
        const entry = byCase.get(invoice.caseFileId) ?? {
          code: invoice.caseFile.code,
          customerName: invoice.caseFile.tenantCustomer?.name ?? null,
          revenue: 0,
          cost: 0,
        };
        entry.revenue += Number(invoice.amount);
        byCase.set(invoice.caseFileId, entry);
      }
      for (const po of purchaseOrders) {
        if (!po.caseFileId) {
          continue;
        }
        const entry = byCase.get(po.caseFileId);
        if (entry) {
          entry.cost += Number(po.amount);
        }
      }

      const projects = Array.from(byCase.entries())
        .map(([caseFileId, entry]) => ({
          caseFileId,
          code: entry.code,
          customerName: entry.customerName,
          revenue: entry.revenue,
          cost: entry.cost,
          margin: entry.revenue - entry.cost,
        }))
        .sort((a, b) => b.revenue - a.revenue)
        .slice(0, limit);

      return { year: query.year, month: query.month, currency: query.currency, projects };
    });
  }
}
