import { ConflictException, Injectable, NotFoundException } from "@nestjs/common";
import { Prisma, withTenant } from "@wrabase/db";
import { TenantPrismaService } from "../prisma/tenant-prisma.service";
import { computeStoredItemUsage } from "../storage-report/storage-computation";
import { RecordShipmentUsageDto, RecordStorageUsageDto } from "./dto/usage-event.dto";
import { periodRange } from "../reports/period";

@Injectable()
export class UsageEventsService {
  constructor(private readonly tenantPrisma: TenantPrismaService) {}

  list(tenantId?: string) {
    return this.tenantPrisma.runAsPlatform((tx) =>
      tx.usageEvent.findMany({ where: { tenantId }, orderBy: { createdAt: "desc" } }),
    );
  }

  async recordShipmentUsage(dto: RecordShipmentUsageDto) {
    const caseFile = await withTenant(dto.tenantId, (tx) => tx.caseFile.findUnique({ where: { id: dto.caseFileId } }));
    if (!caseFile) {
      throw new NotFoundException("Case not found");
    }
    if (caseFile.businessLine !== "transport") {
      throw new ConflictException("Only transport business-line cases emit a shipment usage event");
    }
    if (caseFile.state !== "closed") {
      throw new ConflictException("Shipment usage is only recorded once the case reaches its closed state");
    }

    const idempotencyKey = `shipment:${dto.caseFileId}`;
    return this.tenantPrisma.runAsPlatform(async (tx) => {
      const existing = await tx.usageEvent.findUnique({ where: { idempotencyKey } });
      if (existing) {
        return existing;
      }
      try {
        return await tx.usageEvent.create({
          data: {
            tenantId: dto.tenantId,
            meter: "shipment",
            quantity: 1,
            sourceRef: dto.caseFileId,
            idempotencyKey,
          },
        });
      } catch (error) {
        if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
          const race = await tx.usageEvent.findUnique({ where: { idempotencyKey } });
          if (race) {
            return race;
          }
        }
        throw error;
      }
    });
  }

  async recordStorageUsage(dto: RecordStorageUsageDto, year: number, month: number) {
    const { from, to } = periodRange(year, month);
    const idempotencyKey = `storage:${dto.tenantId}:${from.toISOString()}:${to.toISOString()}`;

    const totalAreaDays = await withTenant(dto.tenantId, async (tx) => {
      const customers = await tx.tenantCustomer.findMany();
      let total = 0;
      for (const customer of customers) {
        const usage = await computeStoredItemUsage(tx, customer.id, from, to);
        total += usage.reduce((sum, item) => sum + item.areaSqm * item.storageDays, 0);
      }
      return total;
    });

    return this.tenantPrisma.runAsPlatform(async (tx) => {
      const existing = await tx.usageEvent.findUnique({ where: { idempotencyKey } });
      if (existing) {
        return existing;
      }
      try {
        return await tx.usageEvent.create({
          data: {
            tenantId: dto.tenantId,
            meter: "storage",
            quantity: totalAreaDays,
            sourceRef: `${from.toISOString()}:${to.toISOString()}`,
            idempotencyKey,
          },
        });
      } catch (error) {
        if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
          const race = await tx.usageEvent.findUnique({ where: { idempotencyKey } });
          if (race) {
            return race;
          }
        }
        throw error;
      }
    });
  }
}
