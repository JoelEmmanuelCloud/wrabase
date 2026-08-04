import { Body, Controller, Get, Headers, Param, ParseUUIDPipe, Post, Query } from "@nestjs/common";
import { PickingsService } from "./pickings.service";
import { CreateDispatchDto } from "./dto/create-dispatch.dto";
import { ReturnToStockDto } from "./dto/return-undo.dto";
import { ListPickingsDto } from "./dto/list-pickings.dto";

@Controller("dispatches")
export class DispatchesController {
  constructor(private readonly pickingsService: PickingsService) {}

  @Get()
  list(@Query() query: ListPickingsDto) {
    return this.pickingsService.listDispatches(query);
  }

  @Post()
  create(@Body() dto: CreateDispatchDto) {
    return this.pickingsService.createDispatch(dto);
  }

  @Get(":id")
  getById(@Param("id", ParseUUIDPipe) id: string) {
    return this.pickingsService.getDispatchById(id);
  }

  @Post(":id/dispatch")
  dispatch(@Param("id", ParseUUIDPipe) id: string, @Headers("idempotency-key") idempotencyKey?: string) {
    return this.pickingsService.dispatch(id, idempotencyKey);
  }

  @Post(":id/return-to-stock")
  returnToStock(
    @Param("id", ParseUUIDPipe) id: string,
    @Body() dto: ReturnToStockDto,
    @Headers("idempotency-key") idempotencyKey?: string,
  ) {
    return this.pickingsService.returnToStock(id, dto, idempotencyKey);
  }
}
