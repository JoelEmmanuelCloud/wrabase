export interface InitiateChargeParams {
  email: string;
  amount: number;
  currency: string;
  reference: string;
  callbackUrl?: string;
}

export interface InitiateChargeResult {
  authorizationUrl: string;
  accessCode: string;
  reference: string;
}

export interface ChargeAuthorizationParams {
  authorizationCode: string;
  email: string;
  amount: number;
  currency: string;
  reference: string;
}

export interface ChargeAuthorizationResult {
  status: "success" | "failed" | "pending";
  reference: string;
  gatewayResponse?: string;
}

export interface RefundParams {
  transactionReference: string;
  amount?: number;
}

export interface RefundResult {
  status: "pending" | "processed" | "failed";
  reference: string;
}

export interface PaymentProvider {
  initiateCharge(params: InitiateChargeParams): Promise<InitiateChargeResult>;
  chargeAuthorization(params: ChargeAuthorizationParams): Promise<ChargeAuthorizationResult>;
  verifyWebhookSignature(rawBody: string, signatureHeader: string | undefined): boolean;
  refund(params: RefundParams): Promise<RefundResult>;
}

export const PAYMENT_PROVIDER = Symbol("PAYMENT_PROVIDER");
