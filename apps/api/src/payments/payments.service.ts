import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import { PrismaClient } from "@wrabase/db";
import { TenantPrismaService } from "../prisma/tenant-prisma.service";
import { getRequestContext } from "../common/request-context";
import { adjustAgreementConsumption } from "../finance/agreement-consumption";
import { CreatePaymentDto, ListPaymentsDto } from "./dto/payment.dto";

@Injectable()
export class PaymentsService {
  constructor(private readonly tenantPrisma: TenantPrismaService) {}

  list(query: ListPaymentsDto) {
    return this.tenantPrisma.run((tx) =>
      tx.payment.findMany({
        where: { relatedInvoiceId: query.relatedInvoiceId, relatedBillId: query.relatedBillId },
        orderBy: { createdAt: "desc" },
      }),
    );
  }

  async getById(id: string) {
    const payment = await this.tenantPrisma.run((tx) => tx.payment.findUnique({ where: { id } }));
    if (!payment) {
      throw new NotFoundException("Payment not found");
    }
    return payment;
  }

  create(dto: CreatePaymentDto) {
    const { tenantId } = getRequestContext();
    return this.tenantPrisma.run((tx) =>
      tx.payment.create({
        data: {
          tenantId,
          direction: dto.direction,
          amount: dto.amount,
          currency: dto.currency,
          method: dto.method,
          relatedInvoiceId: dto.relatedInvoiceId,
          relatedBillId: dto.relatedBillId,
          isInternalTransfer: dto.isInternalTransfer ?? false,
          date: new Date(dto.date),
        },
      }),
    );
  }

  async register(id: string) {
    const { tenantId } = getRequestContext();
    return this.tenantPrisma.run(async (tx) => {
      const payment = await this.requirePayment(tx, id);
      if (!payment.relatedInvoiceId && !payment.relatedBillId) {
        throw new BadRequestException("Payment has no related invoice or bill to register against");
      }

      if (payment.relatedInvoiceId) {
        const invoice = await tx.invoice.findUnique({ where: { id: payment.relatedInvoiceId } });
        if (!invoice) {
          throw new NotFoundException("Related invoice not found");
        }
        if (invoice.state === "draft") {
          throw new BadRequestException("Invoice must be posted before payments can be registered against it");
        }
        const paidSoFar = await tx.payment.aggregate({
          where: { relatedInvoiceId: invoice.id, direction: "inbound" },
          _sum: { amount: true },
        });
        if (Number(paidSoFar._sum.amount ?? 0) >= Number(invoice.amount) && invoice.state !== "paid") {
          await tx.invoice.update({ where: { id: invoice.id }, data: { state: "paid" } });
          await adjustAgreementConsumption(tx, tenantId, invoice.caseFileId, "paid", invoice.currency, Number(invoice.amount));
        }
      }

      if (payment.relatedBillId) {
        const bill = await tx.bill.findUnique({ where: { id: payment.relatedBillId } });
        if (!bill) {
          throw new NotFoundException("Related bill not found");
        }
        if (bill.state === "draft") {
          throw new BadRequestException("Bill must be posted before payments can be registered against it");
        }
        const paidSoFar = await tx.payment.aggregate({
          where: { relatedBillId: bill.id, direction: "outbound" },
          _sum: { amount: true },
        });
        if (Number(paidSoFar._sum.amount ?? 0) >= Number(bill.amount) && bill.state !== "paid") {
          await tx.bill.update({ where: { id: bill.id }, data: { state: "paid" } });
        }
      }

      return this.requirePayment(tx, id);
    });
  }

  private async requirePayment(tx: PrismaClient, id: string) {
    const payment = await tx.payment.findUnique({ where: { id } });
    if (!payment) {
      throw new NotFoundException("Payment not found");
    }
    return payment;
  }
}
