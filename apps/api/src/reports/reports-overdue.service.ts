import { Injectable } from "@nestjs/common";
import { TenantPrismaService } from "../prisma/tenant-prisma.service";
import { computeSlaStatus } from "../cases/gate-check";
import { OverdueQueryDto } from "./dto/reports-query.dto";

@Injectable()
export class ReportsOverdueService {
  constructor(private readonly tenantPrisma: TenantPrismaService) {}

  async overdue(query: OverdueQueryDto) {
    return this.tenantPrisma.run(async (tx) => {
      const cases = await tx.caseFile.findMany({
        where: { state: "in_progress", businessLine: query.businessLine, departmentId: query.department },
        include: { currentStage: true, stageInstances: { where: { exitedAt: null }, orderBy: { enteredAt: "desc" } } },
      });

      const rows = cases.map((caseFile) => ({
        id: caseFile.id,
        code: caseFile.code,
        businessLine: caseFile.businessLine,
        departmentId: caseFile.departmentId,
        stageType: caseFile.currentStage?.stageType ?? null,
        enteredCurrentStageAt: caseFile.stageInstances[0]?.enteredAt ?? null,
        slaStatus: computeSlaStatus(caseFile.currentStage, caseFile.stageInstances[0] ?? null),
      }));

      const counts = { green: 0, yellow: 0, red: 0, unknown: 0 };
      for (const row of rows) {
        counts[row.slaStatus ?? "unknown"] += 1;
      }

      return { total: rows.length, counts, cases: rows };
    });
  }
}
