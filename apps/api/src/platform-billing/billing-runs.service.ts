import { Injectable, NotFoundException } from "@nestjs/common";
import { UsageMeter } from "@wrabase/db";
import { TenantPrismaService } from "../prisma/tenant-prisma.service";
import { CreateBillingRunDto } from "./dto/billing-run.dto";

const METERS: UsageMeter[] = ["shipment", "storage"];

@Injectable()
export class BillingRunsService {
  constructor(private readonly tenantPrisma: TenantPrismaService) {}

  async run(dto: CreateBillingRunDto) {
    const periodStart = new Date(dto.periodStart);
    const periodEnd = new Date(dto.periodEnd);

    return this.tenantPrisma.runAsPlatform(async (tx) => {
      const subscription = await tx.tenantSubscription.findFirst({
        where: { tenantId: dto.tenantId },
        include: { plan: true },
        orderBy: { createdAt: "desc" },
      });
      if (!subscription) {
        throw new NotFoundException("Tenant has no subscription");
      }

      const aggregates = [];
      const quantityByMeter: Record<UsageMeter, number> = { shipment: 0, storage: 0 };
      for (const meter of METERS) {
        const sum = await tx.usageEvent.aggregate({
          where: { tenantId: dto.tenantId, meter, createdAt: { gte: periodStart, lt: periodEnd } },
          _sum: { quantity: true },
        });
        const quantity = Number(sum._sum.quantity ?? 0);
        quantityByMeter[meter] = quantity;
        const aggregate = await tx.usagePeriodAggregate.upsert({
          where: { tenantId_periodStart_periodEnd_meter: { tenantId: dto.tenantId, periodStart, periodEnd, meter } },
          create: { tenantId: dto.tenantId, periodStart, periodEnd, meter, totalQuantity: quantity },
          update: { totalQuantity: quantity },
        });
        aggregates.push(aggregate);
      }

      const plan = subscription.plan;
      const amount =
        Number(plan.baseFee) +
        quantityByMeter.shipment * Number(plan.perShipmentRate) +
        quantityByMeter.storage * Number(plan.perStorageUnitRate);

      const invoice = await tx.platformInvoice.create({
        data: {
          tenantId: dto.tenantId,
          periodStart,
          periodEnd,
          amount,
          currency: plan.currency,
          status: "issued",
          issuedAt: new Date(),
        },
      });

      return { invoice, aggregates, subscription };
    });
  }
}
