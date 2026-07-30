import { Controller, Get, Query, Res } from "@nestjs/common";
import type { Response } from "express";
import { AuthService } from "./auth.service";
import { SESSION_COOKIE_MAX_AGE_MS, SESSION_COOKIE_NAME } from "./session";

@Controller("auth")
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Get("login")
  login(@Res() res: Response) {
    const redirectUri = `${process.env.API_PUBLIC_URL ?? "http://localhost:4000"}/auth/callback`;
    const url = this.authService.getLoginUrl(redirectUri);
    res.redirect(url);
  }

  @Get("callback")
  async callback(@Query("code") code: string, @Res() res: Response) {
    const token = await this.authService.handleCallback(code);
    res.cookie(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: SESSION_COOKIE_MAX_AGE_MS,
    });
    res.redirect(process.env.WEB_APP_URL ?? "http://localhost:3000");
  }

  @Get("logout")
  logout(@Res() res: Response) {
    res.clearCookie(SESSION_COOKIE_NAME);
    res.redirect(process.env.WEB_APP_URL ?? "http://localhost:3000");
  }
}
