import { Body, Controller, Get, Post, Query, UseGuards } from "@nestjs/common";
import { PlatformKeyGuard } from "../common/platform-key.guard";
import { PlansService } from "./plans.service";
import { CreatePlanDto } from "./dto/plan.dto";
import { CreateSubscriptionDto } from "./dto/subscription.dto";

@Controller("platform/plans")
@UseGuards(PlatformKeyGuard)
export class PlansController {
  constructor(private readonly plansService: PlansService) {}

  @Get()
  list() {
    return this.plansService.listPlans();
  }

  @Post()
  create(@Body() dto: CreatePlanDto) {
    return this.plansService.createPlan(dto);
  }
}

@Controller("platform/subscriptions")
@UseGuards(PlatformKeyGuard)
export class SubscriptionsController {
  constructor(private readonly plansService: PlansService) {}

  @Get()
  list(@Query("tenantId") tenantId?: string) {
    return this.plansService.listSubscriptions(tenantId);
  }

  @Post()
  create(@Body() dto: CreateSubscriptionDto) {
    return this.plansService.createSubscription(dto);
  }
}
