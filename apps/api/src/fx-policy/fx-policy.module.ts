import { Module } from "@nestjs/common";
import { FxPolicyController } from "./fx-policy.controller";
import { FxPolicyService } from "./fx-policy.service";

@Module({
  controllers: [FxPolicyController],
  providers: [FxPolicyService],
})
export class FxPolicyModule {}
