import { Injectable, NotFoundException } from "@nestjs/common";
import { TenantPrismaService } from "../prisma/tenant-prisma.service";
import { CreatePlanDto } from "./dto/plan.dto";
import { CreateSubscriptionDto } from "./dto/subscription.dto";

@Injectable()
export class PlansService {
  constructor(private readonly tenantPrisma: TenantPrismaService) {}

  listPlans() {
    return this.tenantPrisma.runAsPlatform((tx) => tx.plan.findMany({ orderBy: { createdAt: "desc" } }));
  }

  createPlan(dto: CreatePlanDto) {
    return this.tenantPrisma.runAsPlatform((tx) =>
      tx.plan.create({
        data: {
          name: dto.name,
          baseFee: dto.baseFee,
          perShipmentRate: dto.perShipmentRate,
          perStorageUnitRate: dto.perStorageUnitRate,
          currency: dto.currency,
        },
      }),
    );
  }

  listSubscriptions(tenantId?: string) {
    return this.tenantPrisma.runAsPlatform((tx) =>
      tx.tenantSubscription.findMany({ where: { tenantId }, include: { plan: true }, orderBy: { createdAt: "desc" } }),
    );
  }

  async createSubscription(dto: CreateSubscriptionDto) {
    return this.tenantPrisma.runAsPlatform(async (tx) => {
      const plan = await tx.plan.findUnique({ where: { id: dto.planId } });
      if (!plan) {
        throw new NotFoundException("Plan not found");
      }
      return tx.tenantSubscription.create({
        data: {
          tenantId: dto.tenantId,
          planId: dto.planId,
          cycleAnchor: new Date(dto.cycleAnchor),
          paymentAuthorizationRef: dto.paymentAuthorizationRef,
        },
        include: { plan: true },
      });
    });
  }
}
