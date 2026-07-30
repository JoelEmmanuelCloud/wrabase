import { Injectable, NestMiddleware, UnauthorizedException } from "@nestjs/common";
import { NextFunction, Request, Response } from "express";
import { withTenant } from "@wrabase/db";
import { requestContextStorage, RequestContext } from "../common/request-context";
import { SESSION_COOKIE_NAME, verifySession } from "./session";
import { parseApiKeyTenantId, verifyApiKey } from "./api-key";

type AuthedRequest = Request & { authContext: RequestContext };

@Injectable()
export class AuthMiddleware implements NestMiddleware {
  async use(req: Request, res: Response, next: NextFunction) {
    let context: RequestContext;
    try {
      const authHeader = req.header("authorization");
      context = authHeader?.startsWith("Bearer ")
        ? await this.authenticateApiKey(authHeader.slice("Bearer ".length))
        : this.authenticateSession(req);
    } catch {
      throw new UnauthorizedException("Not authenticated");
    }

    (req as AuthedRequest).authContext = context;
    requestContextStorage.run(context, () => next());
  }

  private authenticateSession(req: Request): RequestContext {
    const token = req.cookies?.[SESSION_COOKIE_NAME];
    if (!token) {
      throw new UnauthorizedException("Missing session");
    }
    const claims = verifySession(token);
    return {
      tenantId: claims.tenantId,
      userId: claims.userId,
      role: claims.role,
      authKind: "session",
    };
  }

  private async authenticateApiKey(plaintext: string): Promise<RequestContext> {
    const tenantId = parseApiKeyTenantId(plaintext);
    if (!tenantId) {
      throw new UnauthorizedException("Malformed API key");
    }

    return withTenant(tenantId, async (tx) => {
      const candidates = await tx.apiKey.findMany({
        where: { tenantId, revokedAt: null },
        include: { user: true },
      });
      const match = candidates.find((candidate) => verifyApiKey(plaintext, candidate.keyHash));
      if (!match) {
        throw new UnauthorizedException("Invalid API key");
      }
      await tx.apiKey.update({
        where: { id: match.id },
        data: { lastUsedAt: new Date() },
      });
      return {
        tenantId,
        userId: match.userId,
        role: match.user.role,
        authKind: "api_key",
      };
    });
  }
}
