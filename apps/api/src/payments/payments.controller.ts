import { Body, Controller, Get, Param, ParseUUIDPipe, Post, Query } from "@nestjs/common";
import { PaymentsService } from "./payments.service";
import { CreatePaymentDto, ListPaymentsDto } from "./dto/payment.dto";

@Controller("payments")
export class PaymentsController {
  constructor(private readonly paymentsService: PaymentsService) {}

  @Get()
  list(@Query() query: ListPaymentsDto) {
    return this.paymentsService.list(query);
  }

  @Post()
  create(@Body() dto: CreatePaymentDto) {
    return this.paymentsService.create(dto);
  }

  @Get(":id")
  getById(@Param("id", ParseUUIDPipe) id: string) {
    return this.paymentsService.getById(id);
  }

  @Post(":id/register")
  register(@Param("id", ParseUUIDPipe) id: string) {
    return this.paymentsService.register(id);
  }
}
