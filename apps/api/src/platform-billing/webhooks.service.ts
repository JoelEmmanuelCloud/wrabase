import { BadRequestException, Inject, Injectable, NotFoundException } from "@nestjs/common";
import { TenantPrismaService } from "../prisma/tenant-prisma.service";
import { PAYMENT_PROVIDER, PaymentProvider } from "./providers/payment-provider";

interface PaystackWebhookPayload {
  event: string;
  data: { reference: string; status: string; gateway_response?: string };
}

@Injectable()
export class WebhooksService {
  constructor(
    private readonly tenantPrisma: TenantPrismaService,
    @Inject(PAYMENT_PROVIDER) private readonly paymentProvider: PaymentProvider,
  ) {}

  async handlePaystackWebhook(rawBody: string, signature: string | undefined) {
    if (!this.paymentProvider.verifyWebhookSignature(rawBody, signature)) {
      throw new BadRequestException("Invalid webhook signature");
    }

    const payload = JSON.parse(rawBody) as PaystackWebhookPayload;
    if (payload.event !== "charge.success" && payload.event !== "charge.failed") {
      return { received: true, handled: false };
    }

    return this.tenantPrisma.runAsPlatform(async (tx) => {
      const attempt = await tx.collectionAttempt.findFirst({ where: { providerRef: payload.data.reference } });
      if (!attempt) {
        throw new NotFoundException(`No collection attempt found for reference ${payload.data.reference}`);
      }

      const succeeded = payload.event === "charge.success";
      await tx.collectionAttempt.update({
        where: { id: attempt.id },
        data: {
          status: succeeded ? "succeeded" : "failed",
          errorMessage: succeeded ? null : payload.data.gateway_response,
        },
      });
      await tx.platformInvoice.update({
        where: { id: attempt.platformInvoiceId },
        data: { status: succeeded ? "paid" : "failed" },
      });

      return { received: true, handled: true };
    });
  }
}
