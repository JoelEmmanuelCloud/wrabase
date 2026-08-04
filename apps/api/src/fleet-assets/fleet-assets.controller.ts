import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post, Put, Query } from "@nestjs/common";
import { FleetAssetsService } from "./fleet-assets.service";
import { FleetSummaryService } from "./fleet-summary.service";
import { FleetAccountingConfigService } from "./fleet-accounting-config.service";
import { CreateFleetAssetDto, ListFleetAssetsDto, UpdateFleetAssetDto } from "./dto/fleet-asset.dto";
import { CreateFuelLogDto, CreateServiceLogDto, CreateExpenseLogDto, UpdateServiceLogDto } from "./dto/logs.dto";
import { AssignDriverDto } from "./dto/assign-driver.dto";
import { PutBudgetDto } from "./dto/budget.dto";
import { FleetSummaryQueryDto } from "./dto/fleet-summary-query.dto";
import { PutFleetAccountingConfigDto } from "./dto/fleet-accounting-config.dto";

@Controller("fleet-assets")
export class FleetAssetsController {
  constructor(private readonly fleetAssetsService: FleetAssetsService) {}

  @Get()
  list(@Query() query: ListFleetAssetsDto) {
    return this.fleetAssetsService.list(query);
  }

  @Post()
  create(@Body() dto: CreateFleetAssetDto) {
    return this.fleetAssetsService.create(dto);
  }

  @Get(":id")
  getById(@Param("id", ParseUUIDPipe) id: string) {
    return this.fleetAssetsService.getById(id);
  }

  @Patch(":id")
  update(@Param("id", ParseUUIDPipe) id: string, @Body() dto: UpdateFleetAssetDto) {
    return this.fleetAssetsService.update(id, dto);
  }

  @Post(":id/assign-driver")
  assignDriver(@Param("id", ParseUUIDPipe) id: string, @Body() dto: AssignDriverDto) {
    return this.fleetAssetsService.assignDriver(id, dto);
  }

  @Get(":id/fuel-logs")
  listFuelLogs(@Param("id", ParseUUIDPipe) id: string) {
    return this.fleetAssetsService.listFuelLogs(id);
  }

  @Post(":id/fuel-logs")
  createFuelLog(@Param("id", ParseUUIDPipe) id: string, @Body() dto: CreateFuelLogDto) {
    return this.fleetAssetsService.createFuelLog(id, dto);
  }

  @Get(":id/service-logs")
  listServiceLogs(@Param("id", ParseUUIDPipe) id: string) {
    return this.fleetAssetsService.listServiceLogs(id);
  }

  @Post(":id/service-logs")
  createServiceLog(@Param("id", ParseUUIDPipe) id: string, @Body() dto: CreateServiceLogDto) {
    return this.fleetAssetsService.createServiceLog(id, dto);
  }

  @Patch(":id/service-logs/:logId")
  updateServiceLog(
    @Param("id", ParseUUIDPipe) id: string,
    @Param("logId", ParseUUIDPipe) logId: string,
    @Body() dto: UpdateServiceLogDto,
  ) {
    return this.fleetAssetsService.updateServiceLog(id, logId, dto);
  }

  @Get(":id/expense-logs")
  listExpenseLogs(@Param("id", ParseUUIDPipe) id: string) {
    return this.fleetAssetsService.listExpenseLogs(id);
  }

  @Post(":id/expense-logs")
  createExpenseLog(@Param("id", ParseUUIDPipe) id: string, @Body() dto: CreateExpenseLogDto) {
    return this.fleetAssetsService.createExpenseLog(id, dto);
  }

  @Get(":id/budget")
  getBudget(@Param("id", ParseUUIDPipe) id: string, @Query("year") year: string) {
    return this.fleetAssetsService.getBudget(id, Number(year));
  }

  @Put(":id/budget")
  putBudget(@Param("id", ParseUUIDPipe) id: string, @Body() dto: PutBudgetDto) {
    return this.fleetAssetsService.putBudget(id, dto);
  }
}

@Controller("fleet")
export class FleetSummaryController {
  constructor(private readonly fleetSummaryService: FleetSummaryService) {}

  @Get("summary")
  summary(@Query() query: FleetSummaryQueryDto) {
    return this.fleetSummaryService.summary(query);
  }
}

@Controller("fleet-accounting-config")
export class FleetAccountingConfigController {
  constructor(private readonly fleetAccountingConfigService: FleetAccountingConfigService) {}

  @Get()
  get() {
    return this.fleetAccountingConfigService.get();
  }

  @Put()
  put(@Body() dto: PutFleetAccountingConfigDto) {
    return this.fleetAccountingConfigService.put(dto);
  }
}
