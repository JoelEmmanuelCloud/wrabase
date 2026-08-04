import { Body, Controller, Get, Param, ParseUUIDPipe, Post } from "@nestjs/common";
import { PaymentSchedulesService } from "./payment-schedules.service";
import { CreatePaymentScheduleDto } from "./dto/payment-schedule.dto";

@Controller("payment-schedules")
export class PaymentSchedulesController {
  constructor(private readonly paymentSchedulesService: PaymentSchedulesService) {}

  @Get()
  list() {
    return this.paymentSchedulesService.list();
  }

  @Post()
  create(@Body() dto: CreatePaymentScheduleDto) {
    return this.paymentSchedulesService.create(dto);
  }

  @Get(":id")
  getById(@Param("id", ParseUUIDPipe) id: string) {
    return this.paymentSchedulesService.getById(id);
  }

  @Post(":id/export")
  exportSchedule(@Param("id", ParseUUIDPipe) id: string) {
    return this.paymentSchedulesService.exportSchedule(id);
  }

  @Post(":id/notify")
  notifyBank(@Param("id", ParseUUIDPipe) id: string) {
    return this.paymentSchedulesService.notifyBank(id);
  }
}
