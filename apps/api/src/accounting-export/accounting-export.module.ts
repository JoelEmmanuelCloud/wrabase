import { Module } from "@nestjs/common";
import { AccountingExportController } from "./accounting-export.controller";
import { AccountingExportService } from "./accounting-export.service";

@Module({
  controllers: [AccountingExportController],
  providers: [AccountingExportService],
})
export class AccountingExportModule {}
