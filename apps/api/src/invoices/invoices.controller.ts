import { Body, Controller, Get, Param, ParseUUIDPipe, Post, Query } from "@nestjs/common";
import { InvoicesService } from "./invoices.service";
import { CreateInvoiceDto, ListInvoicesDto, PostInvoiceDto } from "./dto/invoice.dto";

@Controller("invoices")
export class InvoicesController {
  constructor(private readonly invoicesService: InvoicesService) {}

  @Get()
  list(@Query() query: ListInvoicesDto) {
    return this.invoicesService.list(query);
  }

  @Post()
  create(@Body() dto: CreateInvoiceDto) {
    return this.invoicesService.create(dto);
  }

  @Get(":id")
  getById(@Param("id", ParseUUIDPipe) id: string) {
    return this.invoicesService.getById(id);
  }

  @Post(":id/post")
  post(@Param("id", ParseUUIDPipe) id: string, @Body() dto: PostInvoiceDto) {
    return this.invoicesService.post(id, dto);
  }

  @Post(":id/cancel")
  cancel(@Param("id", ParseUUIDPipe) id: string) {
    return this.invoicesService.cancel(id);
  }
}
