import { Controller, Get, Query } from "@nestjs/common";
import { AccountingExportService } from "./accounting-export.service";
import { AccountingExportQueryDto } from "./dto/accounting-export-query.dto";

@Controller("accounting-export")
export class AccountingExportController {
  constructor(private readonly accountingExportService: AccountingExportService) {}

  @Get("invoices")
  invoices(@Query() query: AccountingExportQueryDto) {
    return this.accountingExportService.exportInvoices(query);
  }

  @Get("bills")
  bills(@Query() query: AccountingExportQueryDto) {
    return this.accountingExportService.exportBills(query);
  }

  @Get("payments")
  payments(@Query() query: AccountingExportQueryDto) {
    return this.accountingExportService.exportPayments(query);
  }
}
