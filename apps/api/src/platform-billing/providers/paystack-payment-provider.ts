import { createHmac, timingSafeEqual } from "node:crypto";
import { Injectable, ServiceUnavailableException } from "@nestjs/common";
import {
  ChargeAuthorizationParams,
  ChargeAuthorizationResult,
  InitiateChargeParams,
  InitiateChargeResult,
  PaymentProvider,
  RefundParams,
  RefundResult,
} from "./payment-provider";

const PAYSTACK_BASE_URL = "https://api.paystack.co";

@Injectable()
export class PaystackPaymentProvider implements PaymentProvider {
  private secretKey(): string {
    const key = process.env.PAYSTACK_SECRET_KEY;
    if (!key) {
      throw new ServiceUnavailableException("PAYSTACK_SECRET_KEY is not configured");
    }
    return key;
  }

  async initiateCharge(params: InitiateChargeParams): Promise<InitiateChargeResult> {
    const response = await this.request<{
      data: { authorization_url: string; access_code: string; reference: string };
    }>("/transaction/initialize", {
      email: params.email,
      amount: Math.round(params.amount * 100),
      currency: params.currency,
      reference: params.reference,
      callback_url: params.callbackUrl,
    });
    return {
      authorizationUrl: response.data.authorization_url,
      accessCode: response.data.access_code,
      reference: response.data.reference,
    };
  }

  async chargeAuthorization(params: ChargeAuthorizationParams): Promise<ChargeAuthorizationResult> {
    const response = await this.request<{
      data: { status: string; reference: string; gateway_response: string };
    }>("/transaction/charge_authorization", {
      authorization_code: params.authorizationCode,
      email: params.email,
      amount: Math.round(params.amount * 100),
      currency: params.currency,
      reference: params.reference,
    });
    const status = response.data.status === "success" ? "success" : response.data.status === "failed" ? "failed" : "pending";
    return { status, reference: response.data.reference, gatewayResponse: response.data.gateway_response };
  }

  verifyWebhookSignature(rawBody: string, signatureHeader: string | undefined): boolean {
    if (!signatureHeader) {
      return false;
    }
    const expected = createHmac("sha512", this.secretKey()).update(rawBody).digest("hex");
    const expectedBuf = Buffer.from(expected);
    const providedBuf = Buffer.from(signatureHeader);
    return expectedBuf.length === providedBuf.length && timingSafeEqual(expectedBuf, providedBuf);
  }

  async refund(params: RefundParams): Promise<RefundResult> {
    const response = await this.request<{ data: { status: string; transaction: { reference: string } } }>(
      "/refund",
      {
        transaction: params.transactionReference,
        amount: params.amount ? Math.round(params.amount * 100) : undefined,
      },
    );
    const status = response.data.status === "processed" ? "processed" : response.data.status === "failed" ? "failed" : "pending";
    return { status, reference: params.transactionReference };
  }

  private async request<T>(path: string, body: Record<string, unknown>): Promise<T> {
    const response = await fetch(`${PAYSTACK_BASE_URL}${path}`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${this.secretKey()}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    });
    if (!response.ok) {
      const text = await response.text();
      throw new ServiceUnavailableException(`Paystack request to ${path} failed: ${response.status} ${text}`);
    }
    return (await response.json()) as T;
  }
}
