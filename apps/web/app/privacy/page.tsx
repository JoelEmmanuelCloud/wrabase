import type { Metadata } from "next";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";

export const metadata: Metadata = {
  title: "Privacy Policy — Wrabase",
};

const SECTIONS = [
  {
    title: "1. What we collect",
    body: "Account and workspace information (name, email, role), operational data you enter into your workspace (case files, workflow, warehousing, fleet, contract, and finance records), and usage data (login activity, API key usage) needed to operate and secure the platform.",
  },
  {
    title: "2. How we use it",
    body: "To operate your workspace, enforce tenant isolation, process billing against your deposit balance, provide support, and improve platform reliability and security. We do not sell your data.",
  },
  {
    title: "3. Tenant isolation",
    body: "Your workspace data is isolated from every other tenant at the database layer using PostgreSQL row-level security keyed to your tenant identifier — enforced independently of application code.",
  },
  {
    title: "4. Third-party processors",
    body: "We use WorkOS for authentication, and Paystack (with Flutterwave as a secondary option) for payment processing. These providers process the minimum data necessary to perform those functions and are subject to their own privacy practices.",
  },
  {
    title: "5. Data retention",
    body: "We retain workspace data for as long as your workspace is active. If you close your workspace, we retain data only as long as necessary for legal, billing, or security purposes before deletion.",
  },
  {
    title: "6. Your rights",
    body: "You may request access to, correction of, or deletion of your account information by contacting your workspace administrator or Wrabase support, subject to legal and operational retention requirements.",
  },
  {
    title: "7. Security",
    body: "We use database-level row-level security, hashed API keys, and scoped access roles internally. No method of transmission or storage is completely secure, and we cannot guarantee absolute security.",
  },
  {
    title: "8. Changes to this policy",
    body: "We may update this policy as the platform evolves. Material changes will be communicated to workspace administrators before taking effect.",
  },
] as const;

export default function PrivacyPage() {
  return (
    <div className="flex min-h-dvh flex-col">
      <SiteHeader />
      <main className="flex-1">
        <div className="mx-auto max-w-3xl px-6 py-24">
          <h1 className="text-4xl font-bold tracking-tight text-[var(--color-fg)]">Privacy policy</h1>
          <p className="mt-4 text-sm text-[var(--color-fg-muted)]">Last updated: {new Date().getFullYear()}</p>

          <div className="mt-10 space-y-8">
            {SECTIONS.map((section) => (
              <div key={section.title}>
                <h2 className="text-lg font-semibold text-[var(--color-fg)]">{section.title}</h2>
                <p className="mt-2 text-sm leading-relaxed text-[var(--color-fg-muted)]">{section.body}</p>
              </div>
            ))}
          </div>

          <p className="mt-12 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] p-4 text-xs leading-relaxed text-[var(--color-fg-muted)]">
            This is a draft template reflecting Wrabase&apos;s current architecture and
            third-party integrations. It has not been reviewed by legal counsel and should be
            reviewed before being relied upon as a binding privacy policy.
          </p>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
