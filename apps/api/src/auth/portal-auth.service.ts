import { Injectable, UnauthorizedException } from "@nestjs/common";
import { withTenant } from "@wrabase/db";
import { PrismaService } from "../prisma/prisma.service";
import { WorkosService } from "./workos.service";
import {
  PortalSessionClaims,
  signPortalLoginState,
  signPortalSession,
  verifyPortalLoginState,
} from "./portal-session";

@Injectable()
export class PortalAuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly workos: WorkosService,
  ) {}

  async getLoginUrl(tenantId: string, redirectUri: string): Promise<string> {
    const tenant = await this.prisma.client.tenant.findUnique({ where: { id: tenantId } });
    if (!tenant || tenant.status !== "active") {
      throw new UnauthorizedException("This tenant is not active");
    }
    const state = signPortalLoginState({ tenantId });
    return this.workos.getAuthorizationUrl(redirectUri, state);
  }

  async handleCallback(code: string, state: string): Promise<string> {
    let tenantId: string;
    try {
      ({ tenantId } = verifyPortalLoginState(state));
    } catch {
      throw new UnauthorizedException("Invalid or expired login state");
    }

    const result = await this.workos.authenticateWithCode(code);
    const email = result.user.email;

    const claims = await withTenant(tenantId, async (tx) => {
      const existing = await tx.tenantCustomerUser.findFirst({
        where: { tenantId, authUserId: result.user.id },
      });
      if (existing) {
        const session: PortalSessionClaims = {
          tenantId,
          tenantCustomerId: existing.tenantCustomerId,
          tenantCustomerUserId: existing.id,
        };
        return session;
      }

      const invite = await tx.portalInvite.findFirst({
        where: {
          tenantId,
          email: { equals: email, mode: "insensitive" },
          acceptedAt: null,
          expiresAt: { gt: new Date() },
        },
        orderBy: { createdAt: "desc" },
      });
      if (!invite) {
        throw new UnauthorizedException("No portal access has been provisioned for this account");
      }

      const created = await tx.tenantCustomerUser.create({
        data: { tenantId, tenantCustomerId: invite.tenantCustomerId, authUserId: result.user.id, email },
      });
      await tx.portalInvite.update({ where: { id: invite.id }, data: { acceptedAt: new Date() } });

      const session: PortalSessionClaims = {
        tenantId,
        tenantCustomerId: created.tenantCustomerId,
        tenantCustomerUserId: created.id,
      };
      return session;
    });

    return signPortalSession(claims);
  }
}
