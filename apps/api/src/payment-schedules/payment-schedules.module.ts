import { Module } from "@nestjs/common";
import { PaymentSchedulesController } from "./payment-schedules.controller";
import { PaymentSchedulesService } from "./payment-schedules.service";

@Module({
  controllers: [PaymentSchedulesController],
  providers: [PaymentSchedulesService],
})
export class PaymentSchedulesModule {}
