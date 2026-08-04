import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import { PrismaClient } from "@wrabase/db";
import { TenantPrismaService } from "../prisma/tenant-prisma.service";
import { getRequestContext } from "../common/request-context";
import { CreateSaleOrderDto, ListSaleOrdersDto } from "./dto/sale-order.dto";

@Injectable()
export class SaleOrdersService {
  constructor(private readonly tenantPrisma: TenantPrismaService) {}

  list(query: ListSaleOrdersDto) {
    return this.tenantPrisma.run((tx) =>
      tx.saleOrder.findMany({
        where: { caseFileId: query.caseFileId, tenantCustomerId: query.tenantCustomerId },
        orderBy: { createdAt: "desc" },
      }),
    );
  }

  async getById(id: string) {
    const so = await this.tenantPrisma.run((tx) => tx.saleOrder.findUnique({ where: { id } }));
    if (!so) {
      throw new NotFoundException("Sale order not found");
    }
    return so;
  }

  create(dto: CreateSaleOrderDto) {
    const { tenantId } = getRequestContext();
    return this.tenantPrisma.run((tx) =>
      tx.saleOrder.create({
        data: {
          tenantId,
          caseFileId: dto.caseFileId,
          tenantCustomerId: dto.tenantCustomerId,
          currency: dto.currency,
          amount: dto.amount,
          state: "draft",
          customerCode: dto.customerCode,
          customerReference: dto.customerReference,
          customerProject: dto.customerProject,
          internalReference: dto.internalReference,
          blNumber: dto.blNumber,
        },
      }),
    );
  }

  async confirm(id: string) {
    return this.tenantPrisma.run(async (tx) => {
      const so = await this.requireSo(tx, id);
      if (so.state !== "draft") {
        throw new BadRequestException(`Sale order must be in "draft" state to confirm, got "${so.state}"`);
      }
      return tx.saleOrder.update({ where: { id }, data: { state: "confirmed" } });
    });
  }

  async cancel(id: string) {
    return this.tenantPrisma.run(async (tx) => {
      const so = await this.requireSo(tx, id);
      if (so.state === "cancelled") {
        throw new BadRequestException("Sale order is already cancelled");
      }
      return tx.saleOrder.update({ where: { id }, data: { state: "cancelled" } });
    });
  }

  private async requireSo(tx: PrismaClient, id: string) {
    const so = await tx.saleOrder.findUnique({ where: { id } });
    if (!so) {
      throw new NotFoundException("Sale order not found");
    }
    return so;
  }
}
