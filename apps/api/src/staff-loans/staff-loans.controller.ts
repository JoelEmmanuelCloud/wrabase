import { Controller, Get, Body, Param, ParseUUIDPipe, Post, Query } from "@nestjs/common";
import { StaffLoansService } from "./staff-loans.service";
import { CreateStaffLoanDto } from "./dto/staff-loan.dto";

@Controller("staff-loans")
export class StaffLoansController {
  constructor(private readonly staffLoansService: StaffLoansService) {}

  @Get()
  list(@Query("caseFileId") caseFileId?: string) {
    return this.staffLoansService.list(caseFileId);
  }

  @Post()
  create(@Body() dto: CreateStaffLoanDto) {
    return this.staffLoansService.create(dto);
  }

  @Get(":id")
  getById(@Param("id", ParseUUIDPipe) id: string) {
    return this.staffLoansService.getById(id);
  }

  @Post(":id/lines/:lineId/mark-paid")
  markLinePaid(@Param("id", ParseUUIDPipe) id: string, @Param("lineId", ParseUUIDPipe) lineId: string) {
    return this.staffLoansService.markLinePaid(id, lineId);
  }
}
