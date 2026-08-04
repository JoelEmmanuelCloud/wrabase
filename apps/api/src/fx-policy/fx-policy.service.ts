import { Injectable } from "@nestjs/common";
import { TenantPrismaService } from "../prisma/tenant-prisma.service";
import { getRequestContext } from "../common/request-context";
import { PutFxPolicyDto } from "./dto/fx-policy.dto";

@Injectable()
export class FxPolicyService {
  constructor(private readonly tenantPrisma: TenantPrismaService) {}

  get() {
    return this.tenantPrisma.run((tx) => tx.fxRatePolicy.findFirst({ orderBy: { createdAt: "desc" } }));
  }

  async put(dto: PutFxPolicyDto) {
    const { tenantId } = getRequestContext();
    return this.tenantPrisma.run(async (tx) => {
      const existing = await tx.fxRatePolicy.findFirst({ orderBy: { createdAt: "desc" } });
      if (existing) {
        return tx.fxRatePolicy.update({
          where: { id: existing.id },
          data: {
            provider: dto.provider,
            stalenessHours: dto.stalenessHours,
            fallbackBehavior: dto.fallbackBehavior,
          },
        });
      }
      return tx.fxRatePolicy.create({
        data: {
          tenantId,
          provider: dto.provider,
          stalenessHours: dto.stalenessHours,
          fallbackBehavior: dto.fallbackBehavior,
        },
      });
    });
  }
}
