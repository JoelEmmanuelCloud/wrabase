import { Injectable } from "@nestjs/common";
import { TenantPrismaService } from "../prisma/tenant-prisma.service";
import { FleetSummaryQueryDto } from "./dto/fleet-summary-query.dto";

interface AssetAccumulator {
  assetId: string;
  assetCode: string;
  minOdometer: number | null;
  maxOdometer: number | null;
  fuelCost: number;
  fuelVolume: number;
  serviceCost: number;
  otherExpense: number;
  accidentsAndFines: number;
}

@Injectable()
export class FleetSummaryService {
  constructor(private readonly tenantPrisma: TenantPrismaService) {}

  async summary(query: FleetSummaryQueryDto) {
    const from = new Date(query.from);
    const to = new Date(query.to);

    return this.tenantPrisma.run(async (tx) => {
      const assets = await tx.fleetAsset.findMany({ where: { ownershipStatus: { not: "sold" } } });
      const acc = new Map<string, AssetAccumulator>();
      const ensure = (assetId: string, assetCode: string) => {
        let entry = acc.get(assetId);
        if (!entry) {
          entry = {
            assetId,
            assetCode,
            minOdometer: null,
            maxOdometer: null,
            fuelCost: 0,
            fuelVolume: 0,
            serviceCost: 0,
            otherExpense: 0,
            accidentsAndFines: 0,
          };
          acc.set(assetId, entry);
        }
        return entry;
      };
      for (const asset of assets) {
        ensure(asset.id, asset.assetCode);
      }

      const noteOdometer = (entry: AssetAccumulator, odometer: number) => {
        entry.minOdometer = entry.minOdometer === null ? odometer : Math.min(entry.minOdometer, odometer);
        entry.maxOdometer = entry.maxOdometer === null ? odometer : Math.max(entry.maxOdometer, odometer);
      };

      const fuelLogs = await tx.fleetAssetFuelLog.findMany({
        where: { date: { gte: from, lt: to }, asset: { ownershipStatus: { not: "sold" } } },
      });
      for (const log of fuelLogs) {
        const entry = acc.get(log.assetId);
        if (!entry) {
          continue;
        }
        entry.fuelCost += Number(log.cost ?? 0);
        entry.fuelVolume += Number(log.volume);
        noteOdometer(entry, Number(log.odometer));
      }

      const serviceLogs = await tx.fleetAssetServiceLog.findMany({
        where: { date: { gte: from, lt: to }, asset: { ownershipStatus: { not: "sold" } } },
      });
      for (const log of serviceLogs) {
        const entry = acc.get(log.assetId);
        if (!entry) {
          continue;
        }
        entry.serviceCost += Number(log.cost ?? 0);
        noteOdometer(entry, Number(log.odometer));
      }

      const expenseLogs = await tx.fleetAssetExpenseLog.findMany({
        where: { date: { gte: from, lt: to }, asset: { ownershipStatus: { not: "sold" } } },
      });
      for (const log of expenseLogs) {
        const entry = acc.get(log.assetId);
        if (!entry) {
          continue;
        }
        entry.otherExpense += Number(log.cost ?? 0);
        if (log.expenseType === "accident" || log.expenseType === "fine") {
          entry.accidentsAndFines += 1;
        }
      }

      const rows = Array.from(acc.values()).map((entry) => ({
        ...entry,
        distance: entry.minOdometer !== null && entry.maxOdometer !== null ? entry.maxOdometer - entry.minOdometer : 0,
        totalExpenses: entry.fuelCost + entry.serviceCost + entry.otherExpense,
        fuelEfficiency:
          entry.minOdometer !== null && entry.maxOdometer !== null && entry.fuelVolume > 0
            ? (entry.maxOdometer - entry.minOdometer) / entry.fuelVolume
            : null,
      }));

      const totals = rows.reduce(
        (sum, row) => ({
          distance: sum.distance + row.distance,
          fuelCost: sum.fuelCost + row.fuelCost,
          fuelVolume: sum.fuelVolume + row.fuelVolume,
          serviceCost: sum.serviceCost + row.serviceCost,
          otherExpense: sum.otherExpense + row.otherExpense,
        }),
        { distance: 0, fuelCost: 0, fuelVolume: 0, serviceCost: 0, otherExpense: 0 },
      );

      const topByServiceCost = [...rows].sort((a, b) => b.serviceCost - a.serviceCost).slice(0, 10);
      const topByTotalExpenses = [...rows].sort((a, b) => b.totalExpenses - a.totalExpenses).slice(0, 10);
      const efficient = rows.filter((r) => r.fuelEfficiency !== null);
      const mostFuelEfficient = [...efficient].sort((a, b) => (b.fuelEfficiency ?? 0) - (a.fuelEfficiency ?? 0)).slice(0, 10);
      const leastFuelEfficient = [...efficient].sort((a, b) => (a.fuelEfficiency ?? 0) - (b.fuelEfficiency ?? 0)).slice(0, 10);
      const mostAccidentsAndFines = [...rows]
        .sort((a, b) => b.accidentsAndFines - a.accidentsAndFines)
        .slice(0, 10);

      return {
        from: query.from,
        to: query.to,
        totals,
        rankings: {
          topByServiceCost,
          topByTotalExpenses,
          mostFuelEfficient,
          leastFuelEfficient,
          mostAccidentsAndFines,
        },
      };
    });
  }
}
