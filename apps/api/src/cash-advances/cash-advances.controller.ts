import { Body, Controller, Get, Param, ParseUUIDPipe, Post, Query } from "@nestjs/common";
import { CashAdvancesService } from "./cash-advances.service";
import { CreateCashAdvanceDto, RetireCashAdvanceDto } from "./dto/cash-advance.dto";

@Controller("cash-advances")
export class CashAdvancesController {
  constructor(private readonly cashAdvancesService: CashAdvancesService) {}

  @Get()
  list(@Query("caseFileId") caseFileId?: string) {
    return this.cashAdvancesService.list(caseFileId);
  }

  @Post()
  create(@Body() dto: CreateCashAdvanceDto) {
    return this.cashAdvancesService.create(dto);
  }

  @Get(":id")
  getById(@Param("id", ParseUUIDPipe) id: string) {
    return this.cashAdvancesService.getById(id);
  }

  @Post(":id/retire")
  retire(@Param("id", ParseUUIDPipe) id: string, @Body() dto: RetireCashAdvanceDto) {
    return this.cashAdvancesService.retire(id, dto);
  }
}
