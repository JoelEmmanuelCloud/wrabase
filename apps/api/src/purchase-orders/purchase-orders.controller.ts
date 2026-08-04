import { Body, Controller, Get, Param, ParseUUIDPipe, Post, Query } from "@nestjs/common";
import { PurchaseOrdersService } from "./purchase-orders.service";
import { CreatePurchaseOrderDto, ListPurchaseOrdersDto } from "./dto/purchase-order.dto";

@Controller("purchase-orders")
export class PurchaseOrdersController {
  constructor(private readonly purchaseOrdersService: PurchaseOrdersService) {}

  @Get()
  list(@Query() query: ListPurchaseOrdersDto) {
    return this.purchaseOrdersService.list(query);
  }

  @Post()
  create(@Body() dto: CreatePurchaseOrderDto) {
    return this.purchaseOrdersService.create(dto);
  }

  @Get(":id")
  getById(@Param("id", ParseUUIDPipe) id: string) {
    return this.purchaseOrdersService.getById(id);
  }

  @Post(":id/confirm")
  confirm(@Param("id", ParseUUIDPipe) id: string) {
    return this.purchaseOrdersService.confirm(id);
  }

  @Post(":id/manager-sign")
  managerSign(@Param("id", ParseUUIDPipe) id: string) {
    return this.purchaseOrdersService.managerSign(id);
  }

  @Post(":id/requester-sign")
  requesterSign(@Param("id", ParseUUIDPipe) id: string) {
    return this.purchaseOrdersService.requesterSign(id);
  }

  @Post(":id/cancel")
  cancel(@Param("id", ParseUUIDPipe) id: string) {
    return this.purchaseOrdersService.cancel(id);
  }
}
