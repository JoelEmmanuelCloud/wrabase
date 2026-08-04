import { Body, Controller, Get, Headers, Param, ParseUUIDPipe, Post, Query } from "@nestjs/common";
import { PickingsService } from "./pickings.service";
import { CreateReceiptDto } from "./dto/create-receipt.dto";
import { AllocateReceiptDto } from "./dto/allocate-receipt.dto";
import { UndoStorageDto } from "./dto/return-undo.dto";
import { ListPickingsDto } from "./dto/list-pickings.dto";

@Controller("receipts")
export class ReceiptsController {
  constructor(private readonly pickingsService: PickingsService) {}

  @Get()
  list(@Query() query: ListPickingsDto) {
    return this.pickingsService.listReceipts(query);
  }

  @Post()
  create(@Body() dto: CreateReceiptDto) {
    return this.pickingsService.createReceipt(dto);
  }

  @Get(":id")
  getById(@Param("id", ParseUUIDPipe) id: string) {
    return this.pickingsService.getReceiptById(id);
  }

  @Post(":id/arrive")
  arrive(@Param("id", ParseUUIDPipe) id: string) {
    return this.pickingsService.arrive(id);
  }

  @Post(":id/allocate")
  allocate(@Param("id", ParseUUIDPipe) id: string, @Body() dto: AllocateReceiptDto) {
    return this.pickingsService.allocate(id, dto);
  }

  @Post(":id/complete")
  complete(@Param("id", ParseUUIDPipe) id: string) {
    return this.pickingsService.complete(id);
  }

  @Post(":id/undo-storage")
  undoStorage(
    @Param("id", ParseUUIDPipe) id: string,
    @Body() dto: UndoStorageDto,
    @Headers("idempotency-key") idempotencyKey?: string,
  ) {
    return this.pickingsService.undoStorage(id, dto, idempotencyKey);
  }
}
