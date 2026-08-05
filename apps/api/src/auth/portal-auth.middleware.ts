import { Injectable, NestMiddleware, UnauthorizedException } from "@nestjs/common";
import { NextFunction, Request, Response } from "express";
import { prisma } from "@wrabase/db";
import { requestContextStorage, RequestContext } from "../common/request-context";
import { PORTAL_SESSION_COOKIE_NAME, verifyPortalSession } from "./portal-session";

@Injectable()
export class PortalAuthMiddleware implements NestMiddleware {
  async use(req: Request, res: Response, next: NextFunction) {
    let context: RequestContext;
    try {
      const token = req.cookies?.[PORTAL_SESSION_COOKIE_NAME];
      if (!token) {
        throw new UnauthorizedException("Missing portal session");
      }
      const claims = verifyPortalSession(token);
      await this.assertTenantActive(claims.tenantId);
      context = {
        tenantId: claims.tenantId,
        userId: claims.tenantCustomerUserId,
        role: "portal",
        authKind: "portal_session",
        tenantCustomerId: claims.tenantCustomerId,
        tenantCustomerUserId: claims.tenantCustomerUserId,
      };
    } catch (error) {
      if (error instanceof UnauthorizedException) {
        throw error;
      }
      throw new UnauthorizedException("Not authenticated");
    }

    requestContextStorage.run(context, () => next());
  }

  private async assertTenantActive(tenantId: string): Promise<void> {
    const tenant = await prisma.tenant.findUnique({ where: { id: tenantId }, select: { status: true } });
    if (!tenant || tenant.status !== "active") {
      throw new UnauthorizedException("Tenant account is suspended");
    }
  }
}
