import { Injectable } from "@nestjs/common";
import { TenantPrismaService } from "../prisma/tenant-prisma.service";
import { SalesByDepartmentQueryDto } from "./dto/reports-query.dto";
import { periodRange } from "./period";

@Injectable()
export class ReportsSalesService {
  constructor(private readonly tenantPrisma: TenantPrismaService) {}

  async salesByDepartment(query: SalesByDepartmentQueryDto) {
    const { from, to } = periodRange(query.year, query.month);

    return this.tenantPrisma.run(async (tx) => {
      const saleOrders = await tx.saleOrder.findMany({
        where: {
          state: "confirmed",
          currency: query.currency,
          createdAt: { gte: from, lt: to },
          caseFile: query.department ? { departmentId: query.department } : undefined,
        },
        include: { caseFile: { include: { department: true } } },
      });

      const byDepartment = new Map<string, { departmentName: string; amount: number; count: number }>();
      for (const saleOrder of saleOrders) {
        const departmentId = saleOrder.caseFile?.departmentId ?? "unassigned";
        const departmentName = saleOrder.caseFile?.department?.name ?? "Unassigned";
        const entry = byDepartment.get(departmentId) ?? { departmentName, amount: 0, count: 0 };
        entry.amount += Number(saleOrder.amount);
        entry.count += 1;
        byDepartment.set(departmentId, entry);
      }

      return {
        year: query.year,
        month: query.month,
        currency: query.currency,
        departments: Array.from(byDepartment.entries()).map(([departmentId, entry]) => ({
          departmentId,
          departmentName: entry.departmentName,
          amount: entry.amount,
          orderCount: entry.count,
        })),
      };
    });
  }
}
