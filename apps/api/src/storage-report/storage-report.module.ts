import { Module } from "@nestjs/common";
import { StorageReportController } from "./storage-report.controller";
import { StorageReportService } from "./storage-report.service";

@Module({
  controllers: [StorageReportController],
  providers: [StorageReportService],
})
export class StorageReportModule {}
