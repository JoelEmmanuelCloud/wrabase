export interface SendResult {
  success: boolean;
  error?: string;
}

export interface EmailProvider {
  send(to: string, subject: string, body: string): Promise<SendResult>;
}

export interface SmsProvider {
  send(to: string, body: string): Promise<SendResult>;
}

export const EMAIL_PROVIDER = Symbol("EMAIL_PROVIDER");
export const SMS_PROVIDER = Symbol("SMS_PROVIDER");
