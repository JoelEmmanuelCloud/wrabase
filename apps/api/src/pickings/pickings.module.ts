import { Module } from "@nestjs/common";
import { ReceiptsController } from "./receipts.controller";
import { DispatchesController } from "./dispatches.controller";
import { PickingsService } from "./pickings.service";

@Module({
  controllers: [ReceiptsController, DispatchesController],
  providers: [PickingsService],
})
export class PickingsModule {}
