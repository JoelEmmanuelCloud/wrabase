import { ForbiddenException, Injectable, NotFoundException } from "@nestjs/common";
import { PrismaClient } from "@wrabase/db";
import { TenantPrismaService } from "../prisma/tenant-prisma.service";
import { getRequestContext } from "../common/request-context";
import { CreateFleetAssetDto, ListFleetAssetsDto, UpdateFleetAssetDto } from "./dto/fleet-asset.dto";
import { CreateFuelLogDto } from "./dto/logs.dto";
import { CreateServiceLogDto, UpdateServiceLogDto } from "./dto/logs.dto";
import { CreateExpenseLogDto } from "./dto/logs.dto";
import { AssignDriverDto } from "./dto/assign-driver.dto";
import { PutBudgetDto } from "./dto/budget.dto";
import { postFleetCost } from "./fleet-cost-posting";

@Injectable()
export class FleetAssetsService {
  constructor(private readonly tenantPrisma: TenantPrismaService) {}

  list(query: ListFleetAssetsDto) {
    return this.tenantPrisma.run((tx) =>
      tx.fleetAsset.findMany({
        where: {
          assetType: query.assetType,
          status: query.status,
          ownershipStatus: query.ownershipStatus ?? { not: "sold" },
        },
        orderBy: { assetCode: "asc" },
      }),
    );
  }

  async getById(id: string) {
    const asset = await this.tenantPrisma.run((tx) =>
      tx.fleetAsset.findUnique({
        where: { id },
        include: { currentDriver: true },
      }),
    );
    if (!asset) {
      throw new NotFoundException("Fleet asset not found");
    }
    return asset;
  }

  create(dto: CreateFleetAssetDto) {
    this.requireFleetWrite();
    const { tenantId } = getRequestContext();
    return this.tenantPrisma.run((tx) =>
      tx.fleetAsset.create({
        data: {
          tenantId,
          assetCode: dto.assetCode,
          assetType: dto.assetType,
          make: dto.make,
          model: dto.model,
          year: dto.year,
          vinSerialNumber: dto.vinSerialNumber,
          tankCapacity: dto.tankCapacity,
          fuelType: dto.fuelType ?? "none",
          garageLocation: dto.garageLocation,
          insuranceCompany: dto.insuranceCompany,
          insurancePolicyNumber: dto.insurancePolicyNumber,
          ownershipStatus: dto.ownershipStatus ?? "owned",
          analyticAccountId: `FLEET-${dto.assetCode}`,
        },
      }),
    );
  }

  async update(id: string, dto: UpdateFleetAssetDto) {
    this.requireFleetWrite();
    return this.tenantPrisma.run(async (tx) => {
      const existing = await tx.fleetAsset.findUnique({ where: { id } });
      if (!existing) {
        throw new NotFoundException("Fleet asset not found");
      }
      return tx.fleetAsset.update({ where: { id }, data: dto });
    });
  }

  async assignDriver(id: string, dto: AssignDriverDto) {
    this.requireFleetWrite();
    const { tenantId } = getRequestContext();
    return this.tenantPrisma.run(async (tx) => {
      const asset = await this.requireAsset(tx, id);
      const now = new Date();
      if (asset.currentDriverId) {
        const openHistory = await tx.fleetAssetDriverHistory.findFirst({
          where: { assetId: id, driverId: asset.currentDriverId, dateEnd: null },
          orderBy: { dateStart: "desc" },
        });
        if (openHistory) {
          await tx.fleetAssetDriverHistory.update({ where: { id: openHistory.id }, data: { dateEnd: now } });
        }
      }
      await tx.fleetAssetDriverHistory.create({
        data: { tenantId, assetId: id, driverId: dto.driverId, dateStart: now, notes: dto.notes },
      });
      return tx.fleetAsset.update({ where: { id }, data: { currentDriverId: dto.driverId } });
    });
  }

  async listFuelLogs(assetId: string) {
    await this.getById(assetId);
    return this.tenantPrisma.run((tx) => tx.fleetAssetFuelLog.findMany({ where: { assetId }, orderBy: { date: "desc" } }));
  }

