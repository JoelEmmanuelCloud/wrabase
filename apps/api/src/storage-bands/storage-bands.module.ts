import { Module } from "@nestjs/common";
import { StorageBandsController } from "./storage-bands.controller";
import { StorageBandsService } from "./storage-bands.service";

@Module({
  controllers: [StorageBandsController],
  providers: [StorageBandsService],
})
export class StorageBandsModule {}
