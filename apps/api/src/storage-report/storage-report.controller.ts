import { Controller, Get, Query } from "@nestjs/common";
import { StorageReportService } from "./storage-report.service";
import { StorageReportQueryDto } from "./dto/storage-report-query.dto";

@Controller("storage-report")
export class StorageReportController {
  constructor(private readonly storageReportService: StorageReportService) {}

  @Get()
  generate(@Query() query: StorageReportQueryDto) {
    return this.storageReportService.generate(query);
  }
}
