import { Injectable } from "@nestjs/common";
import { TenantPrismaService } from "../prisma/tenant-prisma.service";

@Injectable()
export class WarehouseService {
  constructor(private readonly tenantPrisma: TenantPrismaService) {}

  async dashboard() {
    return this.tenantPrisma.run(async (tx) => {
      const locations = await tx.location.findMany();
      const occupiedByLocation = await tx.storedItem.groupBy({
        by: ["locationId"],
        where: { dispatchedAt: null },
        _sum: { areaSqm: true },
      });
      const occupiedMap = new Map(
        occupiedByLocation.map((row) => [row.locationId, Number(row._sum.areaSqm ?? 0)]),
      );

      const zoneTotals = new Map<string, { totalAreaSqm: number; occupiedAreaSqm: number }>();
      for (const location of locations) {
        const entry = zoneTotals.get(location.zoneType) ?? { totalAreaSqm: 0, occupiedAreaSqm: 0 };
        entry.totalAreaSqm += Number(location.areaSqm);
        entry.occupiedAreaSqm += occupiedMap.get(location.id) ?? 0;
        zoneTotals.set(location.zoneType, entry);
      }
      const zoneUtilization = Array.from(zoneTotals.entries()).map(([zoneType, totals]) => ({
        zoneType,
        totalAreaSqm: totals.totalAreaSqm,
        occupiedAreaSqm: totals.occupiedAreaSqm,
        utilization: totals.totalAreaSqm > 0 ? totals.occupiedAreaSqm / totals.totalAreaSqm : 0,
      }));

      const receiptCounts = await tx.picking.groupBy({ by: ["state"], where: { direction: "in" }, _count: true });
      const dispatchCounts = await tx.picking.groupBy({ by: ["state"], where: { direction: "out" }, _count: true });

      const [dangerous, temperatureSensitive, critical, osd] = await Promise.all([
        tx.storedItem.count({ where: { dispatchedAt: null, dangerous: true } }),
        tx.storedItem.count({ where: { dispatchedAt: null, temperatureSensitive: true } }),
        tx.storedItem.count({ where: { dispatchedAt: null, critical: true } }),
        tx.storedItem.count({ where: { dispatchedAt: null, osd: true } }),
      ]);

      return {
        zoneUtilization,
        receipts: Object.fromEntries(receiptCounts.map((row) => [row.state, row._count])),
        dispatches: Object.fromEntries(dispatchCounts.map((row) => [row.state, row._count])),
        classificationCounts: { dangerous, temperatureSensitive, critical, osd },
      };
    });
  }
}
