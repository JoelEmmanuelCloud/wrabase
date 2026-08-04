import { Module } from "@nestjs/common";
import { PlansController, SubscriptionsController } from "./plans.controller";
import { PlansService } from "./plans.service";
import { UsageEventsController } from "./usage-events.controller";
import { UsageEventsService } from "./usage-events.service";
import { TenantLifecycleController } from "./tenant-lifecycle.controller";
import { TenantLifecycleService } from "./tenant-lifecycle.service";
import { BillingRunsController } from "./billing-runs.controller";
import { BillingRunsService } from "./billing-runs.service";
import { InvoicesController } from "./invoices.controller";
import { InvoicesService } from "./invoices.service";
import { WebhooksController } from "./webhooks.controller";
import { WebhooksService } from "./webhooks.service";
import { PAYMENT_PROVIDER } from "./providers/payment-provider";
import { PaystackPaymentProvider } from "./providers/paystack-payment-provider";

@Module({
  controllers: [
    PlansController,
    SubscriptionsController,
    UsageEventsController,
    TenantLifecycleController,
    BillingRunsController,
    InvoicesController,
    WebhooksController,
  ],
  providers: [
    PlansService,
    UsageEventsService,
    TenantLifecycleService,
    BillingRunsService,
    InvoicesService,
    WebhooksService,
    { provide: PAYMENT_PROVIDER, useClass: PaystackPaymentProvider },
  ],
})
export class PlatformBillingModule {}
