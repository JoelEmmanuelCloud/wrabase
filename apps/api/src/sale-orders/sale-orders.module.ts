import { Module } from "@nestjs/common";
import { SaleOrdersController } from "./sale-orders.controller";
import { SaleOrdersService } from "./sale-orders.service";

@Module({
  controllers: [SaleOrdersController],
  providers: [SaleOrdersService],
})
export class SaleOrdersModule {}
