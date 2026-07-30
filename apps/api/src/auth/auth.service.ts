import { Injectable, UnauthorizedException } from "@nestjs/common";
import { withTenant } from "@wrabase/db";
import { PrismaService } from "../prisma/prisma.service";
import { WorkosService } from "./workos.service";
import { signSession, SessionClaims } from "./session";

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly workos: WorkosService,
  ) {}

  getLoginUrl(redirectUri: string, state?: string): string {
    return this.workos.getAuthorizationUrl(redirectUri, state);
  }

  async handleCallback(code: string): Promise<string> {
    const result = await this.workos.authenticateWithCode(code);
    const organizationId = result.organizationId;
    if (!organizationId) {
      throw new UnauthorizedException("WorkOS profile has no organization");
    }

    const tenant = await this.prisma.client.tenant.findFirst({
      where: { authOrgId: organizationId },
    });
    if (!tenant) {
      throw new UnauthorizedException("No tenant is provisioned for this organization");
    }
    if (tenant.status !== "active") {
      throw new UnauthorizedException("This tenant is not active");
    }

    const claims = await withTenant(tenant.id, async (tx) => {
      const existing = await tx.appUser.findFirst({
        where: { tenantId: tenant.id, authUserId: result.user.id },
      });

      const appUser =
        existing ??
        (await tx.appUser.create({
          data: {
            tenantId: tenant.id,
            authUserId: result.user.id,
            email: result.user.email,
            name: `${result.user.firstName ?? ""} ${result.user.lastName ?? ""}`.trim() || result.user.email,
            role: "ops",
          },
        }));

      const session: SessionClaims = {
        tenantId: tenant.id,
        userId: appUser.id,
        role: appUser.role,
      };
      return session;
    });

    return signSession(claims);
  }
}
