import { Module } from "@nestjs/common";
import { ProfitShareConfigController, ProfitShareReportController } from "./profit-share.controller";
import { ProfitShareConfigService } from "./profit-share-config.service";
import { ProfitShareReportService } from "./profit-share-report.service";

@Module({
  controllers: [ProfitShareConfigController, ProfitShareReportController],
  providers: [ProfitShareConfigService, ProfitShareReportService],
})
export class ProfitShareModule {}
