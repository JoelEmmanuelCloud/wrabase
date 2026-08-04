import { Injectable } from "@nestjs/common";
import { TenantPrismaService } from "../prisma/tenant-prisma.service";
import { getRequestContext } from "../common/request-context";
import { PutProfitShareConfigDto } from "./dto/profit-share.dto";

@Injectable()
export class ProfitShareConfigService {
  constructor(private readonly tenantPrisma: TenantPrismaService) {}

  list() {
    return this.tenantPrisma.run((tx) =>
      tx.vendorProfitShareConfig.findMany({ include: { vendor: true }, orderBy: { createdAt: "desc" } }),
    );
  }

  async put(dto: PutProfitShareConfigDto) {
    const { tenantId } = getRequestContext();
    return this.tenantPrisma.run(async (tx) => {
      await tx.vendorProfitShareConfig.updateMany({ where: { active: true }, data: { active: false } });
      const existing = await tx.vendorProfitShareConfig.findFirst({ where: { vendorId: dto.vendorId } });
      if (existing) {
        return tx.vendorProfitShareConfig.update({
          where: { id: existing.id },
          data: { active: true, profitSharePct: dto.profitSharePct, withholdingTaxPct: dto.withholdingTaxPct },
        });
      }
      return tx.vendorProfitShareConfig.create({
        data: {
          tenantId,
          vendorId: dto.vendorId,
          active: true,
          profitSharePct: dto.profitSharePct,
          withholdingTaxPct: dto.withholdingTaxPct,
        },
      });
    });
  }
}
