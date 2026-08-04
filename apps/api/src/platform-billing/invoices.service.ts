import { BadRequestException, Inject, Injectable, NotFoundException } from "@nestjs/common";
import { TenantPrismaService } from "../prisma/tenant-prisma.service";
import { PAYMENT_PROVIDER, PaymentProvider } from "./providers/payment-provider";
import { CollectInvoiceDto, InitiateChargeDto } from "./dto/collection.dto";

@Injectable()
export class InvoicesService {
  constructor(
    private readonly tenantPrisma: TenantPrismaService,
    @Inject(PAYMENT_PROVIDER) private readonly paymentProvider: PaymentProvider,
  ) {}

  list(tenantId?: string) {
    return this.tenantPrisma.runAsPlatform((tx) =>
      tx.platformInvoice.findMany({
        where: { tenantId },
        include: { collectionAttempts: true },
        orderBy: { createdAt: "desc" },
      }),
    );
  }

  async getById(id: string) {
    const invoice = await this.tenantPrisma.runAsPlatform((tx) =>
      tx.platformInvoice.findUnique({ where: { id }, include: { collectionAttempts: true } }),
    );
    if (!invoice) {
      throw new NotFoundException("Platform invoice not found");
    }
    return invoice;
  }

  async collect(id: string, dto: CollectInvoiceDto) {
    return this.tenantPrisma.runAsPlatform(async (tx) => {
      const invoice = await tx.platformInvoice.findUnique({ where: { id } });
      if (!invoice) {
        throw new NotFoundException("Platform invoice not found");
      }
      if (invoice.status !== "issued" && invoice.status !== "failed") {
        throw new BadRequestException(`Invoice must be "issued" or "failed" to attempt collection, got "${invoice.status}"`);
      }
      const subscription = await tx.tenantSubscription.findFirst({
        where: { tenantId: invoice.tenantId },
        orderBy: { createdAt: "desc" },
      });
      if (!subscription?.paymentAuthorizationRef) {
        throw new BadRequestException(
          "Tenant has no saved payment authorization; use initiate-charge for a first-time or failed auto-debit collection",
        );
      }

      const reference = `invoice-${invoice.id}-${Date.now()}`;
      const result = await this.paymentProvider.chargeAuthorization({
        authorizationCode: subscription.paymentAuthorizationRef,
        email: dto.email,
        amount: Number(invoice.amount),
        currency: invoice.currency,
        reference,
      });

      const attempt = await tx.collectionAttempt.create({
        data: {
          tenantId: invoice.tenantId,
          platformInvoiceId: invoice.id,
          status: result.status === "success" ? "succeeded" : result.status === "failed" ? "failed" : "pending",
          providerRef: result.reference,
          errorMessage: result.status === "failed" ? result.gatewayResponse : undefined,
        },
      });

      if (result.status === "success") {
        await tx.platformInvoice.update({ where: { id }, data: { status: "paid" } });
      } else if (result.status === "failed") {
        await tx.platformInvoice.update({ where: { id }, data: { status: "failed" } });
      }

      return { invoice: await tx.platformInvoice.findUnique({ where: { id } }), attempt };
    });
  }

  async initiateCharge(id: string, dto: InitiateChargeDto) {
    return this.tenantPrisma.runAsPlatform(async (tx) => {
      const invoice = await tx.platformInvoice.findUnique({ where: { id } });
      if (!invoice) {
        throw new NotFoundException("Platform invoice not found");
      }
      const reference = `invoice-${invoice.id}-${Date.now()}`;
      const result = await this.paymentProvider.initiateCharge({
        email: dto.email,
        amount: Number(invoice.amount),
        currency: invoice.currency,
        reference,
        callbackUrl: dto.callbackUrl,
      });
      await tx.collectionAttempt.create({
        data: {
          tenantId: invoice.tenantId,
          platformInvoiceId: invoice.id,
          status: "pending",
          providerRef: result.reference,
        },
      });
      return result;
    });
  }
}
