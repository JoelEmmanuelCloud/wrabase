import { Injectable } from "@nestjs/common";
import { SendResult, SmsProvider } from "./providers";

@Injectable()
export class NullSmsProvider implements SmsProvider {
  async send(): Promise<SendResult> {
    return { success: false, error: "No SMS provider is configured for this tenant" };
  }
}
