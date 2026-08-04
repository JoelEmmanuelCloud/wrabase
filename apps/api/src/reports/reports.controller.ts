import { Controller, Get, Query } from "@nestjs/common";
import { ReportsKpiService } from "./reports-kpi.service";
import { ReportsWipService } from "./reports-wip.service";
import { ReportsOverdueService } from "./reports-overdue.service";
import { ReportsFrameAgreementsService } from "./reports-frame-agreements.service";
import { ReportsProfitShareService } from "./reports-profit-share.service";
import { ReportsSalesService } from "./reports-sales.service";
import { ReportsTopProjectsService } from "./reports-top-projects.service";
import { WarehouseService } from "../warehouse/warehouse.service";
import {
  FrameAgreementsReportQueryDto,
  KpiQueryDto,
  OverdueQueryDto,
  ProfitShareReportQueryV2Dto,
  SalesByDepartmentQueryDto,
  TopProjectsQueryDto,
  WipQueryDto,
} from "./dto/reports-query.dto";

@Controller("reports")
export class ReportsController {
  constructor(
    private readonly kpiService: ReportsKpiService,
    private readonly wipService: ReportsWipService,
    private readonly overdueService: ReportsOverdueService,
    private readonly frameAgreementsService: ReportsFrameAgreementsService,
    private readonly profitShareService: ReportsProfitShareService,
    private readonly salesService: ReportsSalesService,
    private readonly topProjectsService: ReportsTopProjectsService,
    private readonly warehouseService: WarehouseService,
  ) {}

  @Get("kpi")
  kpi(@Query() query: KpiQueryDto) {
    return this.kpiService.kpi(query);
  }

  @Get("wip")
  wip(@Query() query: WipQueryDto) {
    return this.wipService.wip(query);
  }

  @Get("overdue")
  overdue(@Query() query: OverdueQueryDto) {
    return this.overdueService.overdue(query);
  }

  @Get("frame-agreements")
  frameAgreements(@Query() query: FrameAgreementsReportQueryDto) {
    return this.frameAgreementsService.frameAgreements(query);
  }

  @Get("profit-share")
  profitShare(@Query() query: ProfitShareReportQueryV2Dto) {
    return this.profitShareService.profitShare(query);
  }

  @Get("sales-by-department")
  salesByDepartment(@Query() query: SalesByDepartmentQueryDto) {
    return this.salesService.salesByDepartment(query);
  }

  @Get("warehouse")
  warehouse() {
    return this.warehouseService.dashboard();
  }

  @Get("top-projects")
  topProjects(@Query() query: TopProjectsQueryDto) {
    return this.topProjectsService.topProjects(query);
  }
}
