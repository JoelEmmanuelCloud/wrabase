import { Module } from "@nestjs/common";
import {
  FleetAssetsController,
  FleetSummaryController,
  FleetAccountingConfigController,
} from "./fleet-assets.controller";
import { FleetAssetsService } from "./fleet-assets.service";
import { FleetSummaryService } from "./fleet-summary.service";
import { FleetAccountingConfigService } from "./fleet-accounting-config.service";

@Module({
  controllers: [FleetAssetsController, FleetSummaryController, FleetAccountingConfigController],
  providers: [FleetAssetsService, FleetSummaryService, FleetAccountingConfigService],
})
export class FleetAssetsModule {}