  async createFuelLog(assetId: string, dto: CreateFuelLogDto) {
    const { tenantId, userId, role } = getRequestContext();
    return this.tenantPrisma.run(async (tx) => {
      const asset = await this.requireAsset(tx, assetId);
      if (role === "driver" && asset.currentDriverId !== userId) {
        throw new ForbiddenException("Drivers may only log fuel against their currently-assigned vehicle");
      }
      const date = new Date(dto.date);
      const log = await tx.fleetAssetFuelLog.create({
        data: {
          tenantId,
          assetId,
          date,
          cost: dto.cost,
          currency: dto.currency,
          odometer: dto.odometer,
          volume: dto.volume,
        },
      });
      if (dto.odometer > Number(asset.lastOdometer)) {
        await tx.fleetAsset.update({ where: { id: assetId }, data: { lastOdometer: dto.odometer } });
      }
      const journalEntryId = await postFleetCost(
        tx,
        tenantId,
        asset,
        dto.cost,
        dto.currency,
        date,
        `Fuel log for ${asset.assetCode}`,
      );
      if (journalEntryId) {
        await tx.fleetAssetFuelLog.update({ where: { id: log.id }, data: { accountMoveId: journalEntryId } });
      }
      return tx.fleetAssetFuelLog.findUnique({ where: { id: log.id } });
    });
  }

  async listServiceLogs(assetId: string) {
    await this.getById(assetId);
    return this.tenantPrisma.run((tx) =>
      tx.fleetAssetServiceLog.findMany({ where: { assetId }, orderBy: { date: "desc" } }),
    );
  }

  async createServiceLog(assetId: string, dto: CreateServiceLogDto) {
    this.requireFleetWrite();
    const { tenantId } = getRequestContext();
    return this.tenantPrisma.run(async (tx) => {
      const asset = await this.requireAsset(tx, assetId);
      const date = new Date(dto.date);
      const log = await tx.fleetAssetServiceLog.create({
        data: {
          tenantId,
          assetId,
          date,
          cost: dto.cost,
          currency: dto.currency,
          serviceType: dto.serviceType,
          odometer: dto.odometer,
          location: dto.location,
          vendorId: dto.vendorId,
          state: "in_progress",
        },
      });
      if (dto.odometer > Number(asset.lastOdometer)) {
        await tx.fleetAsset.update({ where: { id: assetId }, data: { lastOdometer: dto.odometer } });
      }
      await tx.fleetAsset.update({ where: { id: assetId }, data: { status: "under_repair" } });
      const journalEntryId = await postFleetCost(
        tx,
        tenantId,
        asset,
        dto.cost,
        dto.currency,
        date,
        `Service log for ${asset.assetCode}`,
      );
      if (journalEntryId) {
        await tx.fleetAssetServiceLog.update({ where: { id: log.id }, data: { accountMoveId: journalEntryId } });
      }
      return tx.fleetAssetServiceLog.findUnique({ where: { id: log.id } });
    });
  }

  async updateServiceLog(assetId: string, logId: string, dto: UpdateServiceLogDto) {
    this.requireFleetWrite();
    return this.tenantPrisma.run(async (tx) => {
      const log = await tx.fleetAssetServiceLog.findUnique({ where: { id: logId } });
      if (!log || log.assetId !== assetId) {
        throw new NotFoundException("Service log not found");
      }
      const updated = await tx.fleetAssetServiceLog.update({ where: { id: logId }, data: { state: dto.state } });
      if (dto.state === "done") {
        const stillOpen = await tx.fleetAssetServiceLog.findFirst({
          where: { assetId, state: "in_progress" },
        });
        if (!stillOpen) {
          await tx.fleetAsset.update({ where: { id: assetId }, data: { status: "available" } });
        }
      }
      return updated;
    });
  }

  async listExpenseLogs(assetId: string) {
    await this.getById(assetId);
    return this.tenantPrisma.run((tx) =>
      tx.fleetAssetExpenseLog.findMany({ where: { assetId }, orderBy: { date: "desc" } }),
    );
  }

  async createExpenseLog(assetId: string, dto: CreateExpenseLogDto) {
    this.requireFleetWrite();
    const { tenantId } = getRequestContext();
    return this.tenantPrisma.run(async (tx) => {
      const asset = await this.requireAsset(tx, assetId);
      const date = new Date(dto.date);
      const log = await tx.fleetAssetExpenseLog.create({
        data: {
          tenantId,
          assetId,
          date,
          cost: dto.cost,
          currency: dto.currency,
          expenseType: dto.expenseType,
          description: dto.description,
        },
      });
      const journalEntryId = await postFleetCost(
        tx,
        tenantId,
        asset,
        dto.cost,
        dto.currency,
        date,
        `Expense log for ${asset.assetCode}`,
      );
      if (journalEntryId) {
        await tx.fleetAssetExpenseLog.update({ where: { id: log.id }, data: { accountMoveId: journalEntryId } });
      }
      return tx.fleetAssetExpenseLog.findUnique({ where: { id: log.id } });
    });
  }

