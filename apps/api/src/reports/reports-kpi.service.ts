import { Injectable } from "@nestjs/common";
import { PrismaClient } from "@wrabase/db";
import { TenantPrismaService } from "../prisma/tenant-prisma.service";
import { KpiQueryDto } from "./dto/reports-query.dto";
import { periodRange, trend } from "./period";

@Injectable()
export class ReportsKpiService {
  constructor(private readonly tenantPrisma: TenantPrismaService) {}

  async kpi(query: KpiQueryDto) {
    const { from, to } = periodRange(query.year, query.month);

    return this.tenantPrisma.run(async (tx) => {
      const financialHealth = await this.financialHealth(tx, query.currency);

      const invoices = await tx.invoice.findMany({
        where: { state: { not: "cancelled" }, currency: query.currency, postedAt: { gte: from, lt: to } },
        include: { caseFile: true },
      });
      const purchaseOrders = await tx.purchaseOrder.findMany({
        where: { state: "confirmed", currency: query.currency, createdAt: { gte: from, lt: to } },
        include: { caseFile: true },
      });

      const matchesFilters = (caseFile: { businessLine: string; departmentId: string | null } | null) => {
        if (!caseFile) {
          return !query.businessLine && !query.department;
        }
        if (query.businessLine && caseFile.businessLine !== query.businessLine) {
          return false;
        }
        if (query.department && caseFile.departmentId !== query.department) {
          return false;
        }
        return true;
      };

      const filteredInvoices = invoices.filter(
        (invoice) => matchesFilters(invoice.caseFile) && (!query.customer || invoice.tenantCustomerId === query.customer),
      );
      const filteredPos = purchaseOrders.filter((po) => matchesFilters(po.caseFile));

      const byBusinessLine = new Map<string, { revenue: number; cost: number }>();
      for (const invoice of filteredInvoices) {
        const key = invoice.caseFile?.businessLine ?? "unlinked";
        const entry = byBusinessLine.get(key) ?? { revenue: 0, cost: 0 };
        entry.revenue += Number(invoice.amount);
        byBusinessLine.set(key, entry);
      }
      for (const po of filteredPos) {
        const key = po.caseFile?.businessLine ?? "unlinked";
        const entry = byBusinessLine.get(key) ?? { revenue: 0, cost: 0 };
        entry.cost += Number(po.amount);
        byBusinessLine.set(key, entry);
      }

      const byCustomer = new Map<string, { customerName: string; revenue: number }>();
      const customerIds = [...new Set(filteredInvoices.map((i) => i.tenantCustomerId))];
      const customers = await tx.tenantCustomer.findMany({ where: { id: { in: customerIds } } });
      const customerNameById = new Map(customers.map((c) => [c.id, c.name]));
      for (const invoice of filteredInvoices) {
        const entry = byCustomer.get(invoice.tenantCustomerId) ?? {
          customerName: customerNameById.get(invoice.tenantCustomerId) ?? "Unknown",
          revenue: 0,
        };
        entry.revenue += Number(invoice.amount);
        byCustomer.set(invoice.tenantCustomerId, entry);
      }
      const totalRevenue = Array.from(byCustomer.values()).reduce((sum, c) => sum + c.revenue, 0);

      return {
        year: query.year,
        month: query.month,
        currency: query.currency,
        financialHealth,
        mmr: {
          byBusinessLine: Array.from(byBusinessLine.entries()).map(([businessLine, figures]) => ({
            businessLine,
            revenue: figures.revenue,
            cost: figures.cost,
            margin: figures.revenue - figures.cost,
          })),
          byCustomer: Array.from(byCustomer.entries()).map(([tenantCustomerId, figures]) => ({
            tenantCustomerId,
            customerName: figures.customerName,
            revenue: figures.revenue,
            sharePct: totalRevenue > 0 ? (figures.revenue / totalRevenue) * 100 : 0,
          })),
        },
      };
    });
  }

  private async financialHealth(tx: PrismaClient, currency: string) {
    const now = new Date();
    const currentStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
    const nextMonthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1));
    const previousStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 1));

    const [invoicedThis, invoicedLast, bookedThis, bookedLast] = await Promise.all([
      tx.invoice.aggregate({
        where: { state: { not: "cancelled" }, currency, postedAt: { gte: currentStart, lt: nextMonthStart } },
        _sum: { amount: true },
      }),
      tx.invoice.aggregate({
        where: { state: { not: "cancelled" }, currency, postedAt: { gte: previousStart, lt: currentStart } },
        _sum: { amount: true },
      }),
      tx.purchaseOrder.aggregate({
        where: { state: "confirmed", currency, createdAt: { gte: currentStart, lt: nextMonthStart } },
        _sum: { amount: true },
      }),
      tx.purchaseOrder.aggregate({
        where: { state: "confirmed", currency, createdAt: { gte: previousStart, lt: currentStart } },
        _sum: { amount: true },
      }),
    ]);

    const invoicedRevenueThis = Number(invoicedThis._sum.amount ?? 0);
    const invoicedRevenueLast = Number(invoicedLast._sum.amount ?? 0);
    const bookedCostThis = Number(bookedThis._sum.amount ?? 0);
    const bookedCostLast = Number(bookedLast._sum.amount ?? 0);
    const marginThis = invoicedRevenueThis - bookedCostThis;
    const marginLast = invoicedRevenueLast - bookedCostLast;
    const marginPctThis = invoicedRevenueThis > 0 ? (marginThis / invoicedRevenueThis) * 100 : 0;
    const marginPctLast = invoicedRevenueLast > 0 ? (marginLast / invoicedRevenueLast) * 100 : 0;

    return {
      invoicedRevenue: trend(invoicedRevenueThis, invoicedRevenueLast),
      bookedCost: trend(bookedCostThis, bookedCostLast),
      grossMargin: { ...trend(marginThis, marginLast), pct: trend(marginPctThis, marginPctLast) },
    };
  }
}
