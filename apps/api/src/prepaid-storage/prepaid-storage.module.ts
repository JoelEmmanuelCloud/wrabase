import { Module } from "@nestjs/common";
import { PrepaidStorageController } from "./prepaid-storage.controller";
import { PrepaidStorageService } from "./prepaid-storage.service";

@Module({
  controllers: [PrepaidStorageController],
  providers: [PrepaidStorageService],
})
export class PrepaidStorageModule {}
