import { Controller, Get, Param, ParseUUIDPipe, Post, Query } from "@nestjs/common";
import { PaymentQueueService } from "./payment-queue.service";
import { ListPaymentQueueDto } from "./dto/list-payment-queue.dto";

@Controller("payment-queue")
export class PaymentQueueController {
  constructor(private readonly paymentQueueService: PaymentQueueService) {}

  @Get()
  list(@Query() query: ListPaymentQueueDto) {
    return this.paymentQueueService.list(query);
  }

  @Post(":id/mark-paid")
  markPaid(@Param("id", ParseUUIDPipe) id: string) {
    return this.paymentQueueService.markPaid(id);
  }
}
