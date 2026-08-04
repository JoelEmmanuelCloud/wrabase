import { Body, Controller, Get, Param, ParseUUIDPipe, Post, Query } from "@nestjs/common";
import { SaleOrdersService } from "./sale-orders.service";
import { CreateSaleOrderDto, ListSaleOrdersDto } from "./dto/sale-order.dto";

@Controller("sale-orders")
export class SaleOrdersController {
  constructor(private readonly saleOrdersService: SaleOrdersService) {}

  @Get()
  list(@Query() query: ListSaleOrdersDto) {
    return this.saleOrdersService.list(query);
  }

  @Post()
  create(@Body() dto: CreateSaleOrderDto) {
    return this.saleOrdersService.create(dto);
  }

  @Get(":id")
  getById(@Param("id", ParseUUIDPipe) id: string) {
    return this.saleOrdersService.getById(id);
  }

  @Post(":id/confirm")
  confirm(@Param("id", ParseUUIDPipe) id: string) {
    return this.saleOrdersService.confirm(id);
  }

  @Post(":id/cancel")
  cancel(@Param("id", ParseUUIDPipe) id: string) {
    return this.saleOrdersService.cancel(id);
  }
}
