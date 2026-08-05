import { Controller, Get, ParseUUIDPipe, Query, Res } from "@nestjs/common";
import type { Response } from "express";
import { PortalAuthService } from "./portal-auth.service";
import { PORTAL_SESSION_COOKIE_MAX_AGE_MS, PORTAL_SESSION_COOKIE_NAME } from "./portal-session";

function portalAppUrl(): string {
  return process.env.PORTAL_APP_URL ?? `${process.env.WEB_APP_URL ?? "http://localhost:3000"}/portal`;
}

@Controller("portal/auth")
export class PortalAuthController {
  constructor(private readonly portalAuthService: PortalAuthService) {}

  @Get("login")
  async login(@Query("tenantId", ParseUUIDPipe) tenantId: string, @Res() res: Response) {
    const redirectUri = `${process.env.API_PUBLIC_URL ?? "http://localhost:4000"}/portal/auth/callback`;
    const url = await this.portalAuthService.getLoginUrl(tenantId, redirectUri);
    res.redirect(url);
  }

  @Get("callback")
  async callback(@Query("code") code: string, @Query("state") state: string, @Res() res: Response) {
    const token = await this.portalAuthService.handleCallback(code, state);
    res.cookie(PORTAL_SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: PORTAL_SESSION_COOKIE_MAX_AGE_MS,
    });
    res.redirect(portalAppUrl());
  }

  @Get("logout")
  logout(@Res() res: Response) {
    res.clearCookie(PORTAL_SESSION_COOKIE_NAME);
    res.redirect(portalAppUrl());
  }
}
