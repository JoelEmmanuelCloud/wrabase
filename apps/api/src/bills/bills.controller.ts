import { Body, Controller, Get, Param, ParseUUIDPipe, Post, Query } from "@nestjs/common";
import { BillsService } from "./bills.service";
import { CreateBillDto, ListBillsDto } from "./dto/bill.dto";

@Controller("bills")
export class BillsController {
  constructor(private readonly billsService: BillsService) {}

  @Get()
  list(@Query() query: ListBillsDto) {
    return this.billsService.list(query);
  }

  @Post()
  create(@Body() dto: CreateBillDto) {
    return this.billsService.create(dto);
  }

  @Get(":id")
  getById(@Param("id", ParseUUIDPipe) id: string) {
    return this.billsService.getById(id);
  }

  @Post(":id/post")
  post(@Param("id", ParseUUIDPipe) id: string) {
    return this.billsService.post(id);
  }

  @Post(":id/cancel")
  cancel(@Param("id", ParseUUIDPipe) id: string) {
    return this.billsService.cancel(id);
  }
}
