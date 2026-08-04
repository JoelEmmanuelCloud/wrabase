import { Module } from "@nestjs/common";
import { ShipmentGroupsController } from "./shipment-groups.controller";
import { ShipmentGroupsService } from "./shipment-groups.service";

@Module({
  controllers: [ShipmentGroupsController],
  providers: [ShipmentGroupsService],
})
export class ShipmentGroupsModule {}
