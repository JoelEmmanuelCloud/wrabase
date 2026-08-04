import { Body, Controller, Get, Put, Query } from "@nestjs/common";
import { ProfitShareConfigService } from "./profit-share-config.service";
import { ProfitShareReportService } from "./profit-share-report.service";
import { ProfitShareReportQueryDto, PutProfitShareConfigDto } from "./dto/profit-share.dto";

@Controller("profit-share-config")
export class ProfitShareConfigController {
  constructor(private readonly profitShareConfigService: ProfitShareConfigService) {}

  @Get()
  list() {
    return this.profitShareConfigService.list();
  }

  @Put()
  put(@Body() dto: PutProfitShareConfigDto) {
    return this.profitShareConfigService.put(dto);
  }
}

@Controller("profit-share-report")
export class ProfitShareReportController {
  constructor(private readonly profitShareReportService: ProfitShareReportService) {}

  @Get()
  generate(@Query() query: ProfitShareReportQueryDto) {
    return this.profitShareReportService.generate(query);
  }
}
