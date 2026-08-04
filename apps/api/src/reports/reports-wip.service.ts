import { Injectable } from "@nestjs/common";
import { TenantPrismaService } from "../prisma/tenant-prisma.service";
import { WipQueryDto } from "./dto/reports-query.dto";

@Injectable()
export class ReportsWipService {
  constructor(private readonly tenantPrisma: TenantPrismaService) {}

  async wip(query: WipQueryDto) {
    return this.tenantPrisma.run(async (tx) => {
      const cases = await tx.caseFile.findMany({
        where: {
          state: "in_progress",
          businessLine: query.businessLine,
          departmentId: query.department,
          tenantCustomerId: query.customer,
        },
        include: { currentStage: true, tenantCustomer: true },
      });

      const byBusinessLine = new Map<string, number>();
      const byStageType = new Map<string, number>();
      const byCustomer = new Map<string, { customerName: string; count: number }>();

      for (const caseFile of cases) {
        byBusinessLine.set(caseFile.businessLine, (byBusinessLine.get(caseFile.businessLine) ?? 0) + 1);
        const stageType = caseFile.currentStage?.stageType ?? "unknown";
        byStageType.set(stageType, (byStageType.get(stageType) ?? 0) + 1);
        if (caseFile.tenantCustomerId) {
          const entry = byCustomer.get(caseFile.tenantCustomerId) ?? {
            customerName: caseFile.tenantCustomer?.name ?? "Unknown",
            count: 0,
          };
          entry.count += 1;
          byCustomer.set(caseFile.tenantCustomerId, entry);
        }
      }

      return {
        total: cases.length,
        cases: cases.map((c) => ({
          id: c.id,
          code: c.code,
          businessLine: c.businessLine,
          memoType: c.memoType,
          stageType: c.currentStage?.stageType ?? null,
          tenantCustomerId: c.tenantCustomerId,
        })),
        byBusinessLine: Array.from(byBusinessLine.entries()).map(([businessLine, count]) => ({
          businessLine,
          count,
        })),
        byStageType: Array.from(byStageType.entries()).map(([stageType, count]) => ({ stageType, count })),
        byCustomer: Array.from(byCustomer.entries()).map(([tenantCustomerId, entry]) => ({
          tenantCustomerId,
          customerName: entry.customerName,
          count: entry.count,
          sharePct: cases.length > 0 ? (entry.count / cases.length) * 100 : 0,
        })),
      };
    });
  }
}
