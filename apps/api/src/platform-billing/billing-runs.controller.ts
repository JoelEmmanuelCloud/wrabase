import { Body, Controller, Post, UseGuards } from "@nestjs/common";
import { PlatformKeyGuard } from "../common/platform-key.guard";
import { BillingRunsService } from "./billing-runs.service";
import { CreateBillingRunDto } from "./dto/billing-run.dto";

@Controller("platform/billing-runs")
@UseGuards(PlatformKeyGuard)
export class BillingRunsController {
  constructor(private readonly billingRunsService: BillingRunsService) {}

  @Post()
  run(@Body() dto: CreateBillingRunDto) {
    return this.billingRunsService.run(dto);
  }
}
