import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import { randomBytes } from "node:crypto";
import { PrismaClient } from "@wrabase/db";
import { TenantPrismaService } from "../prisma/tenant-prisma.service";
import { getRequestContext } from "../common/request-context";
import { CreatePutawayDto, ResolveMismatchDto, ScanPutawayDto } from "./dto/putaway.dto";

@Injectable()
export class PutawayService {
  constructor(private readonly tenantPrisma: TenantPrismaService) {}

  list() {
    return this.tenantPrisma.run((tx) =>
      tx.putawayTracking.findMany({
        include: { storedItem: true, expectedLocation: true, scannedLocation: true },
        orderBy: { createdAt: "desc" },
      }),
    );
  }

  async create(dto: CreatePutawayDto) {
    const { tenantId } = getRequestContext();
    return this.tenantPrisma.run(async (tx) => {
      const storedItem = await tx.storedItem.findUnique({ where: { id: dto.storedItemId } });
      if (!storedItem) {
        throw new NotFoundException("Stored item not found");
      }
      return tx.putawayTracking.create({
        data: {
          tenantId,
          storedItemId: dto.storedItemId,
          expectedLocationId: dto.expectedLocationId ?? storedItem.locationId,
          state: "pending_scan",
          qrKey: randomBytes(16).toString("hex"),
        },
        include: { storedItem: true, expectedLocation: true, scannedLocation: true },
      });
    });
  }

  async scan(id: string, dto: ScanPutawayDto) {
    return this.tenantPrisma.run(async (tx) => {
      const tracking = await this.requireTracking(tx, id);
      if (tracking.state !== "pending_scan" && tracking.state !== "location_mismatch") {
        throw new BadRequestException(`Cannot scan a putaway tracking record in state "${tracking.state}"`);
      }
      await tx.storedItem.update({ where: { id: tracking.storedItemId }, data: { locationId: dto.locationId } });
      const matched = tracking.expectedLocationId === dto.locationId;
      return tx.putawayTracking.update({
        where: { id },
        data: { scannedLocationId: dto.locationId, state: matched ? "completed" : "location_mismatch" },
        include: { storedItem: true, expectedLocation: true, scannedLocation: true },
      });
    });
  }

  async resolveMismatch(id: string, dto: ResolveMismatchDto) {
    return this.tenantPrisma.run(async (tx) => {
      const tracking = await this.requireTracking(tx, id);
      if (tracking.state !== "location_mismatch") {
        throw new BadRequestException("Putaway tracking record is not in a mismatch state");
      }
      if (dto.acceptScannedLocation) {
        return tx.putawayTracking.update({
          where: { id },
          data: { expectedLocationId: tracking.scannedLocationId, state: "completed" },
          include: { storedItem: true, expectedLocation: true, scannedLocation: true },
        });
      }
      if (tracking.expectedLocationId) {
        await tx.storedItem.update({
          where: { id: tracking.storedItemId },
          data: { locationId: tracking.expectedLocationId },
        });
      }
      return tx.putawayTracking.update({
        where: { id },
        data: { state: "pending_scan", scannedLocationId: null },
        include: { storedItem: true, expectedLocation: true, scannedLocation: true },
      });
    });
  }

  private async requireTracking(tx: PrismaClient, id: string) {
    const tracking = await tx.putawayTracking.findUnique({ where: { id } });
    if (!tracking) {
      throw new NotFoundException("Putaway tracking record not found");
    }
    return tracking;
  }
}
