import { Injectable } from "@nestjs/common";
import { TenantPrismaService } from "../prisma/tenant-prisma.service";
import { buildCsv } from "./csv";
import { AccountingExportQueryDto } from "./dto/accounting-export-query.dto";

export interface AccountingExportFile {
  fileName: string;
  content: string;
}

function endOfDay(dateString: string): Date {
  const date = new Date(dateString);
  date.setUTCHours(23, 59, 59, 999);
  return date;
}

@Injectable()
export class AccountingExportService {
  constructor(private readonly tenantPrisma: TenantPrismaService) {}

  async exportInvoices(query: AccountingExportQueryDto): Promise<AccountingExportFile> {
    const from = new Date(query.from);
    const to = endOfDay(query.to);
    return this.tenantPrisma.run(async (tx) => {
      const invoices = await tx.invoice.findMany({
        where: { state: { in: ["posted", "paid"] }, postedAt: { gte: from, lte: to } },
        include: { tenantCustomer: true },
        orderBy: { postedAt: "asc" },
      });
      const header = ["date", "reference", "customer", "amount", "currency", "status"];
      const rows = invoices.map((invoice) => [
        invoice.postedAt?.toISOString().slice(0, 10) ?? "",
        invoice.id,
        invoice.tenantCustomer.name,
        invoice.amount.toString(),
        invoice.currency,
        invoice.state,
      ]);
      return { fileName: `invoices-${query.from}-to-${query.to}.csv`, content: buildCsv(header, rows) };
    });
  }

  async exportBills(query: AccountingExportQueryDto): Promise<AccountingExportFile> {
    const from = new Date(query.from);
    const to = endOfDay(query.to);
    return this.tenantPrisma.run(async (tx) => {
      const bills = await tx.bill.findMany({
        where: { state: { in: ["posted", "paid"] }, updatedAt: { gte: from, lte: to } },
        include: { vendor: true },
        orderBy: { updatedAt: "asc" },
      });
      const header = ["date", "reference", "vendor", "amount", "currency", "status"];
      const rows = bills.map((bill) => [
        bill.updatedAt.toISOString().slice(0, 10),
        bill.id,
        bill.vendor.name,
        bill.amount.toString(),
        bill.currency,
        bill.state,
      ]);
      return { fileName: `bills-${query.from}-to-${query.to}.csv`, content: buildCsv(header, rows) };
    });
  }

  async exportPayments(query: AccountingExportQueryDto): Promise<AccountingExportFile> {
    const from = new Date(query.from);
    const to = endOfDay(query.to);
    return this.tenantPrisma.run(async (tx) => {
      const payments = await tx.payment.findMany({
        where: { date: { gte: from, lte: to } },
        orderBy: { date: "asc" },
      });
      const header = ["date", "direction", "method", "amount", "currency", "relatedInvoiceId", "relatedBillId", "internalTransfer"];
      const rows = payments.map((payment) => [
        payment.date.toISOString().slice(0, 10),
        payment.direction,
        payment.method,
        payment.amount.toString(),
        payment.currency,
        payment.relatedInvoiceId ?? "",
        payment.relatedBillId ?? "",
        payment.isInternalTransfer ? "yes" : "no",
      ]);
      return { fileName: `payments-${query.from}-to-${query.to}.csv`, content: buildCsv(header, rows) };
    });
  }
}
