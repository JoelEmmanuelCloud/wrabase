import { Module } from "@nestjs/common";
import { NegativeStockPoliciesController } from "./negative-stock-policies.controller";
import { NegativeStockPoliciesService } from "./negative-stock-policies.service";

@Module({
  controllers: [NegativeStockPoliciesController],
  providers: [NegativeStockPoliciesService],
})
export class NegativeStockPoliciesModule {}
