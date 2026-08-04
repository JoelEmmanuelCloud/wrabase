import { Module } from "@nestjs/common";
import { WorkInstructionsController } from "./work-instructions.controller";
import { WorkInstructionsService } from "./work-instructions.service";

@Module({
  controllers: [WorkInstructionsController],
  providers: [WorkInstructionsService],
})
export class WorkInstructionsModule {}
