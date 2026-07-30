import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from "@nestjs/common";
import { timingSafeEqual } from "node:crypto";
import type { Request } from "express";

@Injectable()
export class PlatformKeyGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<Request>();
    const provided = request.header("x-platform-key") ?? "";
    const expected = process.env.PLATFORM_PROVISION_KEY ?? "";

    if (!expected) {
      throw new UnauthorizedException("Platform provisioning is not configured");
    }

    const providedBuf = Buffer.from(provided);
    const expectedBuf = Buffer.from(expected);
    const isValid =
      providedBuf.length === expectedBuf.length && timingSafeEqual(providedBuf, expectedBuf);

    if (!isValid) {
      throw new UnauthorizedException("Invalid platform key");
    }
    return true;
  }
}
