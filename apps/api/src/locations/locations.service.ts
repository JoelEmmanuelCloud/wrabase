import { Injectable, NotFoundException } from "@nestjs/common";
import { PrismaClient } from "@wrabase/db";
import { TenantPrismaService } from "../prisma/tenant-prisma.service";
import { getRequestContext } from "../common/request-context";
import { CreateLocationDto, UpdateLocationDto } from "./dto/location.dto";

@Injectable()
export class LocationsService {
  constructor(private readonly tenantPrisma: TenantPrismaService) {}

  async list() {
    return this.tenantPrisma.run(async (tx) => {
      const locations = await tx.location.findMany({ orderBy: { name: "asc" } });
      return Promise.all(locations.map((location) => this.withUtilization(tx, location)));
    });
  }

  async getById(id: string) {
    const location = await this.tenantPrisma.run(async (tx) => {
      const found = await tx.location.findUnique({ where: { id } });
      return found ? this.withUtilization(tx, found) : null;
    });
    if (!location) {
      throw new NotFoundException("Location not found");
    }
    return location;
  }

  create(dto: CreateLocationDto) {
    const { tenantId } = getRequestContext();
    return this.tenantPrisma.run((tx) => tx.location.create({ data: { tenantId, ...dto } }));
  }

  async update(id: string, dto: UpdateLocationDto) {
    return this.tenantPrisma.run(async (tx) => {
      const existing = await tx.location.findUnique({ where: { id } });
      if (!existing) {
        throw new NotFoundException("Location not found");
      }
      return tx.location.update({ where: { id }, data: dto });
    });
  }

  private async withUtilization<T extends { id: string; areaSqm: unknown }>(tx: PrismaClient, location: T) {
    const occupied = await tx.storedItem.aggregate({
      where: { locationId: location.id, dispatchedAt: null },
      _sum: { areaSqm: true },
    });
    const occupiedAreaSqm = Number(occupied._sum.areaSqm ?? 0);
    const areaSqm = Number(location.areaSqm);
    return {
      ...location,
      occupiedAreaSqm,
      utilization: areaSqm > 0 ? occupiedAreaSqm / areaSqm : 0,
    };
  }
}
