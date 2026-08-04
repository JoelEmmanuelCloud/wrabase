import { Injectable, NotFoundException } from "@nestjs/common";
import { TenantPrismaService } from "../prisma/tenant-prisma.service";
import { getRequestContext } from "../common/request-context";
import { CreateShipmentGroupDto, UpdateShipmentGroupDto } from "./dto/shipment-group.dto";

@Injectable()
export class ShipmentGroupsService {
  constructor(private readonly tenantPrisma: TenantPrismaService) {}

  list() {
    return this.tenantPrisma.run((tx) =>
      tx.shipmentGroup.findMany({ orderBy: { createdAt: "desc" } }),
    );
  }

  async getById(id: string) {
    const group = await this.tenantPrisma.run((tx) =>
      tx.shipmentGroup.findUnique({ where: { id }, include: { pickings: true } }),
    );
    if (!group) {
      throw new NotFoundException("Shipment group not found");
    }
    return group;
  }

  create(dto: CreateShipmentGroupDto) {
    const { tenantId } = getRequestContext();
    return this.tenantPrisma.run((tx) =>
      tx.shipmentGroup.create({
        data: {
          tenantId,
          tenantCustomerId: dto.tenantCustomerId,
          type: dto.type,
          name: dto.name,
          etd: dto.etd ? new Date(dto.etd) : undefined,
          eta: dto.eta ? new Date(dto.eta) : undefined,
        },
      }),
    );
  }

  async update(id: string, dto: UpdateShipmentGroupDto) {
    return this.tenantPrisma.run(async (tx) => {
      const existing = await tx.shipmentGroup.findUnique({ where: { id } });
      if (!existing) {
        throw new NotFoundException("Shipment group not found");
      }
      return tx.shipmentGroup.update({
        where: { id },
        data: {
          name: dto.name,
          etd: dto.etd ? new Date(dto.etd) : undefined,
          eta: dto.eta ? new Date(dto.eta) : undefined,
        },
      });
    });
  }
}
