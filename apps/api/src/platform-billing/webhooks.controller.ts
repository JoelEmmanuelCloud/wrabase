import { BadRequestException, Controller, Headers, Post, RawBodyRequest, Req } from "@nestjs/common";
import type { Request } from "express";
import { WebhooksService } from "./webhooks.service";

@Controller("platform/webhooks")
export class WebhooksController {
  constructor(private readonly webhooksService: WebhooksService) {}

  @Post("paystack")
  handlePaystack(@Req() req: RawBodyRequest<Request>, @Headers("x-paystack-signature") signature?: string) {
    if (!req.rawBody) {
      throw new BadRequestException("Missing request body");
    }
    return this.webhooksService.handlePaystackWebhook(req.rawBody.toString("utf8"), signature);
  }
}
