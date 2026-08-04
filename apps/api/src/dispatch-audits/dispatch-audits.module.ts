import { Module } from "@nestjs/common";
import { DispatchAuditsController } from "./dispatch-audits.controller";
import { DispatchAuditsService } from "./dispatch-audits.service";

@Module({
  controllers: [DispatchAuditsController],
  providers: [DispatchAuditsService],
})
export class DispatchAuditsModule {}