  async getBudget(assetId: string, year: number) {
    await this.getById(assetId);
    return this.tenantPrisma.run((tx) => this.buildBudgetView(tx, assetId, year));
  }

  async putBudget(assetId: string, dto: PutBudgetDto) {
    this.requireFleetWrite();
    const { tenantId } = getRequestContext();
    return this.tenantPrisma.run(async (tx) => {
      await this.requireAsset(tx, assetId);
      await tx.fleetAssetBudget.upsert({
        where: { assetId_year: { assetId, year: dto.year } },
        create: {
          tenantId,
          assetId,
          year: dto.year,
          plannedServiceBudget: dto.plannedServiceBudget,
          unplannedServiceBudget: dto.unplannedServiceBudget,
          fuelBudget: dto.fuelBudget,
          otherExpenseBudget: dto.otherExpenseBudget,
        },
        update: {
          plannedServiceBudget: dto.plannedServiceBudget,
          unplannedServiceBudget: dto.unplannedServiceBudget,
          fuelBudget: dto.fuelBudget,
          otherExpenseBudget: dto.otherExpenseBudget,
        },
      });
      return this.buildBudgetView(tx, assetId, dto.year);
    });
  }

  private async buildBudgetView(tx: PrismaClient, assetId: string, year: number) {
    const budget = await tx.fleetAssetBudget.findUnique({ where: { assetId_year: { assetId, year } } });
    const actual = await this.computeActual(tx, assetId, year);
    const planned = {
      plannedServiceBudget: Number(budget?.plannedServiceBudget ?? 0),
      unplannedServiceBudget: Number(budget?.unplannedServiceBudget ?? 0),
      fuelBudget: Number(budget?.fuelBudget ?? 0),
      otherExpenseBudget: Number(budget?.otherExpenseBudget ?? 0),
    };
    return {
      assetId,
      year,
      budget: planned,
      actual,
      variance: {
        plannedService: planned.plannedServiceBudget - actual.plannedService,
        unplannedService: planned.unplannedServiceBudget - actual.unplannedService,
        fuel: planned.fuelBudget - actual.fuel,
        otherExpense: planned.otherExpenseBudget - actual.otherExpense,
      },
    };
  }

  private async computeActual(tx: PrismaClient, assetId: string, year: number) {
    const from = new Date(Date.UTC(year, 0, 1));
    const to = new Date(Date.UTC(year + 1, 0, 1));

    const [plannedService, unplannedService, fuel, otherExpense] = await Promise.all([
      tx.fleetAssetServiceLog.aggregate({
        where: { assetId, serviceType: "planned", date: { gte: from, lt: to } },
        _sum: { cost: true },
      }),
      tx.fleetAssetServiceLog.aggregate({
        where: { assetId, serviceType: "unplanned", date: { gte: from, lt: to } },
        _sum: { cost: true },
      }),
      tx.fleetAssetFuelLog.aggregate({
        where: { assetId, date: { gte: from, lt: to } },
        _sum: { cost: true },
      }),
      tx.fleetAssetExpenseLog.aggregate({
        where: { assetId, date: { gte: from, lt: to } },
        _sum: { cost: true },
      }),
    ]);

    return {
      plannedService: Number(plannedService._sum.cost ?? 0),
      unplannedService: Number(unplannedService._sum.cost ?? 0),
      fuel: Number(fuel._sum.cost ?? 0),
      otherExpense: Number(otherExpense._sum.cost ?? 0),
    };
  }

  private requireFleetWrite() {
    const { role } = getRequestContext();
    if (role === "driver") {
      throw new ForbiddenException("Drivers have read-only access to fleet data");
    }
  }

  private async requireAsset(tx: PrismaClient, id: string) {
    const asset = await tx.fleetAsset.findUnique({ where: { id } });
    if (!asset) {
      throw new NotFoundException("Fleet asset not found");
    }
    return asset;
  }
}
