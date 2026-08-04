import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import { PrismaClient } from "@wrabase/db";
import { TenantPrismaService } from "../prisma/tenant-prisma.service";
import { getRequestContext } from "../common/request-context";
import { adjustAgreementConsumption } from "../finance/agreement-consumption";
import { CreateInvoiceDto, ListInvoicesDto, PostInvoiceDto } from "./dto/invoice.dto";

@Injectable()
export class InvoicesService {
  constructor(private readonly tenantPrisma: TenantPrismaService) {}

  list(query: ListInvoicesDto) {
    return this.tenantPrisma.run((tx) =>
      tx.invoice.findMany({
        where: { caseFileId: query.caseFileId, tenantCustomerId: query.tenantCustomerId },
        orderBy: { createdAt: "desc" },
      }),
    );
  }

  async getById(id: string) {
    const invoice = await this.tenantPrisma.run((tx) => tx.invoice.findUnique({ where: { id } }));
    if (!invoice) {
      throw new NotFoundException("Invoice not found");
    }
    return invoice;
  }

  create(dto: CreateInvoiceDto) {
    const { tenantId } = getRequestContext();
    return this.tenantPrisma.run((tx) =>
      tx.invoice.create({
        data: {
          tenantId,
          caseFileId: dto.caseFileId,
          saleOrderId: dto.saleOrderId,
          tenantCustomerId: dto.tenantCustomerId,
          requirementId: dto.requirementId,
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

  async post(id: string, dto: PostInvoiceDto) {
    const { tenantId } = getRequestContext();
    return this.tenantPrisma.run(async (tx) => {
      const invoice = await this.requireInvoice(tx, id);
      if (invoice.state !== "draft") {
        throw new BadRequestException(`Invoice must be in "draft" state to post, got "${invoice.state}"`);
      }

      if (invoice.caseFileId) {
        const openPurchaseOrders = await tx.purchaseOrder.findMany({
          where: { caseFileId: invoice.caseFileId, state: { not: "cancelled" } },
        });
        for (const po of openPurchaseOrders) {
          const existingLock = await tx.casePoCostLock.findFirst({ where: { poId: po.id } });
          if (existingLock) {
            continue;
          }
          let rate: number;
          if (po.currency === invoice.currency) {
            rate = 1;
          } else {
            if (!dto.fxRate) {
              throw new BadRequestException(
                `fxRate is required to post this invoice: purchase order ${po.id} is in ${po.currency}, invoice is in ${invoice.currency}`,
              );
            }
            rate = dto.fxRate;
          }
          await tx.casePoCostLock.create({
            data: {
              tenantId,
              caseFileId: invoice.caseFileId,
              poId: po.id,
              originalRate: rate,
              lockedRate: rate,
              sourceInvoiceId: invoice.id,
            },
          });
        }
      }

      const updated = await tx.invoice.update({ where: { id }, data: { state: "posted", postedAt: new Date() } });
      await adjustAgreementConsumption(tx, tenantId, invoice.caseFileId, "invoiced", invoice.currency, Number(invoice.amount));
      return updated;
    });
  }

  async cancel(id: string) {
    return this.tenantPrisma.run(async (tx) => {
      const invoice = await this.requireInvoice(tx, id);
      if (invoice.state === "paid") {
        throw new BadRequestException("Cannot cancel a paid invoice");
      }
      return tx.invoice.update({ where: { id }, data: { state: "cancelled" } });
    });
  }

  private async requireInvoice(tx: PrismaClient, id: string) {
    const invoice = await tx.invoice.findUnique({ where: { id } });
    if (!invoice) {
      throw new NotFoundException("Invoice not found");
    }
    return invoice;
  }
}
