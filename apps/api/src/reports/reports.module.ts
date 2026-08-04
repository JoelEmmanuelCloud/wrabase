import { Module } from "@nestjs/common";
import { WarehouseModule } from "../warehouse/warehouse.module";
import { ProfitShareModule } from "../profit-share/profit-share.module";
import { ReportsController } from "./reports.controller";
import { ReportsKpiService } from "./reports-kpi.service";
import { ReportsWipService } from "./reports-wip.service";
import { ReportsOverdueService } from "./reports-overdue.service";
import { ReportsFrameAgreementsService } from "./reports-frame-agreements.service";
import { ReportsProfitShareService } from "./reports-profit-share.service";
import { ReportsSalesService } from "./reports-sales.service";
import { ReportsTopProjectsService } from "./reports-top-projects.service";

@Module({
  imports: [WarehouseModule, ProfitShareModule],
  controllers: [ReportsController],
  providers: [
    ReportsKpiService,
    ReportsWipService,
    ReportsOverdueService,
    ReportsFrameAgreementsService,
    ReportsProfitShareService,
    ReportsSalesService,
    ReportsTopProjectsService,
  ],
})
export class ReportsModule {}
