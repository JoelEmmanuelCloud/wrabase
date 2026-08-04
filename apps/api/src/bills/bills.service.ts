import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import { PrismaClient } from "@wrabase/db";
import { TenantPrismaService } from "../prisma/tenant-prisma.service";
import { getRequestContext } from "../common/request-context";
import { CreateBillDto, ListBillsDto } from "./dto/bill.dto";

@Injectable()
export class BillsService {
  constructor(private readonly tenantPrisma: TenantPrismaService) {}

  list(query: ListBillsDto) {
    return this.tenantPrisma.run((tx) =>
      tx.bill.findMany({
        where: { purchaseOrderId: query.purchaseOrderId, vendorId: query.vendorId },
        orderBy: { createdAt: "desc" },
      }),
    );
  }

  async getById(id: string) {
    const bill = await this.tenantPrisma.run((tx) => tx.bill.findUnique({ where: { id } }));
    if (!bill) {
      throw new NotFoundException("Bill not found");
    }
    return bill;
  }

  create(dto: CreateBillDto) {
    const { tenantId } = getRequestContext();
    return this.tenantPrisma.run((tx) =>
      tx.bill.create({
        data: {
          tenantId,
          purchaseOrderId: dto.purchaseOrderId,
          vendorId: dto.vendorId,
          currency: dto.currency,
          amount: dto.amount,
          state: "draft",
        },
      }),
    );
  }

  async post(id: string) {
    return this.tenantPrisma.run(async (tx) => {
      const bill = await this.requireBill(tx, id);
      if (bill.state !== "draft") {
        throw new BadRequestException(`Bill must be in "draft" state to post, got "${bill.state}"`);
      }
      return tx.bill.update({ where: { id }, data: { state: "posted" } });
    });
  }

  async cancel(id: string) {
    return this.tenantPrisma.run(async (tx) => {
      const bill = await this.requireBill(tx, id);
      if (bill.state === "paid") {
        throw new BadRequestException("Cannot cancel a paid bill");
      }
      return tx.bill.update({ where: { id }, data: { state: "cancelled" } });
    });
  }

  private async requireBill(tx: PrismaClient, id: string) {
    const bill = await tx.bill.findUnique({ where: { id } });
    if (!bill) {
      throw new NotFoundException("Bill not found");
    }
    return bill;
  }
}
