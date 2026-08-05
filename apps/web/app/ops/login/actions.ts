"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { checkOpsPassword, createOpsSessionToken, OPS_SESSION_COOKIE_NAME, OPS_SESSION_MAX_AGE_SECONDS } from "../session";

export async function loginAction(formData: FormData) {
  const password = formData.get("password");
  if (typeof password !== "string" || password.length === 0 || !checkOpsPassword(password)) {
    redirect("/ops/login?error=1");
  }

  const cookieStore = await cookies();
  cookieStore.set(OPS_SESSION_COOKIE_NAME, createOpsSessionToken(), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: OPS_SESSION_MAX_AGE_SECONDS,
    path: "/ops",
  });

  redirect("/ops");
}
