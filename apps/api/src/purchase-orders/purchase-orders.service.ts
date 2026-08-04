import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from "@nestjs/common";
import { PrismaClient } from "@wrabase/db";
import { TenantPrismaService } from "../prisma/tenant-prisma.service";
import { getRequestContext } from "../common/request-context";
import { adjustAgreementConsumption } from "../finance/agreement-consumption";
import { CreatePurchaseOrderDto, ListPurchaseOrdersDto } from "./dto/purchase-order.dto";

@Injectable()
export class PurchaseOrdersService {
  constructor(private readonly tenantPrisma: TenantPrismaService) {}

  list(query: ListPurchaseOrdersDto) {
    return this.tenantPrisma.run((tx) =>
      tx.purchaseOrder.findMany({
        where: { caseFileId: query.caseFileId, vendorId: query.vendorId },
        orderBy: { createdAt: "desc" },
      }),
    );
  }

  async getById(id: string) {
    const po = await this.tenantPrisma.run((tx) => tx.purchaseOrder.findUnique({ where: { id } }));
    if (!po) {
      throw new NotFoundException("Purchase order not found");
    }
    return po;
  }

  create(dto: CreatePurchaseOrderDto) {
    const { tenantId } = getRequestContext();
    return this.tenantPrisma.run((tx) =>
      tx.purchaseOrder.create({
        data: {
          tenantId,
          caseFileId: dto.caseFileId,
          vendorId: dto.vendorId,
          currency: dto.currency,
          amount: dto.amount,
          state: "draft",
        },
      }),
    );
  }

  async confirm(id: string) {
    const { tenantId, userId, role } = getRequestContext();
    return this.tenantPrisma.run(async (tx) => {
      const po = await this.requirePo(tx, id);
      if (po.state !== "draft") {
        throw new BadRequestException(`Purchase order must be in "draft" state to confirm, got "${po.state}"`);
      }
      const data: { state: "confirmed"; managerSignedBy?: string; managerSignedOn?: Date } = { state: "confirmed" };
      if (role === "manager" || role === "admin") {
        data.managerSignedBy = userId;
        data.managerSignedOn = new Date();
      }
      const updated = await tx.purchaseOrder.update({ where: { id }, data });
      await adjustAgreementConsumption(tx, tenantId, po.caseFileId, "committed", po.currency, Number(po.amount));
      return updated;
    });
  }

  async managerSign(id: string) {
    const { userId, role } = getRequestContext();
    if (role !== "manager" && role !== "admin") {
      throw new ForbiddenException("Only a manager or admin can provide the manager signature");
    }
    return this.tenantPrisma.run(async (tx) => {
      const po = await this.requirePo(tx, id);
      if (po.state !== "confirmed") {
        throw new BadRequestException("Purchase order must be confirmed before it can be manager-signed");
      }
      if (po.managerSignedBy) {
        throw new BadRequestException("Purchase order has already been manager-signed");
      }
      return tx.purchaseOrder.update({
        where: { id },
        data: { managerSignedBy: userId, managerSignedOn: new Date() },
      });
    });
  }

  async requesterSign(id: string) {
    const { userId } = getRequestContext();
    return this.tenantPrisma.run(async (tx) => {
      const po = await this.requirePo(tx, id);
      if (!po.managerSignedBy) {
        throw new BadRequestException("Manager signature is required before requester sign-off");
      }
      if (po.requesterSignedBy) {
        throw new BadRequestException("Purchase order has already been requester-signed");
      }
      if (po.caseFileId) {
        const caseFile = await tx.caseFile.findUnique({ where: { id: po.caseFileId } });
        if (caseFile && caseFile.requesterUserId !== userId) {
          throw new ForbiddenException("Only the case's original requester can sign this purchase order");
        }
      }
      return tx.purchaseOrder.update({
        where: { id },
        data: { requesterSignedBy: userId, requesterSignedOn: new Date(), readyForPayment: true },
      });
    });
  }

  async cancel(id: string) {
    const { tenantId } = getRequestContext();
    return this.tenantPrisma.run(async (tx) => {
      const po = await this.requirePo(tx, id);
      if (po.state === "cancelled") {
        throw new BadRequestException("Purchase order is already cancelled");
      }
      const wasConfirmed = po.state === "confirmed";
      const updated = await tx.purchaseOrder.update({ where: { id }, data: { state: "cancelled" } });
      if (wasConfirmed) {
        await adjustAgreementConsumption(tx, tenantId, po.caseFileId, "committed", po.currency, -Number(po.amount));
      }
      return updated;
    });
  }

  private async requirePo(tx: PrismaClient, id: string) {
    const po = await tx.purchaseOrder.findUnique({ where: { id } });
    if (!po) {
      throw new NotFoundException("Purchase order not found");
    }
    return po;
  }
}
