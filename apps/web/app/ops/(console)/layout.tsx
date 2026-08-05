import { type ReactNode } from "react";
import Link from "next/link";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { OPS_SESSION_COOKIE_NAME, verifyOpsSessionToken } from "../session";
import { logoutAction } from "../logout/actions";

const NAV_ITEMS = [
  { href: "/ops", label: "Overview" },
  { href: "/ops/tenants", label: "Tenants" },
  { href: "/ops/plans", label: "Plans" },
  { href: "/ops/subscriptions", label: "Subscriptions" },
  { href: "/ops/billing-runs", label: "Billing runs" },
  { href: "/ops/invoices", label: "Invoices" },
  { href: "/ops/usage-events", label: "Usage events" },
  { href: "/ops/support-grants", label: "Support grants" },
];

export default async function OpsConsoleLayout({ children }: { children: ReactNode }) {
  const cookieStore = await cookies();
  const token = cookieStore.get(OPS_SESSION_COOKIE_NAME)?.value;
  if (!verifyOpsSessionToken(token)) {
    redirect("/ops/login");
  }

  return (
    <div className="flex min-h-dvh">
      <aside className="hidden w-56 shrink-0 flex-col border-r border-[var(--color-border)] bg-[var(--color-surface)] sm:flex">
        <div className="px-6 py-5">
          <span className="text-sm font-semibold text-[var(--color-fg)]">Platform ops</span>
        </div>
        <nav className="flex flex-1 flex-col gap-1 px-3">
          {NAV_ITEMS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="rounded-lg px-3 py-2 text-sm font-medium text-[var(--color-fg-muted)] transition hover:bg-[var(--color-surface-raised)] hover:text-[var(--color-fg)]"
            >
              {item.label}
            </Link>
          ))}
        </nav>
        <form action={logoutAction} className="border-t border-[var(--color-border)] px-6 py-4">
          <button type="submit" className="text-xs font-medium text-[var(--color-fg-muted)] transition hover:text-[var(--color-fg)]">
            Log out
          </button>
        </form>
      </aside>
      <main className="mx-auto w-full max-w-5xl px-6 py-10">{children}</main>
    </div>
  );
}
