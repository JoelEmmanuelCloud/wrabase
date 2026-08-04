import { Body, Controller, Get, Param, ParseUUIDPipe, Post, Query, UseGuards } from "@nestjs/common";
import { PlatformKeyGuard } from "../common/platform-key.guard";
import { InvoicesService } from "./invoices.service";
import { CollectInvoiceDto, InitiateChargeDto } from "./dto/collection.dto";

@Controller("platform/invoices")
@UseGuards(PlatformKeyGuard)
export class InvoicesController {
  constructor(private readonly invoicesService: InvoicesService) {}

  @Get()
  list(@Query("tenantId") tenantId?: string) {
    return this.invoicesService.list(tenantId);
  }

  @Get(":id")
  getById(@Param("id", ParseUUIDPipe) id: string) {
    return this.invoicesService.getById(id);
  }

  @Post(":id/collect")
  collect(@Param("id", ParseUUIDPipe) id: string, @Body() dto: CollectInvoiceDto) {
    return this.invoicesService.collect(id, dto);
  }

  @Post(":id/initiate-charge")
  initiateCharge(@Param("id", ParseUUIDPipe) id: string, @Body() dto: InitiateChargeDto) {
    return this.invoicesService.initiateCharge(id, dto);
  }
}
