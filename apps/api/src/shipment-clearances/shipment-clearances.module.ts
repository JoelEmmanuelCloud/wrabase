import { Module } from "@nestjs/common";
import { ShipmentClearancesController } from "./shipment-clearances.controller";
import { ShipmentClearancesService } from "./shipment-clearances.service";

@Module({
  controllers: [ShipmentClearancesController],
  providers: [ShipmentClearancesService],
})
export class ShipmentClearancesModule {}
