import { Module } from "@nestjs/common";
import { PaymentQueueController } from "./payment-queue.controller";
import { PaymentQueueService } from "./payment-queue.service";

@Module({
  controllers: [PaymentQueueController],
  providers: [PaymentQueueService],
})
export class PaymentQueueModule {}
