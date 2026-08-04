import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import { PrismaClient } from "@wrabase/db";
import { getRequestContext } from "../common/request-context";
import { TenantPrismaService } from "../prisma/tenant-prisma.service";
import { CsvPaymentExportAdapter } from "./payment-export-adapter";
import { CreatePaymentScheduleDto } from "./dto/payment-schedule.dto";

@Injectable()
export class PaymentSchedulesService {
  private readonly exportAdapter = new CsvPaymentExportAdapter();

  constructor(private readonly tenantPrisma: TenantPrismaService) {}

  list() {
    return this.tenantPrisma.run((tx) => tx.paymentSchedule.findMany({ orderBy: { createdAt: "desc" } }));
  }

  async getById(id: string) {
    const schedule = await this.tenantPrisma.run((tx) => this.findDetail(tx, id));
    if (!schedule) {
      throw new NotFoundException("Payment schedule not found");
    }
    return schedule;
  }

  async create(dto: CreatePaymentScheduleDto) {
    const { tenantId } = getRequestContext();
    return this.tenantPrisma.run(async (tx) => {
      const invoices = await tx.invoice.findMany({ where: { id: { in: dto.invoiceIds } } });
      if (invoices.length !== dto.invoiceIds.length) {
        throw new BadRequestException("One or more invoice ids do not exist");
      }
      const notPosted = invoices.filter((invoice) => invoice.state === "draft" || invoice.state === "cancelled");
      if (notPosted.length > 0) {
        throw new BadRequestException(
          `Invoices must be posted before scheduling for payment: ${notPosted.map((i) => i.id).join(", ")}`,
        );
      }

      const schedule = await tx.paymentSchedule.create({
        data: { tenantId, bankContact: dto.bankContact, status: "draft" },
      });
      for (const invoiceId of dto.invoiceIds) {
        await tx.paymentScheduleInvoice.create({ data: { paymentScheduleId: schedule.id, invoiceId } });
      }
      return this.findDetail(tx, schedule.id);
    });
  }

  async exportSchedule(id: string) {
    return this.tenantPrisma.run(async (tx) => {
      const schedule = await this.findDetail(tx, id);
      if (!schedule) {
        throw new NotFoundException("Payment schedule not found");
      }
      if (schedule.status !== "draft") {
        throw new BadRequestException(`Payment schedule must be in "draft" status to export, got "${schedule.status}"`);
      }
      const invoiceIds = schedule.invoices.map((line) => line.invoiceId);
      const invoices = await tx.invoice.findMany({
        where: { id: { in: invoiceIds } },
        include: { tenantCustomer: true },
      });
      const file = this.exportAdapter.buildExport(
        invoices.map((invoice) => ({
          id: invoice.id,
          customerName: invoice.tenantCustomer.name,
          amount: Number(invoice.amount),
          currency: invoice.currency,
        })),
      );
      await tx.paymentSchedule.update({
        where: { id },
        data: { status: "exported", exportFileKey: `payment-schedules/${id}/${file.fileName}` },
      });
      return { schedule: await this.findDetail(tx, id), export: file };
    });
  }

  async notifyBank(id: string) {
    return this.tenantPrisma.run(async (tx) => {
      const schedule = await this.findDetail(tx, id);
      if (!schedule) {
        throw new NotFoundException("Payment schedule not found");
      }
      if (schedule.status !== "exported") {
        throw new BadRequestException(`Payment schedule must be in "exported" status to notify, got "${schedule.status}"`);
      }
      if (!schedule.bankContact) {
        throw new BadRequestException("Payment schedule has no bank contact configured");
      }
      await this.exportAdapter.notify(schedule.bankContact, {
        fileName: schedule.exportFileKey ?? "export.csv",
        content: "",
      });
      return tx.paymentSchedule.update({ where: { id }, data: { status: "completed" } });
    });
  }

  private findDetail(tx: PrismaClient, id: string) {
    return tx.paymentSchedule.findUnique({ where: { id }, include: { invoices: true } });
  }
}
