import { Module } from "@nestjs/common";
import { FrameAgreementsController } from "./frame-agreements.controller";
import { FrameAgreementsService } from "./frame-agreements.service";

@Module({
  controllers: [FrameAgreementsController],
  providers: [FrameAgreementsService],
})
export class FrameAgreementsModule {}
